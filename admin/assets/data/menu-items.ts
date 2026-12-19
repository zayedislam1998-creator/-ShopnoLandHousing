import { MenuItemType } from '@admin/types/menu'

// ─────────────────────────────────────────────────────────────────────────────
// Shopno Green City Ltd. — Admin Sidebar Menu
// ERP modules link to /admin/operations/[group]?tab=<tab>
// Add a new group/tabs to lib/operations/catalog.ts to extend.
// ─────────────────────────────────────────────────────────────────────────────

export const MENU_ITEMS: MenuItemType[] = [
  // ── Title ────────────────────────────────────────────────────────────────
  { key: 'menu', label: 'Administration', isTitle: true },

  // ── Dashboard ─────────────────────────────────────────────────────────────
  {
    key: 'dashboards',
    label: 'Dashboard Overview',
    icon: 'ri:dashboard-2-line',
    url: '/admin/dashboards/analytics',
    activePath: '/admin/dashboards',
  },

  // ── Website & CMS ─────────────────────────────────────────────────────────
  {
    key: 'cms-group',
    label: 'Website & Builder',
    icon: 'ri:layout-masonry-line',
    children: [
      { key: 'gadgets',  label: 'Theme & Page Builder', url: '/admin/gadgets',  parentKey: 'cms-group' },
      { key: 'menus',    label: 'Menu Builder',          url: '/admin/menus',    parentKey: 'cms-group' },
      { key: 'media',    label: 'File Manager',           url: '/admin/media',    parentKey: 'cms-group' },
      { key: 'settings', label: 'Site Settings',          url: '/admin/settings', parentKey: 'cms-group' },
    ],
  },

  // ── Properties ────────────────────────────────────────────────────────────
  {
    key: 'property',
    label: 'Properties',
    icon: 'ri:community-line',
    children: [
      { key: 'property-list',    label: 'All Properties',      url: '/admin/property/list',                              parentKey: 'property' },
      { key: 'smart-builder',    label: 'Smart Builder',       url: '/admin/property/smart-builder',                     parentKey: 'property' },
      { key: 'property-grid',    label: 'Property Grid',       url: '/admin/property/grid',                              parentKey: 'property' },
      { key: 'add-property',     label: 'Add Property',        url: '/admin/property/add',                               parentKey: 'property' },
      { key: 'property-details', label: 'Property Inspector',  url: '/admin/property/details',                           parentKey: 'property' },
      { key: 'op-buildings',     label: 'Buildings',           url: '/admin/operations/inventory?tab=buildings',         parentKey: 'property' },
      { key: 'op-units',         label: 'Units',               url: '/admin/operations/inventory?tab=units',             parentKey: 'property' },
      { key: 'op-types',         label: 'Property Types',      url: '/admin/operations/inventory?tab=types',             parentKey: 'property' },
      { key: 'op-amenities',     label: 'Amenities',           url: '/admin/operations/inventory?tab=amenities',         parentKey: 'property' },
    ],
  },

  // ── Rentals ───────────────────────────────────────────────────────────────
  {
    key: 'rentals',
    label: 'Rentals',
    icon: 'ri:key-2-line',
    adminOnly: true,
    children: [
      { key: 'op-tenants',       label: 'Tenants',           url: '/admin/operations/rentals?tab=tenants',       parentKey: 'rentals' },
      { key: 'op-applications',  label: 'Applications',      url: '/admin/operations/rentals?tab=applications',  parentKey: 'rentals' },
      { key: 'op-leases',        label: 'Leases',            url: '/admin/operations/rentals?tab=leases',        parentKey: 'rentals' },
      { key: 'op-schedule',      label: 'Rent Schedule',     url: '/admin/operations/rentals?tab=schedule',      parentKey: 'rentals' },
      { key: 'op-deposits',      label: 'Security Deposits', url: '/admin/operations/rentals?tab=deposits',      parentKey: 'rentals' },
    ],
  },

  // ── Sales ─────────────────────────────────────────────────────────────────
  {
    key: 'sales',
    label: 'Sales',
    icon: 'ri:hand-coin-line',
    adminOnly: true,
    children: [
      { key: 'sales-deals',         label: 'Sales Deals',      url: '/admin/sales/deals',                        parentKey: 'sales' },
      { key: 'op-buyers',           label: 'Buyers',           url: '/admin/operations/sales?tab=buyers',        parentKey: 'sales' },
      { key: 'op-offers',           label: 'Offers',           url: '/admin/operations/sales?tab=offers',        parentKey: 'sales' },
      { key: 'sales-commissions',   label: 'Commissions',      url: '/admin/sales/commissions',                  parentKey: 'sales' },
      { key: 'finance-commissions', label: 'Finance Payouts',  url: '/admin/finance/commissions',                parentKey: 'sales' },
    ],
  },

  // ── Leads & CRM ───────────────────────────────────────────────────────────
  {
    key: 'crm-people',
    label: 'Leads & CRM',
    icon: 'ri:contacts-book-3-line',
    children: [
      { key: 'messages',            label: 'Leads & Inquiries',  url: '/admin/messages',                        parentKey: 'crm-people' },
      { key: 'op-activities',       label: 'Follow-ups & Views', url: '/admin/operations/crm?tab=activities',   parentKey: 'crm-people' },
      { key: 'agents-list-view',    label: 'Agents & Team',      url: '/admin/agents/list-view',                parentKey: 'crm-people' },
      { key: 'add-agent',           label: 'Add Agent',          url: '/admin/agents/add',                      parentKey: 'crm-people' },
      { key: 'customers-list-view', label: 'Customers',          url: '/admin/customers/list-view',             parentKey: 'crm-people' },
      { key: 'add-customer',        label: 'Add Customer',       url: '/admin/customers/add',                   parentKey: 'crm-people' },
    ],
  },

  {
    key: 'identity-verification',
    label: 'Identity Verification',
    icon: 'ri:shield-user-line',
    url: '/admin/kyc',
    activePath: '/admin/kyc',
    adminOnly: true,
  },
  {
    key: 'activity-notifications',
    label: 'Activity & Notifications',
    icon: 'ri:notification-3-line',
    url: '/admin/notifications',
    activePath: '/admin/notifications',
  },

  // ── Maintenance ───────────────────────────────────────────────────────────
  {
    key: 'maintenance',
    label: 'Maintenance',
    icon: 'ri:tools-line',
    adminOnly: true,
    children: [
      { key: 'op-requests',    label: 'Requests',    url: '/admin/operations/maintenance?tab=requests',    parentKey: 'maintenance' },
      { key: 'op-orders',      label: 'Work Orders', url: '/admin/operations/maintenance?tab=orders',      parentKey: 'maintenance' },
      { key: 'op-vendors',     label: 'Vendors',     url: '/admin/operations/maintenance?tab=vendors',     parentKey: 'maintenance' },
      { key: 'op-inspections', label: 'Inspections', url: '/admin/operations/maintenance?tab=inspections', parentKey: 'maintenance' },
    ],
  },

  // ── Finance ───────────────────────────────────────────────────────────────
  {
    key: 'finance',
    label: 'Finance',
    icon: 'ri:wallet-3-line',
    adminOnly: true,
    children: [
      { key: 'op-invoices',   label: 'Invoices',         url: '/admin/operations/finance?tab=invoices',   parentKey: 'finance' },
      { key: 'op-payments',   label: 'Payments',         url: '/admin/operations/finance?tab=payments',   parentKey: 'finance' },
      { key: 'op-expenses',   label: 'Expenses',         url: '/admin/operations/finance?tab=expenses',   parentKey: 'finance' },
      { key: 'op-statements', label: 'Owner Statements', url: '/admin/operations/finance?tab=statements', parentKey: 'finance' },
      { key: 'finance-commissions2', label: 'Agent Commissions', url: '/admin/finance/commissions',       parentKey: 'finance' },
    ],
  },

  // ── Communication ─────────────────────────────────────────────────────────
  {
    key: 'communication',
    label: 'Communication',
    icon: 'ri:message-3-line',
    adminOnly: true,
    children: [
      { key: 'op-templates', label: 'Templates',      url: '/admin/operations/communication?tab=templates', parentKey: 'communication' },
      { key: 'op-dispatch',  label: 'Delivery Queue', url: '/admin/operations/communication?tab=dispatch',  parentKey: 'communication' },
      { key: 'op-notifs',    label: 'Notifications',  url: '/admin/operations/communication?tab=alerts',    parentKey: 'communication' },
    ],
  },

  // ── Reports ───────────────────────────────────────────────────────────────
  {
    key: 'reports',
    label: 'Reports',
    icon: 'ri:bar-chart-2-line',
    adminOnly: true,
    children: [
      { key: 'rpt-property',  label: 'Property Reports',    url: '/admin/operations/reports?tab=property',  parentKey: 'reports' },
      { key: 'rpt-occupancy', label: 'Occupancy Reports',   url: '/admin/operations/reports?tab=occupancy', parentKey: 'reports' },
      { key: 'rpt-rental',    label: 'Rental Reports',      url: '/admin/operations/reports?tab=rental',    parentKey: 'reports' },
      { key: 'rpt-revenue',   label: 'Revenue Reports',     url: '/admin/operations/reports?tab=revenue',   parentKey: 'reports' },
      { key: 'rpt-expense',   label: 'Expense Reports',     url: '/admin/operations/reports?tab=expense',   parentKey: 'reports' },
      { key: 'rpt-tenant',    label: 'Tenant Reports',      url: '/admin/operations/reports?tab=tenant',    parentKey: 'reports' },
      { key: 'rpt-service',   label: 'Maintenance Reports', url: '/admin/operations/reports?tab=service',   parentKey: 'reports' },
      { key: 'rpt-agent',     label: 'Agent Reports',       url: '/admin/operations/reports?tab=agent',     parentKey: 'reports' },
      { key: 'rpt-financial', label: 'Financial Reports',   url: '/admin/operations/reports?tab=financial', parentKey: 'reports' },
    ],
  },

  // ── Content & Reviews ─────────────────────────────────────────────────────
  {
    key: 'post',
    label: 'Content & Reviews',
    icon: 'ri:news-line',
    children: [
      { key: 'post-list',   label: 'All Blog Posts',         url: '/admin/post',        parentKey: 'post' },
      { key: 'create-post', label: 'Create Post',            url: '/admin/post/create', parentKey: 'post' },
      { key: 'reviews',     label: 'Reviews & Testimonials', url: '/admin/reviews',     parentKey: 'post' },
    ],
  },

  // ── Operations Settings ───────────────────────────────────────────────────
  {
    key: 'ops-settings',
    label: 'Operations Settings',
    icon: 'ri:settings-3-line',
    adminOnly: true,
    children: [
      { key: 'op-billing',      label: 'Billing Defaults', url: '/admin/operations/configuration?tab=settings',      parentKey: 'ops-settings' },
      { key: 'op-permissions',  label: 'Roles & Access',   url: '/admin/operations/configuration?tab=access',        parentKey: 'ops-settings' },
      { key: 'op-integrations', label: 'Integrations',     url: '/admin/operations/configuration?tab=integrations',  parentKey: 'ops-settings' },
      { key: 'op-health',       label: 'Server Health',    url: '/admin/operations/configuration?tab=health',        parentKey: 'ops-settings' },
    ],
  },
]
