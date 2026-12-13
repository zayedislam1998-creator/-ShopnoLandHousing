export const groups = {
  inventory: { label: 'Property Operations', tabs: { buildings: 'Buildings', units: 'Units', types: 'Property types', amenities: 'Amenities' } },
  rentals: { label: 'Rentals', tabs: { tenants: 'Tenants', applications: 'Applications', leases: 'Leases & renewals', schedule: 'Rent schedule', deposits: 'Security deposits' } },
  sales: { label: 'Sales Pipeline', tabs: { buyers: 'Buyers', offers: 'Offers' } },
  crm: { label: 'Follow-ups & Viewings', tabs: { activities: 'Activities' } },
  maintenance: { label: 'Maintenance', tabs: { requests: 'Requests', orders: 'Work orders', vendors: 'Vendors', inspections: 'Inspections' } },
  finance: { label: 'Finance', tabs: { invoices: 'Invoices', payments: 'Payments & refunds', expenses: 'Expenses', statements: 'Owner statements' } },
  communication: { label: 'Communication', tabs: { templates: 'Templates', dispatch: 'Delivery queue', alerts: 'Notifications' } },
  reports: { label: 'Reports', tabs: { property: 'Property', occupancy: 'Occupancy', rental: 'Rental', revenue: 'Revenue', expense: 'Expense', tenant: 'Tenant', service: 'Maintenance', agent: 'Agent', financial: 'Financial' } },
  configuration: { label: 'Operations Settings', tabs: { settings: 'Billing defaults', access: 'Permissions', integrations: 'Integrations', health: 'Server Health' } },
} as const

export type Group = keyof typeof groups
export function isGroup(value: string): value is Group { return Object.hasOwn(groups, value) }

export type Field = { name: string; label: string; kind: string; optional?: boolean }
type Form = { title: string; fields: Field[] }
const field = (name: string, label: string, kind = 'text', optional = false): Field => ({ name, label, kind, optional })
const amount = field('amount', 'Amount (BDT)', 'number')
const notes = field('notes', 'Notes', 'textarea', true)
const title = field('title', 'Title')
const unit = field('unitId', 'Unit', '@units')
const building = field('buildingId', 'Building', '@buildings')
const tenant = field('tenantId', 'Tenant', '@tenants')
const start = field('startDate', 'Start date', 'date')
const end = field('endDate', 'End date', 'date')
const rent = field('monthlyRent', 'Monthly rent (BDT)', 'number')
const phone = field('phone', 'Phone')
const create = (title: string, ...fields: Field[]): Form => ({ title, fields })

export const forms: Record<string, Record<string, Form>> = {
  buildings: { building: create('Add building', field('name','Building name'), field('code','Building code'), field('address','Address'), field('city','City'), field('ownerName','Owner name','text',true)) },
  units: { unit: create('Add unit', building, field('unitNumber','Unit number'), field('propertyId','Linked listing','@properties',true), rent, field('salePrice','Sale price (BDT)','number')) },
  types: { type: create('Add property type', field('name','Type name'), field('slug','Slug')), assignType: create('Assign type to listing', field('propertyId','Listing','@properties'),field('typeId','Custom type','@types')) },
  amenities: { amenity: create('Add amenity',field('name','Amenity name')), assignAmenity: create('Add amenity to listing',field('propertyId','Listing','@properties'),field('amenityId','Amenity','@amenities')) },
  tenants: { tenant: create('Add tenant',field('fullName','Tenant name'),phone,field('email','Email','email',true)) },
  applications: { application: create('Submit application',unit,tenant), reviewApplication: create('Review application',field('applicationId','Application','@applications'),field('status','Decision','APPROVED|REJECTED')) },
  leases: { lease: create('Activate lease',field('applicationId','Approved application','@approved'),start,end,rent), renew: create('Renew lease',field('leaseId','Lease','@leases'), end), endLease: create('Terminate lease',field('leaseId','Lease','@leases')) },
  schedule: { lateFee: create('Issue late fee',field('invoiceId','Rent invoice','@rentInvoices')) },
  deposits: { deposit: create('Record deposit received',field('leaseId','Lease','@leases'),amount,notes), returnDeposit: create('Return deposit',field('depositId','Deposit','@deposits'),amount) },
  buyers: { buyer: create('Add buyer',field('fullName','Buyer name'),phone,field('userId','Linked customer','@customers',true)) },
  offers: { offer: create('Record offer',field('buyerId','Buyer','@buyers'),field('propertyId','Listing','@properties'),amount,notes), convertOffer: create('Accept offer and create draft deal',field('offerId','Offer','@offers')) },
  activities: { activity: create('Schedule activity',field('inquiryId','Inquiry','@inquiries'),field('type','Activity','FOLLOW_UP|VIEWING|CALL|EMAIL|WHATSAPP'),title,field('scheduledAt','Scheduled date','date'),notes), completeActivity: create('Complete activity',field('activityId','Pending activity','@activities')) },
  requests: { request: create('Open maintenance request',unit,title,field('description','Description','textarea'),field('priority','Priority','MEDIUM|LOW|HIGH|URGENT')) },
  vendors: { vendor: create('Add service vendor',field('name','Name'),field('specialty','Specialty'),phone) },
  orders: { workOrder: create('Assign work order',field('requestId','Open request','@requests'),field('vendorId','Service vendor','@vendors'),field('scheduledDate','Scheduled date','date')), finishWork: create('Complete and post expense',field('orderId','Work order','@orders'),field('actualCost','Actual cost (BDT)','number')) },
  inspections: { inspection: create('Schedule inspection',unit,field('inspectionType','Inspection','ROUTINE|MOVE_IN|MOVE_OUT|PREVENTIVE'),field('scheduledDate','Scheduled date','date'),field('repeatDays','Repeat every (days)','number',true)), finishInspection: create('Complete inspection',field('inspectionId','Inspection','@inspections'),notes) },
  invoices: { invoice: create('Issue invoice',field('payerName','Payer'),field('category','Category','SERVICE_CHARGE|BOOKING|SALE_INSTALLMENT'),amount,field('dueDate','Due date','date')) },
  payments: { payment: create('Record payment',field('invoiceId','Open invoice','@invoices'),amount,field('method','Method','CASH|BANK_TRANSFER|BKASH|NAGAD|CARD_ONLINE|CHEQUE')), refund: create('Refund payment',field('paymentId','Original payment','@payments'),amount,notes) },
  expenses: { expense: create('Record expense',title,building,field('category','Category','UTILITY|STAFF|MAINTENANCE|MARKETING|OTHER'),amount) },
  templates: { template: create('Save communication template',field('key','Template key'),field('name','Name'),field('channel','Channel','EMAIL|SMS'),field('subject','Subject','text',true),field('body','Message body','textarea')) },
  dispatch: { queue: create('Queue message',field('templateId','Template','@templates'),field('recipient','Recipient'),field('customer','Customer name','text',true),field('amount','Amount','number',true),field('link','Referral link','url',true)), deliver: create('Send queued message',field('messageId','Queued or failed message','@messages')) },
  access: { permission: create("Change agent access",field("module","Workspace","inventory|rentals|sales|crm|maintenance|finance|communication|reports"),field("decision","Access","GRANT|REVOKE")) },
  settings: { settings: create('Save billing defaults',field('billingDay','Default billing day (1–28)','number'),field('graceDays','Grace period (days)','number'),field('lateFeePercent','Late fee (%)','number')) },
}
