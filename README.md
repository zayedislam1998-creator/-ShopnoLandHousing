# ShopnoLand Housing

ShopnoLand Housing is a multi-division commerce, real estate, hospitality, student hostel, construction material, and healthcare platform built with Next.js App Router, Prisma, and PostgreSQL. One codebase serves the public storefront/catalog, the customer & vendor portal, and the staff operations workspace.

| Area | Where to start | How it works |
| --- | --- | --- |
| Public storefront & catalog | `/`, `/properties`, `/properties/[slug]` | Dynamic homepage and landing sections load from [page builder](lib/page-builder.ts) and [site menus](lib/menus.ts) with instant cross-tab updates via [content update listener](components/common/ContentUpdateListener.tsx). Listings support native category/status/type/city filtering, 6-per-page server pagination via [property queries](lib/properties.ts), progressive `Load Next` reveal via [load more bar](components/elements/LoadMoreBar.tsx), `1:1` full-image cards, sanitized rich descriptions via [markup sanitization](lib/property-description.ts), and Cash-on-Delivery orders / booking requests via [listing flow](lib/listing-flow.ts) and [order actions](components/elements/PropertyOrderActions.tsx). |
| Member portal (`/account`) | `/account`, `/account/login`, `/account/register` | Responsive dashboard and mobile bottom navigation in [account dashboard](components/account/AccountDashboardClient.tsx) for orders & inquiries, saved items, vendor listings, private member files, referrals, and persistent [member notifications](components/account/MemberNotificationsTab.tsx). Public registration validates Bangladesh Division → District → Thana via [registration location](components/account/RegistrationLocation.tsx), and [3-step KYC](components/account/AccountKyc.tsx) encrypts NID documents and optional business details via [KYC handling](lib/kyc.ts). |
| Staff workspace (`/admin`) | `/admin`, `/admin/dashboards/analytics` | Role-guarded staff panel with 60 menu destinations in [staff navigation](admin/assets/data/menu-items.ts) and [panel auth](lib/panel-user.ts): Page Gadget Builder (`Hero` unlimited slides, aspect presets & instant save), Header/Footer Menu Builder, WebP-capable Media Manager (resolution/size metadata & in-place optimization), Smart Property Builder, CRM & Deals with multi-level [commission engine](lib/commissions.ts), Manual [KYC review](app/api/admin/kyc/%5Bid%5D/route.ts), persistent [notifications](lib/notifications.ts), 9 ERP operations groups controlled by [operations access](lib/operations/access.ts), and [system health diagnostics](app/api/admin/system-health/route.ts). |

## Run locally

The application targets Node.js 24, npm, and PostgreSQL 16. Install dependencies with `npm ci`, copy [.env.example](.env.example) to `.env`, and replace the placeholders.

- `DATABASE_URL`: PostgreSQL connection string for your development or staging database.
- `NEXTAUTH_URL` and `NEXTAUTH_SECRET`: Set `NEXTAUTH_URL` to `http://localhost:3000` locally (HTTPS is required by [check-release-env](scripts/check-release-env.mjs) in production). Use a random `NEXTAUTH_SECRET` of at least 32 characters (`openssl rand -base64 32`).
- `KYC_ENCRYPTION_KEY`: 64-character hex string (`openssl rand -hex 32`) for AES-256-GCM encryption of applicant NID documents. Keep this key unchanged once records exist; [check-release-env](scripts/check-release-env.mjs) does not validate this key automatically.
- `RESEND_API_KEY` and `PASSWORD_RESET_FROM`: Required by [password reset](app/api/auth/password-reset/route.ts) and validated in production releases by [check-release-env](scripts/check-release-env.mjs). Optional for local development if staff email recovery isn't exercised.

For a fresh database, run these commands from the repository root:

