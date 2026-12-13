import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

type Row = Record<string, string | number | Date | null>
const views: Record<string,string> = {
  buildings: 'SELECT name AS "Building", code AS "Code", city AS "City", address AS "Address", "ownerName" AS "Owner" FROM "Building" ORDER BY name,id',
  units: `SELECT b.name AS "Building", u."unitNumber" AS "Unit", CASE WHEN EXISTS (SELECT 1 FROM "Lease" l WHERE l."unitId"=u.id AND l.status='ACTIVE' AND CURRENT_DATE BETWEEN l."startDate" AND l."endDate") THEN 'OCCUPIED' ELSE u.status::text END AS "Status", u."monthlyRent" AS "Rent (BDT)", p.title AS "Listing" FROM "PropertyUnit" u LEFT JOIN "Building" b ON b.id=u."buildingId" LEFT JOIN "Property" p ON p.id=u."propertyId" ORDER BY b.name,u."unitNumber",u.id`,
  types: 'SELECT name AS "Property type", slug AS "Slug" FROM "PropertyTypeConfig" ORDER BY name',
  amenities: 'SELECT name AS "Amenity", category AS "Category" FROM "AmenityConfig" ORDER BY name',
  tenants: 'SELECT "fullName" AS "Tenant", phone AS "Phone",email AS "Email" FROM "Tenant" ORDER BY "fullName",id',
  applications: 'SELECT a."applicantName" AS "Applicant",u."unitNumber" AS "Unit",a.status AS "Decision" FROM "RentalApplication" a JOIN "PropertyUnit" u ON u.id=a."unitId" ORDER BY a."createdAt" DESC,a.id',
  leases: 'SELECT l."leaseNumber" AS "Lease",t."fullName" AS "Tenant",u."unitNumber" AS "Unit",l."startDate" AS "Start", l."endDate" AS "End", l.status AS "Status",l."monthlyRent" AS "Rent (BDT)" FROM "Lease" l JOIN "Tenant" t ON t.id=l."tenantId" JOIN "PropertyUnit" u ON u.id=l."unitId" ORDER BY l."endDate",l.id',
  schedule: 'SELECT l."leaseNumber" AS "Lease",s."periodLabel" AS "Period",s."dueDate" AS "Due",s."amountDue" AS "Billed",s."amountPaid" AS "Paid", s."amountDue"-s."amountPaid" AS "Balance" FROM "RentSchedule" s JOIN "Lease" l ON l.id=s."leaseId" ORDER BY s."dueDate",l."leaseNumber"',
  deposits: 'SELECT l."leaseNumber" AS "Lease",d."amountHeld" AS "Received",d."amountRefunded" AS "Returned",d.status AS "Status" FROM "SecurityDeposit" d JOIN "Lease" l ON l.id=d."leaseId" ORDER BY d."receivedAt" DESC,d.id',
  buyers: 'SELECT "fullName" AS "Buyer",phone AS "Phone",email AS "Email" FROM "Buyer" ORDER BY "fullName",id',
  offers: 'SELECT b."fullName" AS "Buyer",p.title AS "Property",o."offerAmount" AS "Offered (BDT)",o.status AS "Status",d."dealNumber" AS "Deal" FROM "PropertyOffer" o JOIN "Buyer" b ON b.id=o."buyerId" JOIN "Property" p ON p.id=o."propertyId" LEFT JOIN "Deal" d ON d."offerId"=o.id ORDER BY o."createdAt" DESC,o.id',
  activities: 'SELECT title AS "Activity",type AS "Type","scheduledAt" AS "Scheduled", status AS "Status" FROM "LeadActivity" ORDER BY "scheduledAt",id',
  requests: 'SELECT "ticketCode" AS "Ticket",title AS "Request",priority AS "Priority",status AS "Status" FROM "MaintenanceRequest" ORDER BY "createdAt" DESC,id',
  orders: 'SELECT m.title AS "Request",v.name AS "Vendor",w."scheduledDate" AS "Scheduled",w.status AS "Status",w."actualCost" AS "Cost (BDT)" FROM "WorkOrder" w JOIN "MaintenanceRequest" m ON m.id=w."requestId" LEFT JOIN "Vendor" v ON v.id=w."vendorId" ORDER BY w."createdAt" DESC,w.id',
  vendors: 'SELECT name AS "Vendor",specialty AS "Specialty",phone AS "Phone" FROM "Vendor" ORDER BY name,id',
  inspections: 'SELECT u."unitNumber" AS "Unit",i."inspectionType" AS "Inspection",i."scheduledDate" AS "Scheduled",i.status AS "Status",i."repeatDays" AS "Interval (days)" FROM "PropertyInspection" i LEFT JOIN "PropertyUnit" u ON u.id=i."unitId" ORDER BY i."scheduledDate",i.id',
  invoices: 'SELECT "invoiceNo" AS "Invoice","payerName" AS "Payer",category AS "Category","dueDate" AS "Due",amount AS "Amount","paidAmount" AS "Paid",status AS "Status" FROM "FinanceInvoice" ORDER BY "dueDate",id',
  payments: 'SELECT "receiptNo" AS "Receipt",method AS "Method","paidAt" AS "Date",CASE WHEN "isRefund" THEN -amount ELSE amount END AS "Cash movement (BDT)" FROM "FinancePayment" ORDER BY "paidAt" DESC,id',
  expenses: 'SELECT title AS "Expense",category AS "Category",amount AS "Amount","incurredAt" AS "Incurred" FROM "Expense" ORDER BY "incurredAt" DESC,id',
  templates: 'SELECT key AS "Key",channel AS "Channel",name AS "Template",body AS "Body" FROM "CommunicationTemplate" ORDER BY key',
  dispatch: 'SELECT recipient AS "Recipient",channel AS "Channel",status AS "Status",error AS "Delivery detail","createdAt" AS "Queued" FROM "CommunicationLog" ORDER BY "createdAt" DESC,id',
  alerts: `SELECT name AS "New inquiry",subject AS "Subject","createdAt" AS "Received" FROM "Inquiry" WHERE status='NEW' ORDER BY "createdAt" DESC,id`,
  settings: `SELECT COALESCE(s."billingDay",5) AS "Billing day",COALESCE(s."graceDays",5) AS "Grace days",COALESCE(s."lateFeePercent",0) AS "Late fee (%)" FROM (VALUES (1)) d(n) LEFT JOIN "OperationsSettings" s ON s.id='default'`,
  access: `SELECT * FROM (VALUES ('ADMIN','Manage operational records, approve commissions and record payouts'),('AGENT','Staff dashboard and existing CRM tools'),('VENDOR','Own account and submissions'),('CUSTOMER','Own account and inquiries')) AS r("Role","Access")`,
}

