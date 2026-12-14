import { Prisma, ActivityType, TicketPriority, PaymentMethod } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { prisma } from '@/lib/prisma'
import { forms } from './catalog'

type Tx = Prisma.TransactionClient
export class InputError extends Error {}
const check: (condition: unknown, message:string) => asserts condition = (condition,message) => { if (!condition) throw new InputError(message) }
const serial = (prefix:string) => `${prefix}-${randomUUID().slice(0,12).toUpperCase()}`
const dayMs = 86400000

async function issueRent(tx:Tx, lease:{id:string;monthlyRent:number;billingDay:number}, name:string, start:Date, end:Date) {
  const existing = await tx.rentSchedule.findMany({ where: { leaseId: lease.id }, select: { periodLabel: true } })
  const existingLabels = new Set(existing.map((e) => e.periodLabel))
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1))
  while (cursor <= end) {
    const periodLabel = cursor.toISOString().slice(0, 7)
    if (!existingLabels.has(periodLabel)) {
      const periodKey = lease.id + ':' + periodLabel
      const dueDate = new Date(Math.min(end.getTime(), Math.max(start.getTime(), Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), lease.billingDay))))
      const invoice = await tx.financeInvoice.upsert({ where: {periodKey}, update:{}, create:{
        periodKey, invoiceNo: serial('RENT'),leaseId:lease.id, category:'RENT', payerName:name, amount:lease.monthlyRent, dueDate,
      } })
      await tx.rentSchedule.upsert({ where: {leaseId_periodLabel:{leaseId:lease.id,periodLabel}},update:{}, create:{
        leaseId:lease.id,periodLabel,dueDate,amountDue:lease.monthlyRent,invoiceId:invoice.id,
      } })
    }
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }
}
async function applyPayment(tx:Tx, invoiceId:string, amount:number, method:PaymentMethod, originalId?:string) {
  const invoice = await tx.financeInvoice.findUniqueOrThrow({where:{id:invoiceId}})
  const paidAmount = invoice.paidAmount + (originalId ? -amount : amount)
  check(invoice.status !== 'VOID' && paidAmount >= 0 && paidAmount <= invoice.amount,'Amount exceeds the available balance.')
  const status = paidAmount === invoice.amount ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'ISSUED'
  await tx.financeInvoice.update({where:{id:invoiceId},data:{paidAmount,status}})
  await tx.financePayment.create({data:{invoiceId,receiptNo:serial(originalId?'REF':'PAY'),method,amount,isRefund:!!originalId,originalId}})
  await tx.rentSchedule.updateMany({where:{invoiceId},data:{amountPaid:paidAmount,status:status==='ISSUED'?'DUE':status}})
}

