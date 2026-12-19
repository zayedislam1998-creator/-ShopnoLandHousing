# ShopnoLand Housing · Working context

This is a navigation guide. The choice of tools, workflow and checks is yours.

<!-- context:start -->
Next.js 16.4.6 · React 19.3.1 · NextAuth 4.24.15 · Prisma 6.19.3 · TypeScript 5.9.3 (package-lock.json)

14 site pages · 34 staff and sign-in pages · 50 route handlers · 33 redirect paths

`postgresql` · 50 models · 10 migrations · Roles `ADMIN`, `AGENT`, `VENDOR`, `CUSTOMER`

Operations groups `inventory`, `rentals`, `sales`, `crm`, `maintenance`, `finance`, `communication`, `reports`, `configuration`.
<!-- context:end -->

## Find the source

`npm run context -- "/api/account/kyc"` looks up a URL pattern. A filename, symbol or phrase works too. Results come from the working tree and include uncommitted source files. [README.md](README.md) contains local setup, the route list and migration links.

| Task | Useful starting points |
| --- | --- |
| Public pages and content | `app/(site)`, [page builder](lib/page-builder.ts), [gadgets](components/gadgets), [menus](lib/menus.ts), [cache tags](lib/cache-tags.ts) |
| Accounts and identity | [Account dashboard](components/account/AccountDashboardClient.tsx), [member APIs](app/api/account), [KYC handling](lib/kyc.ts), [review APIs](app/api/admin/kyc) |
| Staff and permissions | `app/(admin)/admin/(panel)/layout.tsx`, [session helpers](lib/auth.ts), [operations access](lib/operations/access.ts), [staff navigation](admin/assets/data/menu-items.ts) |
| Listings, deals and commissions | [Property queries](lib/properties.ts), [deal endpoints](app/api/admin/deals), [commission logic](lib/commissions.ts), [referral cookie](proxy.ts) |
| Data and media | [Prisma schema](prisma/schema.prisma), [migrations](prisma/migrations), [media references](lib/media.ts), [uploads](lib/media-upload.ts), [delivery](app/api/media-files) |

`requireAdminUser()` accepts staff roles, including agents. `requireOperationsAdmin()` checks for an active administrator in the database. Operations also have group permissions. The menu alone cannot establish access.

For version-specific Next.js questions, the installed guides live under `node_modules/next/dist/docs/`. [TypeScript aliases](tsconfig.json) map `@/` to the root and `@admin/` to `admin/`.

## Architectural guardrails

- **Single `.env` variable (`DATABASE_URL`):** `.env` and hosting environments require only `DATABASE_URL`. Never add required `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `KYC_ENCRYPTION_KEY`, `RESEND_API_KEY`, or SMTP env vars; auth secrets, KYC encryption keys, and SMTP configuration are managed in PostgreSQL (`ServerConfig` via `lib/server-config.ts`) and Admin Site Settings.
- **On-demand Next.js caching only:** Keep `cachedQuery` (`lib/cache-query.ts`) with `revalidateTag(..., { expire: 0 })` and `revalidatePath(...)` (`lib/cache-tags.ts`) on mutations. Never add SSE (`EventSource`), WebSockets, `pg LISTEN/NOTIFY`, polling timers, or auto-reload listeners.
- **Origin & DNS:** Resolve canonical/redirect origins dynamically from `NEXTAUTH_URL` (if explicitly set) or request `Host` / `X-Forwarded-Proto` headers. Do not hardcode `localhost:3000` in production redirects or add manual IPv6/DNS workarounds.

## Keeping context current

After changes to routes, configuration or the schema, `npm run context:sync` can refresh both summaries. `npm run context:check` is read-only. Development startup also tries a refresh. Only the text between the context markers is generated. If behaviour changes, a short edit to the relevant explanation can keep it accurate.
