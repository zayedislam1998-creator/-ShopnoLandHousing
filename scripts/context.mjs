import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n')
const code = value => '\x60' + value + '\x60'
const list = values => values.map(code).join(', ')
const args = process.argv.slice(2)

function files(dir) {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap(entry => {
    const path = dir + '/' + entry.name
    if (entry.isSymbolicLink() || entry.name.startsWith('.') || entry.name === 'node_modules') return []
    return entry.isDirectory() ? files(path) : [path]
  }).sort()
}

function route(file) {
  const parts = file.split('/').slice(1, -1)
  return '/' + parts.filter(s => !/^\(.*\)$|^@/.test(s)).join('/')
}

function routeGroups(urls) {
  const groups = new Map()
  for (const url of urls.sort()) {
    const depth = url.startsWith('/api/admin/') ? 4 : 3
    const key = url.split('/').slice(0, depth).join('/')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(url)
  }
  return Array.from(groups.values(), items => '- ' + list(items)).join('\n')
}

// Read only application source. No persistent index, environment files or uploaded data.
function search(query) {
  const paths = ['app', 'admin', 'components', 'features', 'lib', 'utils', 'styles', 'scripts']
    .flatMap(files).filter(f => /\.(?:[cm]?[jt]sx?|s?css)$/.test(f) && !f.endsWith('.min.css'))
  paths.push('prisma/schema.prisma', 'prisma/seed.ts', 'proxy.ts', 'next.config.mjs')
  const hits = []
  for (const file of paths) {
    if (file === 'scripts/context.mjs') continue
    const url = file.startsWith('app/') && /\/(?:page|route)\.[jt]sx?$/.test(file) ? route(file) : ''
    const path = file.toLowerCase()
    const lines = read(file).toLowerCase().split('\n')
    const line = lines.findIndex(s => s.includes(query))
    const declaration = line < 0 ? -1 : lines.findIndex(s => s.includes(query) &&
      ['function ', 'class ', 'type ', 'const ', 'model '].some(prefix => s.includes(prefix + query)))
    const rank = url.toLowerCase() === query || declaration >= 0 ? 0 : path.split('/').pop().includes(query) ? 1
      : path.includes(query) || url.toLowerCase().includes(query) ? 2 : line >= 0 ? 3 : 4
    const match = declaration < 0 ? line : declaration
    if (rank < 4) hits.push({ rank, text: file + (match < 0 ? '' : ':' + (match + 1)) + (url ? '  ' + url : '') })
  }
  for (const hit of hits.sort((a, b) => a.rank - b.rank).slice(0, 8)) console.log(hit.text)
  if (!hits.length) console.log('No source matches.')
}

