import Link from 'next/link'
import { requirePanelUser } from '@/lib/panel-user'
import { randomUUID } from 'node:crypto'
import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { getOperationsAccess } from '@/lib/operations/access'
import { groups, forms, isGroup } from '@/lib/operations/catalog'
import { getOptions, getRows } from '@/lib/operations/read'
import { InputError, submitOperation } from '@/lib/operations/mutate'
import { deliverMessage } from '@/lib/operations/delivery'
import SystemHealthPanel from '@admin/components/SystemHealthPanel'
import PrintButton from './print-button'

export const dynamic = 'force-dynamic'
type Params = {params:Promise<{group:string}>;searchParams:Promise<Record<string,string|undefined>>}

export default async function Operations({params,searchParams}:Params) {
  const {group}=await params
  if (!isGroup(group)) notFound()
  const user = await requirePanelUser()
  const {allowed}=await getOperationsAccess()
  if (!allowed.includes(group)) return <div role="alert" className="alert alert-warning my-4">You do not have access to this workspace. <Link href="/admin/dashboards/analytics">Return to dashboard</Link></div>
  const config=groups[group]
  const search=await searchParams
  const tab=search.tab??Object.keys(config.tabs)[0]
  if (!Object.hasOwn(config.tabs,tab)) notFound()
  const page=Math.max(1, Math.min(1000000,parseInt(search.page??'1',10)||1))
  const status=search.status??''
  const url='/admin/operations/'+group+'?tab='+tab
  const isHealthTab = group === 'configuration' && tab === 'health'
  const specs=group==='reports' || isHealthTab?{}:forms[tab]??{}
  const sources=[...new Set(Object.values(specs).flatMap(form=>form.fields.filter(f=>f.kind.startsWith('@')).map(f=>f.kind.slice(1))))]
  const [rows,optionLists]=await Promise.all([isHealthTab?Promise.resolve([]):getRows(group,tab,page,status),Promise.all(sources.map(getOptions))])
  const options=Object.fromEntries(sources.map((source,i)=>[source,optionLists[i]]))
  const cols=Object.keys(rows[0]??{})
  const navUrl=url+'&status='+encodeURIComponent(status)
  async function submit(action:string, reference:string, form:FormData) {
    'use server'
    const {user:admin,allowed}=await getOperationsAccess()
    if(!admin || !allowed.includes(group))redirect('/admin/dashboards/analytics')
    let message=''
    try {
      if(tab==='dispatch' && action==='deliver')await deliverMessage(String(form.get('messageId')??''))
      else await submitOperation(tab,action,form,admin.id,reference)
    }
    catch(error) {
      if (error instanceof InputError) message=error.message
      else if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002','P2003','P2025','P2034'].includes(error.code)) message='Record changed, missing or already used. Refresh and review the selection.'
      else {console.error('Operations update failed',error);message='Could not save this operation.'}
    }
    if (!message) {
      revalidatePath('/admin/operations/[group]', 'page')
      if (action === 'assignAmenity' || action === 'assignType') {
        invalidateTags(CACHE_TAGS.properties)
        revalidatePath('/')
        revalidatePath('/properties', 'layout')
      }
    }
    redirect(url+(message?'&error='+encodeURIComponent(message):'&saved=1'))
  }
  return <section className="py-3">
    <h1 className="h3">{config.label}</h1>
    <nav className="nav nav-pills gap-1 mb-3 d-print-none" aria-label={config.label}>
      {Object.entries(config.tabs).map(([key,label])=><Link key={key} className={'nav-link '+(tab===key?'active':'')} href={'?tab='+key}>{label}</Link>)}
    </nav>
    {search.error && <div className="alert alert-danger" role="alert">{search.error}</div>}
    {search.saved==='1' && <div className="alert alert-success" role="status">Saved.</div>}
    {group==='sales' && user.role==='ADMIN' && <Link className="btn btn-outline-primary mb-3" href="/admin/sales/deals">Open deals and closing</Link>}
    {tab==='dispatch' && <p>Queue messages for review, then send them through the configured gateway. Sent means the gateway accepted the message.</p>}
    {tab==='schedule' && <p>Each lease bills one monthly installment per calendar month, including the first and final months.</p>}
    {tab==='units' && <nav className="mb-3">{['','VACANT','OCCUPIED','RESERVED','UNDER_MAINTENANCE'].map(s=><Link key={s} href={url+'&status='+s} className={'btn btn-sm me-1 '+(status===s?'btn-primary':'btn-light')}>{s.replaceAll('_',' ')||'ALL'}</Link>)}</nav>}
    {isHealthTab ? (
      <SystemHealthPanel />
    ) : (
      <>
        <div className="d-print-none">{Object.entries(specs).map(([action,spec])=><details key={action} className="card p-3 mb-2">
          <summary className="fw-semibold">{spec.title}</summary>
          <form className="row g-3 mt-1" action={submit.bind(null,action,randomUUID())}>
          {spec.fields.map(field=><label key={field.name} className="col-sm-6 col-xl-4"><span className="form-label">{field.label}</span>
            {field.kind.startsWith('@') || field.kind.includes('|') ? <select className="form-select" name={field.name} required={!field.optional} defaultValue="">
              <option value="">Select…</option>{(field.kind.startsWith('@')?options[field.kind.slice(1)]:field.kind.split('|').map(x=>({id:x,name:x}))).map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
            </select> : field.kind==='textarea'?<textarea className="form-control" name={field.name} required={!field.optional}/>:<input className="form-control" type={field.kind} min={field.kind==='number'?0:undefined} name={field.name} required={!field.optional}/>}</label>)}
            <div><button className="btn btn-primary" type="submit">{spec.title}</button></div>
          </form></details>)}</div>
        <div className="card p-3 mt-3"><div className="d-flex align-items-center justify-content-between mb-2"><h2 className="h5 mb-0">{Object.entries(config.tabs).find(([k])=>k===tab)?.[1]}</h2>
        <div className="d-print-none"><a className="btn btn-sm btn-outline-secondary me-2" href={'/api/admin/operations/export?group='+group+'&tab='+tab+'&status='+encodeURIComponent(status)}>Export CSV</a><PrintButton/></div></div>
        {rows.length===0?<p className="text-muted mb-0">No records yet.</p>:<div className="table-responsive"><table className="table table-hover mb-0"><thead><tr>{cols.map(c=><th key={c}>{c}</th>)}</tr></thead>
          <tbody>{rows.slice(0,50).map((row,i)=><tr key={i}>{cols.map(c=><td key={c}>{row[c] instanceof Date?(row[c] as Date).toISOString().slice(0,10):String(row[c]??'—')}</td>)}</tr>)}</tbody></table></div>}
        </div><nav className="d-flex gap-3 mt-2 d-print-none">{page>1&&<Link href={navUrl+'&page='+(page-1)}>Previous</Link>}{rows.length>50&&<Link href={navUrl+'&page='+(page+1)}>Next</Link>}</nav>
      </>
    )}
  </section>
}
