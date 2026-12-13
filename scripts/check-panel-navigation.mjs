// Run with node --import tsx scripts/check-panel-navigation.mjs
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { getMenuItems } = require('../admin/helpers/Manu.ts')
const { destinationFor, returnPath } = require('../lib/auth-destination.ts')
const { groups } = require('../lib/operations/catalog.ts')
const leaves = (role, allowed = []) => getMenuItems(role, allowed)
  .flatMap(item => item.children ?? [item]).filter(item => item.url)
const admin = leaves('ADMIN')
assert.equal(new Set(admin.map(item => item.key)).size, admin.length)

for (const { url } of admin) {
  const path = new URL(url, 'https://example.org').pathname
  const page = path.replace(/^\/admin/, '/admin/(panel)').replace(/operations\/[\w-]+/, 'operations/[group]')
  assert.ok(existsSync('app/(admin)' + page + '/page.tsx'), url)
  assert.equal(destinationFor('ADMIN', returnPath({ redirectTo: url })), url)
  assert.equal(destinationFor('CUSTOMER', url), '/account')
}

for (const [group, config] of Object.entries(groups)) {
  const urls = leaves('AGENT', [group]).map(item => item.url)
  for (const tab of Object.keys(config.tabs)) {
    const url = '/admin/operations/' + group + '?tab=' + tab
    assert.ok(admin.some(item => item.url === url), url)
    assert.equal(urls.includes(url), group !== 'configuration')
    assert.equal(destinationFor('AGENT', url, [group]), group === 'configuration' ? '/admin/dashboards/analytics' : url)
  }
}
assert.ok(!leaves('AGENT').some(item => item.url.startsWith('/admin/operations/')))
for (const path of ['/admin/property/details?id=123', '/account?tab=files', '/admin/property/list?q=New+House&page=2']) {
  const original = new URL(path, 'https://example.org')
  const result = new URL(returnPath({ redirectTo: path }), original.origin)
  original.searchParams.sort()
  result.searchParams.sort()
  assert.equal(result.href, original.href)
}
console.log('Verified ' + admin.length + ' admin links, group visibility and sign-in destinations.')