async function inventory() {
  const { default: config } = await import('../next.config.mjs')
  const redirects = new Map()
  for (const { source, destination } of await config.redirects?.() ?? []) {
    // The local config groups fixed legacy URLs as /:demo(a|b|c).
    const names = source.match(/^\/:\w+\(([\w|-]+)\)$/)?.[1]
    if (names) for (const name of names.split('|')) redirects.set('/' + name, destination)
    else if (/^\/[\w/-]*$/.test(source)) redirects.set(source, destination)
    else throw Error('Review redirect pattern ' + source)
  }
  const site = [], staff = [], handlers = []
  for (const file of files('app')) {
    if (!/\/(page|route)\.[jt]sx?$/.test(file) || file.includes('/_')) continue
    const url = route(file)
    if (/\/route\./.test(file)) {
      handlers.push(url)
      continue
    }
    // Only a one-statement redirect page qualifies. Conditional access checks are pages.
    const alias = read(file).match(/export default (?:async )?function\s*\w*\([^)]*\)\s*\{\s*(?:return\s+)?redirect\(['"]([^'"]+)['"]\)\s*;?\s*\}/)
    if (alias && !redirects.has(url)) redirects.set(url, alias[1])
    if (!redirects.has(url)) (file.startsWith('app/(admin)/') ? staff : site).push(url)
  }
  const schema = read('prisma/schema.prisma')
  const models = [...schema.matchAll(/^model\s+(\w+)/gm)].map(m => m[1])
  const roles = schema.match(/enum UserRole\s*\{([^}]+)\}/)?.[1].match(/^\s*(\w+)/gm)?.map(s => s.trim())
  const db = schema.match(/datasource\s+\w+\s*\{\s*provider\s*=\s*"([^"]+)"/)?.[1]
  const migrations = files('prisma/migrations').filter(f => f.endsWith('/migration.sql'))
  const lock = JSON.parse(read('package-lock.json')).packages
  const stack = Object.entries({ next: 'Next.js', react: 'React', 'next-auth': 'NextAuth', prisma: 'Prisma', typescript: 'TypeScript' })
    .map(([key, label]) => label + ' ' + lock['node_modules/' + key].version).join(' · ')
  const env = [...read('.env.example').matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map(m => m[1])
  const { tsImport } = await import('tsx/esm/api')
  const { groups } = await tsImport('../lib/operations/catalog.ts', import.meta.url)
  if (!roles || !db || !models.length || !env.length || !migrations.length) throw Error('Review schema or configuration format')
  const summary = [
    stack + ' (package-lock.json)',
    site.length + ' site pages · ' + staff.length + ' staff and sign-in pages · ' + handlers.length +
      ' route handlers · ' + redirects.size + ' redirect paths',
    code(db) + ' · ' + models.length + ' models · ' + migrations.length + ' migrations · Roles ' + list(roles),
  ].join('\n\n')
  const byTarget = new Map()
  for (const [url, target] of redirects) {
    if (!byTarget.has(target)) byTarget.set(target, [])
    byTarget.get(target).push(url)
  }
  return {
    'README.md': [
      summary,
      '**Site and accounts**\n\n' + list(site.sort()) + '.',
      '**Operations groups** at ' + code('/admin/operations/[group]') + '\n\n' + list(Object.keys(groups)) + '.',
      '**Environment keys** in ' + code('.env.example') + '\n\n' + list(env) + '.',
      '<details>\n<summary>Staff pages, HTTP handlers and redirects</summary>',
      '**Staff and sign-in pages**\n\n' + routeGroups(staff),
      '**Route handlers**\n\n' + routeGroups(handlers),
      '**Redirects**\n\n' + Array.from(byTarget, ([target, urls]) => '- ' + list(urls.sort()) + ' → ' + code(target)).join('\n'),
      '</details>',
      '<details>\n<summary>Prisma models and migration history</summary>',
      list(models.sort()) + '.',
      migrations.map(f => '- [' + f.split('/')[2] + '](' + f + ')').join('\n'),
      '</details>',
    ].join('\n\n'),
    'AGENTS.md': summary + '\n\nOperations groups ' + list(Object.keys(groups)) + '.',
  }
}

async function refresh(mode) {
  const start = '<!-- context:start -->', end = '<!-- context:end -->'
  const { scripts } = JSON.parse(read('package.json'))
  const changes = []
  for (const [file, section] of Object.entries(await inventory())) {
    const current = read(file)
    const [before, rest, extra] = current.split(start)
    if (extra !== undefined || !rest?.includes(end) || current.split(end).length !== 2) throw Error('Check markers in ' + file)
    const next = before + start + '\n' + section + '\n' + end + rest.split(end)[1]
    for (const [, name] of next.matchAll(/\x60npm run ([\w:-]+)/g)) {
      if (!Object.hasOwn(scripts, name)) throw Error(file + ' references missing npm script ' + name)
    }
    for (const [, path] of next.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (!path.includes('://') && !existsSync(join(root, decodeURIComponent(path)))) throw Error(file + ' references missing ' + path)
    }
    if (next !== current) changes.push({ file, next })
  }
  if (!changes.length && mode !== '--auto') console.log('Project context is current.')
  for (const { file, next } of changes) {
    if (mode === '--check') {
      console.warn(file + ' is stale. Run npm run context:sync.')
      process.exitCode = 1
    } else {
      writeFileSync(join(root, file), next)
      console.log('Updated ' + file)
    }
  }
}

try {
  if (['--auto', '--sync', '--check'].includes(args[0])) await refresh(args[0])
  else if (args.join(' ').trim()) search(args.join(' ').trim().toLowerCase())
  else console.log('npm run context -- <route, path or text> | npm run context:sync | npm run context:check')
} catch (error) {
  console.warn('Context refresh failed. ' + error.message)
  if (args[0] !== '--auto') process.exitCode = 1
}
