import { createRequire } from 'node:module'
import { checkMedia } from './check-media.mjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

if (existsSync('.env')) process.loadEnvFile('.env')
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL for the local smoke test.')
const database = new URL(process.env.DATABASE_URL)
assert(['localhost', '127.0.0.1', '[::1]'].includes(database.hostname), 'Smoke tests require loopback PostgreSQL.')
const schema = 'release_smoke_' + randomBytes(8).toString('hex')
database.searchParams.set('schema', schema)

const base = 'http://127.0.0.1:39173'
const temp = mkdtempSync(join(tmpdir(), 'shopnoland-smoke-'))
const mailPath = join(temp, 'password-reset.json')
const mockMailer = `
  import { writeFileSync } from 'node:fs'
  const fetch = globalThis.fetch
  globalThis.fetch = (input, init) => {
    if (input === 'https://api.resend.com/emails') {
      writeFileSync(process.env.SMOKE_MAIL_PATH, init.body, { mode: 0o600 })
      return Promise.resolve(Response.json({ id: 'smoke-mail' }))
    }
    return fetch(input, init)
  }
`
const env = {
  ...process.env,
  DATABASE_URL: database.href,
  NEXTAUTH_URL: base,
  NEXTAUTH_SECRET: randomBytes(40).toString('hex'),
  KYC_ENCRYPTION_KEY: randomBytes(32).toString('hex'),
  RESEND_API_KEY: 'smoke-not-a-real-key',
  PASSWORD_RESET_FROM: 'staff@example.invalid',
  SMOKE_MAIL_PATH: mailPath,
  NODE_ENV: 'production',
}
const prisma = new PrismaClient({ datasourceUrl: database.href })
const password = randomBytes(18).toString('hex')
const mediaFolder = schema.replaceAll('_', '-')
const adminEmail = 'admin@example.invalid'
const customerEmail = 'customer@example.invalid'
let server
let stderr = ''

async function request(path, { cookie, body, method = 'GET' } = {}) {
  return fetch(base + path, {
    redirect: 'manual',
    method,
    headers: { ...(cookie && { cookie }), ...(body && { 'Content-Type': 'application/json' }) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  })
}

function cookies(response) {
  return response.headers.getSetCookie().map(cookie => cookie.split(';', 1)[0]).join('; ')
}

async function login(email, credential, role) {
  const csrf = await request('/api/auth/csrf')
  const response = await fetch(base + '/api/auth/callback/credentials', {
    method: 'POST',
    redirect: 'manual',
    headers: { cookie: cookies(csrf), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      csrfToken: (await csrf.json()).csrfToken,
      email, password: credential, callbackUrl: base, json: 'true',
    }),
    signal: AbortSignal.timeout(10_000),
  })
  const cookie = cookies(response)
  const session = await request('/api/auth/session', { cookie })
  assert.equal((await session.json()).user?.role, role)
  return cookie
}