// Only these static statements can be selected by the caller. Filter values use bound parameters.
const sources: Record<string,string> = {
  buildings: 'SELECT id,name FROM "Building"', units: `SELECT u.id,concat(b.name,' / ',u."unitNumber") AS name FROM "PropertyUnit" u JOIN "Building" b ON b.id=u."buildingId"`,
  properties:'SELECT id,title AS name FROM "Property"', types:'SELECT id,name FROM "PropertyTypeConfig"', amenities:'SELECT id,name FROM "AmenityConfig"',
  tenants:'SELECT id,"fullName" AS name FROM "Tenant"', buyers:'SELECT id,"fullName" AS name FROM "Buyer"',
  customers:`SELECT id,concat("firstName",' ',"lastName",' · ',email) AS name FROM "User" WHERE role='CUSTOMER'`,
  applications:`SELECT id,"applicantName" AS name FROM "RentalApplication" WHERE status IN ('SUBMITTED','SCREENING')`,
  approved:`SELECT a.id,a."applicantName" AS name FROM "RentalApplication" a LEFT JOIN "Lease" l ON l."applicationId"=a.id WHERE a.status='APPROVED' AND l.id IS NULL`,
  leases:`SELECT id,"leaseNumber" AS name FROM "Lease" WHERE status='ACTIVE'`,
  deposits:`SELECT d.id,concat(l."leaseNumber",' · ',d."amountHeld"-d."amountRefunded") AS name FROM "SecurityDeposit" d JOIN "Lease" l ON l.id=d."leaseId" WHERE d."amountHeld">d."amountRefunded"`,
  offers:`SELECT o.id,concat(p.title,' · ',o."offerAmount") AS name FROM "PropertyOffer" o JOIN "Property" p ON p.id=o."propertyId" WHERE o.status='SUBMITTED'`,
  inquiries:'SELECT id,name FROM "Inquiry"', activities:`SELECT id,title AS name FROM "LeadActivity" WHERE status='PENDING'`,
  requests:`SELECT id,title AS name FROM "MaintenanceRequest" WHERE status='OPEN'`, vendors:'SELECT id,name FROM "Vendor"',
  orders:`SELECT w.id,m.title AS name FROM "WorkOrder" w JOIN "MaintenanceRequest" m ON m.id=w."requestId" WHERE w.status='PENDING'`,
  inspections:`SELECT id,concat("inspectionType",' · ',"scheduledDate"::date) AS name FROM "PropertyInspection" WHERE status='SCHEDULED'`,
  invoices:`SELECT id,"invoiceNo" AS name FROM "FinanceInvoice" WHERE amount>"paidAmount" AND status!='VOID'`,
  rentInvoices:`SELECT id,"invoiceNo" AS name FROM "FinanceInvoice" WHERE category='RENT' AND amount>"paidAmount" AND status!='VOID'`,
  payments:`SELECT id,"receiptNo" AS name FROM "FinancePayment" WHERE NOT "isRefund"`,
  messages: `SELECT id,concat(channel,' · ',recipient,' · ',left(body,60)) AS name FROM "CommunicationLog" WHERE status IN ('QUEUED','FAILED')`,
  templates:'SELECT id,name FROM "CommunicationTemplate" WHERE "isActive"',
}
export async function getOptions(source: string) {
  return prisma.$queryRaw<Array<{ id:string;name:string }>>(Prisma.sql`SELECT * FROM (${Prisma.raw(sources[source])}) source ORDER BY name,id`)
}

