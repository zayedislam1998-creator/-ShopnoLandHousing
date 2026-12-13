import { getOperationsAccess } from '@/lib/operations/access'
import { groups,isGroup } from '@/lib/operations/catalog'
import { getRows } from '@/lib/operations/read'
export async function GET(request:Request) {
  const {allowed}=await getOperationsAccess()
  const query=new URL(request.url).searchParams
  const group=query.get('group')??'', tab=query.get('tab')??''
  if(!allowed.includes(group))return new Response('Forbidden',{status:403})
  if (!isGroup(group)||!Object.hasOwn(groups[group].tabs,tab)) return new Response('Unknown report',{status:404})
  const rows=await getRows(group,tab,1,query.get('status')??'',true)
  const columns=Object.keys(rows[0]??{})
  const escape=(v:unknown)=>{
    let value=v instanceof Date?v.toISOString().slice(0,10):String(v??'')
    if(typeof v==='string' && /^[\s]*[=+@-]/.test(value)) value="'"+value
    return '"'+value.replaceAll('"','""')+'"'
  }
  const csv=[columns,...rows.map(row=>columns.map(c=>row[c]))].map(r=>r.map(escape).join(',')).join('\r\n')
  return new Response('\uFEFF'+csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="'+tab+'.csv"'}})
}
