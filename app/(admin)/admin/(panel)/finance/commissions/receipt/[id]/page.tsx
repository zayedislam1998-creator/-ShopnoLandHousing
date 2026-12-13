import {notFound} from 'next/navigation'
import {requireOperationsAdmin} from '@/lib/auth'
import {prisma} from '@/lib/prisma'
import PrintButton from '../../../../operations/[group]/print-button'

export default async function Receipt({params}:{params:Promise<{id:string}>}) {
  await requireOperationsAdmin()
  const {id}=await params
  const payout=await prisma.agentPayout.findUnique({where:{id},include:{
    beneficiary:{select:{firstName:true,lastName:true}},commissions:{include:{deal:{select:{dealNumber:true}}},orderBy:{level:'asc'}},
  }})
  if(!payout)notFound()
  return <article className="card p-4 my-3"><h1 className="h3">Commission payment voucher</h1>
    <p>{payout.receiptNumber} · {payout.paidAt.toISOString().slice(0,10)}</p>
    <p>{payout.beneficiary.firstName} {payout.beneficiary.lastName} · {payout.paymentMethod} · {payout.referenceNo||'No external reference'}</p>
    <table className="table"><thead><tr><th>Deal</th><th>Level</th><th>Paid (BDT)</th></tr></thead><tbody>
    {payout.commissions.map(c=><tr key={c.id}><td>{c.deal.dealNumber}</td><td>{c.level}</td><td>{c.paidAmount?.toLocaleString('en-US')??'See receipt total'}</td></tr>)}
    </tbody></table><strong>Total paid · BDT {payout.amount.toLocaleString('en-US')}</strong>
    <div className="mt-3 d-print-none"><PrintButton/></div>
  </article>
}