```sh
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open [localhost:3000](http://localhost:3000) (`npm run dev` runs Next.js Turbopack with automatic context sync via `predev`). The [seed script](prisma/seed.ts) populates site settings, menus, page sections, Bangladesh registration locations (`division` / `district` / `thana`), sample listings/articles, and media assets. Review migration history before migrating an existing production database.

For staff access, `npm run create-admin` runs an [interactive admin upsert](scripts/create-admin.ts). Providing an existing email updates its password, grants `ADMIN`, and activates the account.

## Project map

Counts come from the local App Router files. Each dynamic pattern counts once. Redirect-only paths are separate. Actual menus, published content and access depend on database records and the signed-in user.

<!-- context:start -->
Next.js 16.4.6 · React 19.3.1 · NextAuth 4.24.15 · Prisma 6.19.3 · TypeScript 5.9.3 (package-lock.json)

14 site pages · 34 staff and sign-in pages · 49 route handlers · 33 redirect paths

`postgresql` · 49 models · 7 migrations · Roles `ADMIN`, `AGENT`, `VENDOR`, `CUSTOMER`

**Site and accounts**

`/`, `/about-us`, `/account`, `/account/login`, `/account/register`, `/blog`, `/blog/[slug]`, `/contact`, `/our-service`, `/privacy-policy`, `/properties`, `/properties/[slug]`, `/reviews`, `/team`.

**Operations groups** at `/admin/operations/[group]`

`inventory`, `rentals`, `sales`, `crm`, `maintenance`, `finance`, `communication`, `reports`, `configuration`.

**Environment keys** in `.env.example`

`DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `KYC_ENCRYPTION_KEY`, `RESEND_API_KEY`, `PASSWORD_RESET_FROM`.

<details>
<summary>Staff pages, HTTP handlers and redirects</summary>

**Staff and sign-in pages**

- `/admin/agents/add`, `/admin/agents/details`, `/admin/agents/grid-view`, `/admin/agents/list-view`
- `/admin/auth/reset-password`
- `/admin/customers/add`, `/admin/customers/details`, `/admin/customers/grid-view`, `/admin/customers/list-view`
- `/admin/dashboards/agent`, `/admin/dashboards/analytics`, `/admin/dashboards/customer`
- `/admin/finance/commissions`, `/admin/finance/commissions/receipt/[id]`
- `/admin/gadgets`
- `/admin/kyc`, `/admin/kyc/[id]`
- `/admin/media`
- `/admin/menus`
- `/admin/messages`
- `/admin/notifications`
- `/admin/operations/[group]`
- `/admin/post`, `/admin/post/create`, `/admin/post/details`
- `/admin/property/add`, `/admin/property/details`, `/admin/property/grid`, `/admin/property/list`, `/admin/property/smart-builder`
- `/admin/reviews`
- `/admin/sales/commissions`, `/admin/sales/deals`
- `/admin/settings`

**Route handlers**

- `/api/account/favorites`, `/api/account/inquiries`, `/api/account/kyc`, `/api/account/media`, `/api/account/media/[id]`, `/api/account/media/optimize`, `/api/account/notifications`, `/api/account/profile`, `/api/account/properties`, `/api/account/properties/[id]`, `/api/account/register`, `/api/account/upload`
- `/api/admin/agents`, `/api/admin/agents/[id]`
- `/api/admin/categories`
- `/api/admin/commissions/programs`
- `/api/admin/customers`, `/api/admin/customers/[id]`
- `/api/admin/deals`, `/api/admin/deals/[id]`
- `/api/admin/finance/payouts`
- `/api/admin/gadgets`
- `/api/admin/inquiries`, `/api/admin/inquiries/[id]`
- `/api/admin/kyc/[id]`, `/api/admin/kyc/[id]/documents/[side]`
- `/api/admin/media`, `/api/admin/media/[id]`, `/api/admin/media/optimize`
- `/api/admin/menus`
- `/api/admin/notifications`
- `/api/admin/operations/export`
- `/api/admin/posts`, `/api/admin/posts/[id]`
- `/api/admin/properties`, `/api/admin/properties/[id]`
- `/api/admin/property-types`
- `/api/admin/reviews`, `/api/admin/reviews/[id]`
- `/api/admin/settings`
- `/api/admin/system-health`
- `/api/auth/[...nextauth]`, `/api/auth/password-reset`
- `/api/inquiries`
- `/api/locations/[level]`
- `/api/media-files/[folder]/[file]`
- `/api/properties`
- `/api/reviews`
- `/favicon.ico`

**Redirects**

- `/admin` → `/admin/dashboards/analytics`
- `/admin/auth/lock-screen`, `/admin/auth/sign-in` → `/account/login`
- `/admin/auth/sign-up` → `/account/register`
- `/property-details-v1`, `/property-details-v2`, `/property-details-v3`, `/property-details-v4`, `/property-halfmap-grid`, `/property-halfmap-list`, `/search-result`, `/sidebar-grid`, `/sidebar-list`, `/test`, `/topmap-grid`, `/topmap-list` → `/properties`
- `/index2`, `/index3`, `/index4` → `/`
- `/blog-detail`, `/blog-grid` → `/blog`
- `/faq`, `/loan-caculator`, `/pricing` → `/contact`
- `/admin/inbox` → `/admin/messages`
- `/admin/orders` → `/admin/sales/deals`
- `/admin/transactions` → `/admin/finance/commissions`
- `/add-property`, `/my-property` → `/account?tab=listings`
- `/dashboard` → `/account`
- `/message` → `/account?tab=inquiries`
- `/my-favorites` → `/account?tab=favorites`
- `/my-profile` → `/account?tab=profile`