const reportViews: Record<string,string> = {
  property: 'SELECT title AS "Property",city AS "City",status AS "Listing status","priceMin" AS "Price (BDT)" FROM "Property" ORDER BY title,id',
  occupancy: `SELECT "Building",count(*)::int AS "Units",count(*) FILTER (WHERE "Status"='OCCUPIED')::int AS "Occupied",count(*) FILTER (WHERE "Status"='VACANT')::int AS "Vacant" FROM (${views.units}) units GROUP BY "Building" ORDER BY "Building"`,
  rental: views.schedule, tenant: views.tenants, expense: views.expenses, service: views.requests,
  agent: `SELECT concat(u."firstName",' ',u."lastName") AS "Beneficiary",l.status AS "Status",sum(l."netAmount")::text AS "Net commission (BDT)" FROM "CommissionLedger" l JOIN "User" u ON u.id=l."beneficiaryUserId" GROUP BY u.id,l.status ORDER BY 1,u.id,l.status`,
  revenue: `SELECT p."paidAt" AS "Date",i.category AS "Category",p."receiptNo" AS "Receipt",CASE WHEN p."isRefund" THEN -p.amount ELSE p.amount END AS "Net receipt (BDT)" FROM "FinancePayment" p JOIN "FinanceInvoice" i ON i.id=p."invoiceId" ORDER BY p."paidAt" DESC,p.id`,
  financial: `SELECT COALESCE((SELECT sum(CASE WHEN "isRefund" THEN -amount ELSE amount END) FROM "FinancePayment"),0)::text AS "Invoice cash received (net)", COALESCE((SELECT sum(amount) FROM "Expense"),0)::text AS "Expenses",COALESCE((SELECT sum(amount) FROM "AgentPayout"),0)::text AS "Commissions paid",COALESCE((SELECT sum("confirmedReceiptAmount"-"refundedAmount") FROM "Deal" WHERE status!='DRAFT'),0)::text AS "Deal receipts (separate register)"`,
}
views.statements = `SELECT b.name AS "Building",b."ownerName" AS "Owner",
 COALESCE(r.received,0)::text AS "Rent received", COALESCE(e.spent,0)::text AS "Expenses",
 (COALESCE(r.received,0)-COALESCE(e.spent,0))::text AS "Net (BDT)"
 FROM "Building" b LEFT JOIN (SELECT u."buildingId",sum(CASE WHEN p."isRefund" THEN -p.amount ELSE p.amount END) received
 FROM "FinancePayment" p JOIN "FinanceInvoice" i ON i.id=p."invoiceId" JOIN "Lease" l ON l.id=i."leaseId" JOIN "PropertyUnit" u ON u.id=l."unitId" GROUP BY u."buildingId") r ON r."buildingId"=b.id
 LEFT JOIN (SELECT "buildingId",sum(amount) spent FROM "Expense" GROUP BY "buildingId") e ON e."buildingId"=b.id ORDER BY b.name,b.id`
function integrations():Row[] {
  return ['EMAIL','SMS'].map(channel=>({
    Channel:channel, Gateway:process.env['ERP_'+channel+'_GATEWAY_URL'] && process.env['ERP_'+channel+'_GATEWAY_TOKEN']?'Configured':'Not configured',
    Configuration:'ERP_'+channel+'_GATEWAY_URL / ERP_'+channel+'_GATEWAY_TOKEN',
  }))
}
export function getRows(group:string, tab:string, page:number, status:string, exporting=false) {
  if(group==='configuration' && tab==='access')return prisma.operationsSettings.findUnique({where:{id:'default'}}).then(s=>[
    {Role:'ADMIN',Workspaces:'All workspaces; commission approval and payouts'},
    {Role:'AGENT',Workspaces:(s?.agentGroups??[]).join(', ')||'No additional operations workspaces'},
    {Role:'CUSTOMER / VENDOR',Workspaces:'Own account only'},
  ] as Row[])
  if(group==='configuration' && tab==='integrations')return Promise.resolve(integrations())
  const source = (group === 'reports' ? reportViews : views)[tab]
  if (!source) throw new Error('Unknown report')
  const filter = tab === 'units' && ['VACANT','OCCUPIED','RESERVED','UNDER_MAINTENANCE'].includes(status)
    ? Prisma.sql`WHERE "Status"::text=${status}` : Prisma.empty
  const limit = exporting ? Prisma.empty : Prisma.sql`LIMIT 51 OFFSET ${(page-1)*50}`
  return prisma.$queryRaw<Row[]>(Prisma.sql`SELECT * FROM (${Prisma.raw(source)}) records ${filter} ${limit}`)
}