try {
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { env, stdio: 'inherit' })
  const admin = await prisma.user.create({
    data: { email: adminEmail, firstName: 'Audit', lastName: 'Admin', role: 'ADMIN', passwordHash: await bcrypt.hash(password, 10) },
  })
  await prisma.inquiry.create({
    data: { name: 'Guest', email: customerEmail, phone: '00000000001', message: 'Historical guest inquiry' },
  })
  await prisma.financePayment.create({ data: { receiptNo: 'SMOKE-001', amount: 7654 } })
  await prisma.property.createMany({
    data: Array.from({ length: 13 }, (_, index) => ({
      slug: 'fixture-listing-' + index,
      title: 'Fixture listing ' + index,
      address: 'Test address',
      city: 'Fixture City',
      priceMin: 1000,
      isPublished: true,
    })),
  })
  // Public reads no longer create default sections. Provision the test page explicitly.
  await prisma.pageGadget.create({ data: {
    pageSlug: 'properties', gadgetKey: 'property-catalog', variant: 2, title: 'Catalog', content: {},
  } })
  const preloader = 'data:text/javascript;base64,' + Buffer.from(mockMailer).toString('base64')
  server = spawn(process.execPath, ['--import', preloader, 'node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '39173'], {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  server.stdout.resume()
  server.stderr.on('data', data => { stderr += data })
  let ready = false
  for (let attempt = 0; attempt < 60 && server.exitCode === null; attempt++) {
    if ((await request('/api/auth/session').catch(() => null))?.ok) {
      ready = true
      break
    }
    await delay(150)
  }
  assert(ready, 'Production server did not start')
  for (const path of ['/', '/about-us', '/blog', '/properties', '/contact', '/account/register', '/admin/auth/reset-password']) {
    assert.equal((await request(path)).status, 200, path)
  }
  assert.equal((await request('/test')).status, 307)
  const firstPage = await request('/properties?city=Fixture+City')
  assert((await firstPage.text()).replaceAll('<!-- -->', '').includes('Page 1'), 'Catalog first page missing')
  const secondPage = await request('/properties?city=Fixture+City&page=2')
  assert((await secondPage.text()).replaceAll('<!-- -->', '').includes('Page 2'), 'Catalog second page missing')
  const listed = await request('/api/properties?limit=5&page=2')
  assert.equal((await listed.json()).items.length, 5)

  for (const [legacy, target] of [['sign-in', 'login'], ['sign-up', 'register'], ['lock-screen', 'login']]) {
    const response = await request('/admin/auth/' + legacy)
    assert.equal(response.status, 307)
    assert.equal(new URL(response.headers.get('location'), base).pathname, '/account/' + target)
  }
  const locations = async path => (await (await request('/api/locations/' + path)).json()).items
  const divisions = await locations('divisions')
  assert.equal(divisions.length, 8)
  const districts = await locations('districts?divisionId=BD-C')
  assert(districts.some(row => row.id === 'BD-13'))
  const thanas = await locations('thanas?districtId=BD-13')
  const thanaId = thanas.find(row => row.name === 'Gulshan').id
  const registration = { firstName: 'Audit', lastName: 'Customer', email: customerEmail, password }
  const register = data => request('/api/account/register', { method: 'POST', body: data })
  assert.equal((await register(registration)).status, 400)
  const location = { divisionId: 'BD-C', districtId: 'BD-13', thanaId }
  assert.equal((await register({ ...registration, ...location, divisionId: 'BD-A' })).status, 400)
  assert.equal((await register({ ...registration, ...location })).status, 201)
  const savedUser = await prisma.user.findUniqueOrThrow({ where: { email: customerEmail } })
  assert.equal(savedUser.thanaId, thanaId)
  assert.equal(savedUser.firstName, 'Audit')
  assert.equal(savedUser.lastName, 'Customer')
  const customer = await login(customerEmail, password, 'CUSTOMER')
  const staff = await login(adminEmail, password, 'ADMIN')
  const require = createRequire(import.meta.url)
  require('tsx/cjs')
  const { MENU_ITEMS } = require('../admin/assets/data/menu-items.ts')
  const links = MENU_ITEMS.flatMap(parent => parent.children ?? [parent]).filter(item => item.url)
  const broken = []
  async function readPanel(path) {
    const result = await fetch(base + path, {
      headers: { cookie: staff }, redirect: 'manual', signal: AbortSignal.timeout(15000),
    })
    const body = await result.text()
    if (!result.ok || !result.headers.get('content-type')?.includes('text/html') ||
        /data-dgst="[^"]+"|NEXT_REDIRECT|NEXT_HTTP_ERROR_FALLBACK|:E\{\\"digest/.test(body)) broken.push(path)
    return body
  }
  for (const { url } of links) await readPanel(url)
  assert.deepEqual(broken, [], 'Admin page response failed')
  console.log('Authenticated staff navigation passed for ' + links.length + ' menu entries.')
  const allProperties = await readPanel('/admin/property/list')
  assert(allProperties.includes('All Properties') && allProperties.includes('Fixture listing '), 'Missing initial admin list')
  const second = await readPanel('/admin/property/list?page=2')
  assert(second.includes('Fixture listing '), 'Admin property pagination failed')
  const empty = await readPanel('/admin/property/list?q=NothingMatches')
  assert(empty.includes('\\"items\\":[]'), 'Admin property search failed')
  const inspectorPrompt = await readPanel('/admin/property/details')
  assert(inspectorPrompt.includes('Select a property to inspect'), 'Property Inspector missing guidance without id')
  const missingInspector = await readPanel('/admin/property/details?id=missing-smoke-id')
  assert(missingInspector.includes('No property found for ID'), 'Property Inspector should not fall back on missing id')
  assert(!missingInspector.includes('Sample address'), 'Property Inspector leaked another listing on missing id')
  assert.deepEqual(broken, [], 'Property page response failed')
  const verificationState = async (cookie) => (await (await request('/api/account/kyc', { cookie })).json()).application
  assert.equal(await verificationState(customer), null)
  assert.equal((await request('/api/account/kyc')).status, 401)
  const images = [
    Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRjcAAAAASUVORK5CYII=', 'base64'),
    Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=', 'base64'),
  ]
  const submitVerification = (revision = 0, verificationHeader = true) => {
    const body = new FormData()
    for (const [field, value] of Object.entries({
      legalName: 'Example Reviewer Fixture', dateOfBirth: '1997-06-03', nidNumber: '০০০০০০০০০০',
      district: 'Dhaka', presentAddress: 'Fixture address for verification', sameAddress: 'on', disclosure: 'on', revision: String(revision),
    })) body.set(field, value)
    body.set('nidFront', new Blob([images[0]], { type: 'image/png' }), 'fixture-front.png')
    body.set('nidBack', new Blob([images[1]], { type: 'image/png' }), 'fixture-back.png')
    return fetch(base + '/api/account/kyc', { method: 'POST', headers: { cookie: customer, ...(verificationHeader && { 'X-KYC-Request': '1' }) }, body })
  }
  assert.equal((await submitVerification(0, false)).status, 403)
  assert.equal((await submitVerification()).status, 201)
  assert.equal((await submitVerification()).status, 409)
  assert.equal((await verificationState(customer)).status, 'PENDING')
  const application = await prisma.kycApplication.findFirstOrThrow()
  assert.equal(Buffer.from(application.identity).includes('Example Reviewer Fixture'), false)
  assert.equal(Buffer.from(application.nidFront).equals(images[0]), false)
  const attachment = `/api/admin/kyc/${application.id}/documents/front?revision=1`
  assert.equal((await request(attachment, { cookie: customer })).status, 403)
  const assistantEmail = 'agent@example.invalid'
  await prisma.user.create({ data: { firstName: 'Agent', lastName: 'Fixture', email: assistantEmail, role: 'AGENT', passwordHash: admin.passwordHash } })
  const agent = await login(assistantEmail, password, 'AGENT')
  assert.equal((await request(attachment, { cookie: agent })).status, 403)
  const deniedQueue = await request('/admin/kyc', { cookie: agent })
  assert.ok([200, 404].includes(deniedQueue.status))
  const deniedHtml = await deniedQueue.text()
  assert.doesNotMatch(deniedHtml, /Identity verification pending|Pending review|Example Reviewer Fixture/)
  const document = await request(attachment, { cookie: staff })
  assert.equal(document.status, 200)
  assert.equal(document.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual(Buffer.from(await document.arrayBuffer()), images[0])
  const queue = await request('/admin/kyc', { cookie: staff })
  assert.equal(queue.status, 200)
  assert.match(await queue.text(), /Identity verification pending/)
  const review = await request(`/admin/kyc/${application.id}`, { cookie: staff })
  assert.equal(review.status, 200)
  assert.match(await review.text(), /Example Reviewer Fixture/)
  const decide = (cookie, body) => fetch(base + `/api/admin/kyc/${application.id}`, {
    method: 'PATCH', headers: { cookie, 'X-KYC-Request': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const approve = { status: 'APPROVED', revision: 1, confirmed: true }
  assert.equal((await decide(agent, approve)).status, 403)
  assert.equal((await decide(staff, { ...approve, confirmed: false })).status, 400)
  const corrections = 'Please retake the back photo.'
  assert.equal((await decide(staff, { status: 'CHANGES_REQUESTED', revision: 1, reason: corrections })).status, 200)
  assert.equal((await verificationState(customer)).reason, corrections)
  assert.equal((await submitVerification(1)).status, 201)
  assert.equal((await request(attachment, { cookie: staff })).status, 404)
  assert.equal((await decide(staff, approve)).status, 409)
  assert.equal((await decide(staff, { ...approve, revision: 2 })).status, 200)
  const verified = await verificationState(customer)
  assert.equal(verified.status, 'APPROVED')
  assert.ok(verified.reviewedAt)
  assert.equal(await prisma.kycReview.count({ where: { applicationId: application.id } }), 2)
  assert.equal((await submitVerification(2)).status, 409)

  assert.equal((await request('/api/admin/properties', { cookie: customer })).status, 401)
  const inquiriesBefore = await request('/api/account/inquiries', { cookie: customer })
  assert.equal((await inquiriesBefore.json()).items.length, 0)
  assert.equal((await prisma.inquiry.findFirst({ where: { email: customerEmail } })).userId, null)
  const uploadedBytes = await sharp({ create: { width: 2, height: 2, channels: 3, background: '#123456' } }).png().toBuffer()
  const uploadForm = new FormData()
  uploadForm.set('folder', mediaFolder)
  uploadForm.set('file', new File([uploadedBytes], 'fixture.png', { type: 'image/png' }))
  const upload = await fetch(base + '/api/admin/media', { method: 'POST', headers: { cookie: staff }, body: uploadForm })
  assert.equal(upload.status, 201, 'Admin media upload')
  const uploaded = (await upload.json()).items[0]
  assert(uploaded.url.startsWith('/uploads/' + mediaFolder + '/'))
  const media = await request(uploaded.url)
  assert.equal(media.status, 200, 'New uploaded media must be served without restarting Next.js')
  assert.deepEqual(Buffer.from(await media.arrayBuffer()), uploadedBytes)
  const removed = await request('/api/admin/media/' + uploaded.id, { method: 'DELETE', cookie: staff })
  assert(removed.ok, 'Test upload could not be removed')

  const otherEmail = 'another@example.invalid'
  await prisma.user.create({ data: { email: otherEmail, firstName: 'Other', lastName: 'User', passwordHash: admin.passwordHash } })
  const other = await login(otherEmail, password, 'CUSTOMER')
  await checkMedia({ env, base, staff, customer, other, request, prisma })

  const deal = await prisma.deal.create({ data: { dealNumber: 'SMOKE-DEAL' } })
  const ledger = await prisma.commissionLedger.create({
    data: {
      dealId: deal.id, beneficiaryUserId: admin.id, level: 1, qualifyingBase: 1000,
      calculatedAmount: 500, netAmount: 500, status: 'APPROVED', eventKey: 'SMOKE-LEDGER',
    },
  })
  const payoutRequest = {
    method: 'POST', cookie: staff, body: { beneficiaryUserId: admin.id, ledgerIds: [ledger.id] },
  }
  const payoutResponse = await request('/api/admin/finance/payouts', payoutRequest)
  assert.equal(payoutResponse.status, 201, 'Admin commission payout')
  const { payout } = await payoutResponse.json()
  assert.equal(payout.amount, 500)
  assert.equal((await request('/api/admin/finance/payouts', payoutRequest)).status, 409)
  const receipt = await request('/admin/finance/commissions/receipt/' + payout.id, { cookie: staff })
  assert((await receipt.text()).includes(payout.receiptNumber), 'Commission receipt missing')

  const analytics = await request('/admin/dashboards/analytics', { cookie: staff })
  assert.equal(analytics.status, 200)
  const analyticsHtml = await analytics.text()
  assert(analyticsHtml.includes('7,654'), 'Recorded payment missing from analytics')
  assert(analyticsHtml.includes('Registered members') && analyticsHtml.includes('Buyers'), 'Analytics member/buyer cards missing')
  const customerDashboard = await readPanel('/admin/dashboards/customer')
  assert(!customerDashboard.includes('80,675'), 'Demo figure leaked into customer dashboard')
  const mediaSearch = await request('/api/admin/media?q=NothingMatchesMedia', { cookie: staff })
  assert.equal(mediaSearch.status, 200)
  assert.deepEqual((await mediaSearch.json()).items, [])
  const listing = await request('/api/admin/properties', {
    method: 'POST', cookie: staff,
    body: { title: 'Staff listing', address: 'Sample address', description: '<strong>Formatted listing</strong>', isPublished: true },
  })
  assert.equal(listing.status, 201)
  const { item } = await listing.json()
  const inspected = await readPanel('/admin/property/details?id=' + encodeURIComponent(item.id))
  assert(inspected.includes('Staff listing') && inspected.includes(item.id), 'Property Inspector missing selected property')
  assert((await (await request('/properties/' + item.slug)).text()).includes('<strong>Formatted listing</strong>'), 'Formatted listing markup missing')
  assert.equal((await request('/api/inquiries', {
    method: 'POST', cookie: customer, body: { name: 'Customer', phone: '00000000002', message: 'New inquiry', propertyId: item.id },
  })).status, 201)
  const inquiries = await request('/api/account/inquiries', { cookie: customer })
  assert.deepEqual((await inquiries.json()).items.map(inquiry => inquiry.message), ['New inquiry'])
  const favorite = await request('/api/account/favorites', { method: 'POST', cookie: customer, body: { propertyId: item.id } })
  assert(favorite.ok)
  assert((await (await request('/api/account/favorites', { cookie: customer })).json()).ids.includes(item.id))

  assert.equal((await request('/api/auth/password-reset', { method: 'POST', body: { email: adminEmail } })).status, 202)
  const mail = JSON.parse(readFileSync(mailPath, 'utf8'))
  assert.deepEqual(mail.to, [adminEmail])
  const token = new URL(mail.text.match(/https?:\/\/\S+/)[0]).hash.slice(1)
  const recovery = await prisma.user.findUnique({ where: { id: admin.id } })
  assert.notEqual(recovery.passwordResetHash, token)
  const nextPassword = randomBytes(18).toString('hex')
  const reset = { method: 'PATCH', body: { token, password: nextPassword } }
  assert.equal((await request('/api/auth/password-reset', reset)).status, 200)
  assert.equal((await request('/api/auth/password-reset', reset)).status, 400)
  assert.equal((await request('/api/admin/properties', { cookie: staff })).status, 401)
  await login(adminEmail, nextPassword, 'ADMIN')
  console.log('Production release smoke tests passed.')
} catch (error) {
  if (stderr) console.error(stderr)
  throw error
} finally {
  if (server?.exitCode === null) {
    const exited = new Promise(resolve => server.once('exit', resolve))
    server.kill()
    await exited
  }
  assert.match(schema, /^release_smoke_[a-f0-9]{16}$/)
  await prisma.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE')
  await prisma.$disconnect()
  rmSync(temp, { recursive: true, force: true })
}
