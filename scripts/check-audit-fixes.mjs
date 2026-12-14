import assert from 'node:assert/strict'
import { isPlainObject, parseFiniteNumber, parseJsonObject, parsePositiveInt } from '../lib/api-utils.ts'
import { AuthError, authErrorStatus } from '../lib/auth.ts'
import { parseProductCsv } from '../lib/product-csv.ts'
import { buildPublicPropertyWhere } from '../lib/properties.ts'
import { checkRateLimit } from '../lib/rate-limit.ts'
import { sanitizeSafeHref } from '../lib/safe-url.ts'

async function main() {
  // 1. parseJsonObject & numeric helpers
  assert.equal(isPlainObject({ a: 1 }), true)
  assert.equal(isPlainObject(['a']), false)
  assert.equal(isPlainObject(null), false)

  const badJson = new Request('http://localhost/test', { method: 'POST', body: '{bad', headers: { 'content-type': 'application/json' } })
  const resBadJson = await parseJsonObject(badJson)
  assert.equal(resBadJson.ok, false)
  if (!resBadJson.ok) assert.equal(resBadJson.response.status, 400)

  const arrJson = new Request('http://localhost/test', { method: 'POST', body: '["x"]', headers: { 'content-type': 'application/json' } })
  const resArrJson = await parseJsonObject(arrJson)
  assert.equal(resArrJson.ok, false)
  if (!resArrJson.ok) assert.equal(resArrJson.response.status, 400)

  const okJson = new Request('http://localhost/test', { method: 'POST', body: '{"amount": 150}', headers: { 'content-type': 'application/json' } })
  const resOkJson = await parseJsonObject(okJson)
  assert.equal(resOkJson.ok, true)
  if (resOkJson.ok) assert.equal(resOkJson.data.amount, 150)

  assert.equal(parseFiniteNumber('42.5'), 42.5)
  assert.equal(parseFiniteNumber(''), null)
  assert.equal(parseFiniteNumber(Number.NaN), null)
  assert.equal(parsePositiveInt(10, 1, 100), 10)
  assert.equal(parsePositiveInt(0, 1, 100), null)
  assert.equal(parsePositiveInt(10.5, 1, 100), null)

  // 2. sanitizeSafeHref XSS prevention
  assert.equal(sanitizeSafeHref('javascript:alert(1)'), '#')
  assert.equal(sanitizeSafeHref('  DATA:text/html,<script>  '), '#')
  assert.equal(sanitizeSafeHref('//evil.example/path'), '#')
  assert.equal(sanitizeSafeHref('/properties?city=dhaka'), '/properties?city=dhaka')
  assert.equal(sanitizeSafeHref('https://shopnolandhousing.com/contact'), 'https://shopnolandhousing.com/contact')
  assert.equal(sanitizeSafeHref('mailto:info@shopnolandhousing.com'), 'mailto:info@shopnolandhousing.com')
  assert.equal(sanitizeSafeHref('#pricing'), '#pricing')

  // 3. checkRateLimit window enforcement
  const ns = `test-ns-${Date.now()}`
  assert.equal(checkRateLimit(ns, 'client-1', 2, 10_000).allowed, true)
  assert.equal(checkRateLimit(ns, 'client-1', 2, 10_000).allowed, true)
  const blocked = checkRateLimit(ns, 'client-1', 2, 10_000)
  assert.equal(blocked.allowed, false)
  assert.ok(blocked.retryAfterSec >= 1)

  // 4. AuthError status handling
  assert.equal(authErrorStatus(new AuthError('Forbidden', 403)), 403)
  assert.equal(authErrorStatus(new AuthError('Unauthorized', 401)), 401)
  assert.equal(authErrorStatus(new Error('other')), 401)

  // 5. parseProductCsv explicitPublish & duplicate SKU/slug guard
  const csv = [
    'sku,slug,product_name_en,category_slug,category_publish_status,subcategory_slug,subcategory_publish_status',
    'SKU-1,slug-1,Item One,cat-a,,sub-a,draft',
    'SKU-1,slug-2,Dup SKU,cat-a,published,,',
    'SKU-2,slug-1,Dup Slug,cat-a,published,,',
  ].join('\n')
  const parsedCsv = parseProductCsv(csv)
  assert.equal(parsedCsv.products.length, 1)
  assert.equal(parsedCsv.errors.length, 2)
  const catA = parsedCsv.categories.find((c) => c.slug === 'cat-a')
  const subA = parsedCsv.categories.find((c) => c.slug === 'sub-a')
  assert.equal(catA?.explicitPublish, false)
  assert.equal(subA?.explicitPublish, true)
  assert.equal(subA?.isPublished, false)

  // 6. buildPublicPropertyWhere category & published invariants
  const where = buildPublicPropertyWhere({ category: 'land-plots', status: 'FOR SALE', q: 'dhaka' })
  assert.equal(where.isPublished, true)
  assert.deepEqual(where.category, { OR: [{ slug: 'land-plots' }, { parent: { slug: 'land-plots' } }] })
  assert.ok(Array.isArray(where.OR) && where.OR.length >= 4)

  console.log('Audit verification checks passed.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