export async function submitOperation(tab:string, action:string, form:FormData, actor:string, requestId:string) {
  const spec = forms[tab]?.[action]
  check(spec && /^[a-f0-9-]{36}$/i.test(requestId),'Unknown operation or invalid submission.')
  const values:Record<string,string> = {}
  for (const field of spec.fields) {
    const value = String(form.get(field.name) ?? '').trim()
    check(value || field.optional,field.label+' is required.')
    check(value.length <= (field.kind === 'textarea'?8000:300),field.label+' is too long.')
    if (value && field.kind==='number') check(/^\d+$/.test(value) && Number(value)<=2147483647,'Enter a non-negative whole value for '+field.label+'.')
    if (value && field.kind==='date') check(/^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value,'Invalid date.')
    if (value && field.kind==='email') check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),'Enter a valid email for '+field.label+'.')
    if (value && field.kind==='url') {
      let validUrl = false
      try { validUrl = ['http:', 'https:'].includes(new URL(value).protocol) } catch {}
      check(validUrl, 'Enter a valid http/https URL for ' + field.label + '.')
    }
    if (field.kind.includes('|')) check(field.kind.split('|').includes(value),'Unknown '+field.label+'.')
    values[field.name]=value
  }
  const v=values
  const number=(key:string)=>Number(v[key])
  const date=(key:string)=>new Date(v[key])
  const positive=(key:string)=>{const n=number(key);check(n>0,'Amount must be greater than zero.');return n}
  return prisma.$transaction(async tx=>{
    const receipt=await tx.operationSubmission.findUnique({where:{id:requestId}})
    if (receipt) {check(receipt.actor===actor && receipt.action===action,'Submission reference conflict.');return}
    await tx.operationSubmission.create({data:{id:requestId,actor,action}})
    switch(action) {
      case 'building': await tx.building.create({data:{name:v.name,code:v.code,address:v.address,city:v.city,ownerName:v.ownerName||null}});break
      case 'unit': await tx.propertyUnit.create({data:{buildingId:v.buildingId,propertyId:v.propertyId||null,unitNumber:v.unitNumber,monthlyRent:number('monthlyRent'),salePrice:number('salePrice')}});break
      case 'type': await tx.propertyTypeConfig.create({data:{name:v.name,slug:v.slug}});break
      case 'assignType': await tx.property.update({where:{id:v.propertyId},data:{customTypeId:v.typeId}});break
      case 'amenity': await tx.amenityConfig.create({data:{name:v.name}});break
      case 'assignAmenity': {
        const [listing,amenity]=await Promise.all([tx.property.findUniqueOrThrow({where:{id:v.propertyId}}),tx.amenityConfig.findUniqueOrThrow({where:{id:v.amenityId}})])
        if (!listing.amenities.includes(amenity.name)) await tx.property.update({where:{id:listing.id},data:{amenities:{push:amenity.name}}})
        break
      }
      case 'tenant': await tx.tenant.create({data:{fullName:v.fullName,phone:v.phone,email:v.email||null}});break
      case 'application': {
        const t=await tx.tenant.findUniqueOrThrow({where:{id:v.tenantId}})
        await tx.rentalApplication.create({data:{unitId:v.unitId,tenantId:t.id,applicantName:t.fullName,phone:t.phone,email:t.email}});break
      }
      case 'reviewApplication': {
        const result=await tx.rentalApplication.updateMany({where:{id:v.applicationId,status:{in:['SUBMITTED','SCREENING']}},data:{status:v.status==='APPROVED'?'APPROVED':'REJECTED'}})
        check(result.count,'Application has already been reviewed.');break
      }
      case 'lease':
      case 'renew': {
        const existing=action==='renew'?await tx.lease.findUniqueOrThrow({where:{id:v.leaseId},include:{tenant:true}}):null
        const application=action==='lease'?await tx.rentalApplication.findUniqueOrThrow({where:{id:v.applicationId},include:{tenant:true,lease:true}}):null
        const tenant=application?.tenant??existing?.tenant
        const unitId=application?.unitId??existing?.unitId
        check(tenant && unitId && (!application || (application.status==='APPROVED' && !application.lease)) && (!existing || existing.status==='ACTIVE'),'Select an approved unused application or active lease.')
        const start=existing?new Date(existing.endDate.getTime()+dayMs):date('startDate')
        const end=date('endDate')
        check(end>=start && end.getTime()-start.getTime()<=dayMs*366*10,'Enter a valid lease term of up to ten years.')
        const overlap=await tx.lease.count({where:{unitId,status:{in:['ACTIVE','EXPIRING_SOON']},startDate:{lte:end},endDate:{gte:start},id:existing?{not:existing.id}:undefined}})
        check(!overlap,'Another lease covers this unit during the selected period.')
        const defaults=await tx.operationsSettings.findUnique({where:{id:'default'}})
        const lease=existing?await tx.lease.update({where:{id:existing.id},data:{endDate:end}}):await tx.lease.create({data:{
          leaseNumber:serial('LEASE'),applicationId:application!.id,tenantId:tenant.id,unitId,startDate:start,endDate:end,
          monthlyRent:positive('monthlyRent'),billingDay:defaults?.billingDay,graceDays:defaults?.graceDays,lateFeePercent:defaults?.lateFeePercent,
        }})
        await issueRent(tx,lease,tenant.fullName,start,end);break
      }
      case 'endLease': {
        const lease=await tx.lease.findUniqueOrThrow({where:{id:v.leaseId}})
        check(lease.status==='ACTIVE','Lease is already inactive.')
        const cutoff=new Date();cutoff.setUTCHours(0,0,0,0)
        const future=await tx.financeInvoice.findMany({where:{leaseId:lease.id,category:'RENT',dueDate:{gt:cutoff}},select:{id:true,paidAmount:true}})
        check(!future.some(i=>i.paidAmount>0),'Settle prepaid future invoices before terminating.')
        const ids=future.map(i=>i.id)
        await tx.financeInvoice.updateMany({where:{id:{in:ids}},data:{status:'VOID'}})
        await tx.rentSchedule.updateMany({where:{invoiceId:{in:ids}},data:{status:'WAIVED'}})
        await tx.lease.update({where:{id:lease.id},data:{status:'TERMINATED'}});break
      }
      case 'lateFee': {
        const i=await tx.financeInvoice.findUniqueOrThrow({where:{id:v.invoiceId},include:{lease:true}})
        check(i.lease && i.category==='RENT' && i.status!=='VOID' && i.amount>i.paidAmount && Date.now()>i.dueDate.getTime()+i.lease.graceDays*dayMs,'Rent invoice is not eligible for a late fee.')
        const feePeriodKey = 'fee:' + i.id
        const existingFee = await tx.financeInvoice.findUnique({ where: { periodKey: feePeriodKey }, select: { id: true } })
        check(!existingFee, 'A late fee has already been applied to this invoice.')
        const fee=Math.round((i.amount-i.paidAmount)*i.lease.lateFeePercent/100)
        check(fee>0,'Lease has no applicable late fee.')
        await tx.financeInvoice.create({data:{invoiceNo:serial('FEE'),periodKey:feePeriodKey,leaseId:i.leaseId,category:'LATE_FEE',amount:fee,payerName:i.payerName,dueDate:new Date()}});break
      }
      case 'deposit': await tx.securityDeposit.create({data:{leaseId:v.leaseId,amountHeld:positive('amount'),notes:v.notes}});break
      case 'returnDeposit': {
        const d=await tx.securityDeposit.findUniqueOrThrow({where:{id:v.depositId}})
        const refundable = d.amountHeld - d.deductions
        const amountRefunded=d.amountRefunded+positive('amount');check(amountRefunded<=refundable,'Return exceeds held deposit.')
        await tx.securityDeposit.update({where:{id:d.id},data:{amountRefunded,status:amountRefunded===refundable?'REFUNDED':'PARTIALLY_REFUNDED',refundedAt:new Date()}});break
      }
      case 'buyer': await tx.buyer.create({data:{fullName:v.fullName,phone:v.phone,userId:v.userId||null}});break
      case 'offer': await tx.propertyOffer.create({data:{propertyId:v.propertyId,buyerId:v.buyerId,offerAmount:positive('amount'),notes:v.notes}});break
      case 'convertOffer': {
        const o=await tx.propertyOffer.findUniqueOrThrow({where:{id:v.offerId},include:{buyer:true}})
        check(o.status==='SUBMITTED','Offer has already been processed.')
        const buyer=o.buyer.userId?await tx.user.findUniqueOrThrow({where:{id:o.buyer.userId}}):null
        const program=await tx.commissionProgram.findFirst({where:{isActive:true},orderBy:[{isDefault:'desc'},{createdAt:'desc'}]})
        await tx.deal.create({data:{offerId:o.id,buyerId:o.buyerId,buyerName:o.buyer.fullName,buyerUserId:buyer?.id,referrerUserId:buyer?.referredById,programId:program?.id,dealNumber:serial('SLD'),propertyId:o.propertyId,dealAmount:o.offerAmount}})
        await tx.propertyOffer.update({where:{id:o.id},data:{status:'ACCEPTED'}});break
      }
      case 'activity': await tx.leadActivity.create({data:{inquiryId:v.inquiryId,title:v.title,type:v.type as ActivityType,scheduledAt:date('scheduledAt'),notes:v.notes}});break
      case 'completeActivity': await tx.leadActivity.update({where:{id:v.activityId,status:'PENDING'},data:{status:'COMPLETED',completedAt:new Date()}});break
      case 'vendor': await tx.vendor.create({data:{name:v.name,phone:v.phone,specialty:v.specialty}});break
      case 'request': {
        const unit=await tx.propertyUnit.findUniqueOrThrow({where:{id:v.unitId}})
        await tx.maintenanceRequest.create({data:{ticketCode:serial('REQ'),title:v.title,description:v.description,priority:v.priority as TicketPriority,buildingId:unit.buildingId,unitId:unit.id,photos:[]}});break
      }
      case 'workOrder':
        await tx.maintenanceRequest.update({where:{id:v.requestId,status:'OPEN'},data:{status:'ASSIGNED'}})
        await tx.workOrder.create({data:{requestId:v.requestId,vendorId:v.vendorId,scheduledDate:date('scheduledDate')}});break
      case 'finishWork': {
        const actualCost=number('actualCost')
        const w=await tx.workOrder.update({where:{id:v.orderId,status:'PENDING'},data:{actualCost,status:'COMPLETED',completedDate:new Date()},include:{request:true}})
        await tx.maintenanceRequest.update({where:{id:w.requestId},data:{status:'RESOLVED'}})
        if (actualCost) await tx.expense.create({data:{workOrderId:w.id,buildingId:w.request.buildingId,title:w.request.title,category:'MAINTENANCE',amount:actualCost}})
        break
      }
      case 'inspection': await tx.propertyInspection.create({data:{unitId:v.unitId,inspectionType:v.inspectionType,scheduledDate:date('scheduledDate'),repeatDays:v.repeatDays?positive('repeatDays'):null}});break
      case 'finishInspection': {
        const i=await tx.propertyInspection.update({where:{id:v.inspectionId,status:'SCHEDULED'},data:{status:'COMPLETED',completedDate:new Date(),checklist:{notes:v.notes}}})
        if (i.repeatDays) await tx.propertyInspection.create({data:{previousId:i.id,unitId:i.unitId,inspectionType:i.inspectionType,repeatDays:i.repeatDays,scheduledDate:new Date(i.scheduledDate.getTime()+i.repeatDays*dayMs)}})
        break
      }
      case 'invoice': await tx.financeInvoice.create({data:{invoiceNo:serial('INV'),payerName:v.payerName,category:v.category,amount:positive('amount'),dueDate:date('dueDate')}});break
      case 'payment': await applyPayment(tx,v.invoiceId,positive('amount'),v.method as PaymentMethod);break
      case 'refund': {
        const p=await tx.financePayment.findUniqueOrThrow({where:{id:v.paymentId},include:{refunds:true}})
        const amount=positive('amount')
        check(p.invoiceId && !p.isRefund && amount<=p.amount-p.refunds.reduce((sum,r)=>sum+r.amount,0),'Refund exceeds this receipt.')
        await applyPayment(tx,p.invoiceId,amount,p.method,p.id);break
      }
      case 'expense': await tx.expense.create({data:{title:v.title,category:v.category,buildingId:v.buildingId,amount:positive('amount')}});break
      case 'template': {
        const data={name:v.name,channel:v.channel,subject:v.subject||null,body:v.body}
        await tx.communicationTemplate.upsert({where:{key:v.key},create:{...data,key:v.key},update:data});break
      }
      case 'queue': {
        const t=await tx.communicationTemplate.findUniqueOrThrow({where:{id:v.templateId,isActive:true}})
        check(t.channel==='EMAIL'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.recipient):/^\+?[\d -]{7,20}$/.test(v.recipient),'Invalid recipient for this channel.')
        check(!t.body.includes('{{customer_name}}') || v.customer, 'Customer name is required for this template.')
        check(!t.body.includes('{{amount}}') || v.amount, 'Amount is required for this template.')
        check(!t.body.includes('{{referral_link}}') || v.link, 'Referral link is required for this template.')
        const message=t.body.replaceAll('{{customer_name}}',()=>v.customer).replaceAll('{{amount}}',()=>v.amount).replaceAll('{{referral_link}}',()=>v.link)
        check(!/\{\{[^}]+\}\}/.test(message),'Template has unresolved fields.')
        await tx.communicationLog.create({data:{recipient:v.recipient,channel:t.channel,subject:t.subject,body:message,status:'QUEUED'}});break
      }
      case 'permission': {
        const current=await tx.operationsSettings.findUnique({where:{id:'default'}})
        const allowed=new Set(current?.agentGroups??[])
        if(v.decision==='GRANT')allowed.add(v.module)
        else allowed.delete(v.module)
        const agentGroups=[...allowed].sort()
        await tx.operationsSettings.upsert({where:{id:'default'},create:{agentGroups},update:{agentGroups}})
        break
      }
      case 'settings': {
        const data={billingDay:number('billingDay'),graceDays:number('graceDays'),lateFeePercent:number('lateFeePercent')}
        check(data.billingDay>=1 && data.billingDay<=28 && data.graceDays<=365 && data.lateFeePercent<=100,'Check billing day, grace period and percentage.')
        await tx.operationsSettings.upsert({where:{id:'default'},create:data,update:data});break
      }
      default: throw new InputError('Unknown operation.')
    }
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:20000})
}