</details>

<details>
<summary>Prisma models and migration history</summary>

`AgentPayout`, `AmenityConfig`, `BlogPost`, `Building`, `Buyer`, `CommissionLedger`, `CommissionProgram`, `CommissionTierRule`, `CommunicationLog`, `CommunicationTemplate`, `Deal`, `DealRefund`, `Expense`, `Favorite`, `FinanceInvoice`, `FinancePayment`, `Inquiry`, `KycApplication`, `KycReview`, `LeadActivity`, `Lease`, `MaintenanceRequest`, `MediaAsset`, `MediaContent`, `Notification`, `OperationSubmission`, `OperationsSettings`, `PageGadget`, `Property`, `PropertyCategory`, `PropertyInspection`, `PropertyMedia`, `PropertyOffer`, `PropertyTypeConfig`, `PropertyUnit`, `RegistrationDistrict`, `RegistrationDivision`, `RegistrationThana`, `RentSchedule`, `RentalApplication`, `Review`, `SecurityDeposit`, `SiteSettings`, `TeamMember`, `Tenant`, `Testimonial`, `User`, `Vendor`, `WorkOrder`.

- [20261203000100_baseline](prisma/migrations/20261203000100_baseline/migration.sql)
- [20261203000200_builder_and_password_reset](prisma/migrations/20261203000200_builder_and_password_reset/migration.sql)
- [20261211000100_manual_kyc](prisma/migrations/20261211000100_manual_kyc/migration.sql)
- [20261213000100_shared_media](prisma/migrations/20261213000100_shared_media/migration.sql)
- [20261213000200_product_catalog_csv](prisma/migrations/20261213000200_product_catalog_csv/migration.sql)
- [20261213000300_registration_locations](prisma/migrations/20261213000300_registration_locations/migration.sql)
- [20261214000100_persistent_notifications](prisma/migrations/20261214000100_persistent_notifications/migration.sql)

</details>
<!-- context:end -->

## Media and identity documents

[Upload handling](lib/media-upload.ts) separates site images and member files. The [upload URL rewrite](next.config.mjs) sends requests to the [media handler](app/api/media-files/%5Bfolder%5D/%5Bfile%5D/route.ts). It reads database content for revised assets and can read registered legacy files from disk. A published property can make linked member images public. Identity documents use a separate encrypted [submission flow](app/api/account/kyc/route.ts) and [staff review endpoint](app/api/admin/kyc/%5Bid%5D/route.ts).

### Import existing uploads

For a disk-based installation, stop old writers and apply the shared media migration before importing. On the host with the original `public/uploads` files, run `node --import tsx scripts/import-media.ts` with `DATABASE_URL` set. For a local environment file, insert `--env-file=.env` before `--import`.

The [importer](scripts/import-media.ts) defaults to a dry run. Append `--apply` to copy eligible registered images into PostgreSQL and verify their bytes. It leaves disk files in place. Check skipped records, unregistered files, legacy member ownership and sample image URLs before retiring disk storage. The [deployment script](deploy.sh) does not run this import.

## Checks and documentation

- `npx tsc --noEmit` runs TypeScript type checking. `npm run lint` runs ESLint. `npm run build` builds the production bundle and `npm start` serves it.
- `node --import tsx scripts/check-panel-navigation.mjs` verifies all 60 panel menu links, role/group visibility boundaries, and sign-in destinations.
- After `npm run build`, `node scripts/smoke-release.mjs` runs end-to-end release checks (including [shared media checks](scripts/check-media.mjs)) against a temporary loopback PostgreSQL schema with simulated email delivery. See the [smoke test](scripts/smoke-release.mjs) for covered flows.
- Production deployment uses [deploy script](deploy.sh) (which enforces [check-release-env](scripts/check-release-env.mjs), lint, audit, build, migrations, and PM2 via [ecosystem config](ecosystem.config.cjs)). Bulk catalog imports are handled by [CSV importer](scripts/import-products-csv.ts).
- `npm run context -- "/admin/kyc"` locates matching routes, components, and symbols directly from local sources.
- `npm run context:check` verifies generated route/model summaries and local Markdown links; `npm run context:sync` refreshes the generated sections here and in [AGENTS.md](AGENTS.md). `npm run dev` also refreshes context on startup via `predev`. Prose outside the context markers is maintained manually.
