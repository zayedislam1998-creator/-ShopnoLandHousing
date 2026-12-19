import { PrismaClient } from '@prisma/client'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const prisma = new PrismaClient()
const apply = process.argv.includes('--apply')
const bytes = readFileSync(new URL('../public/shopno-green-city.jpg', import.meta.url))
const sha256 = createHash('sha256').update(bytes).digest('hex')
const fileName = 'shopno-green-city-' + sha256.slice(0, 16) + '.jpg'
const url = '/uploads/logo/' + fileName
const name = 'Shopno Green City Ltd.'

function rewrite(value) {
  if (Array.isArray(value)) return value.map(rewrite)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rewrite(item)]))
  }
  if (typeof value !== 'string') return value
  if (/^\/uploads\/logo\/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo\.jpg$/.test(value)) return url
  return value.replace(/Shopno ?Land Housing/g, name)
    .replaceAll('স্বপ্ন ল্যান্ড হাউজিংয়ের', 'স্বপ্ন গ্রীন সিটি লিমিটেডের')
    .replaceAll('স্বপ্ন ল্যান্ড হাউজিং', 'স্বপ্ন গ্রীন সিটি লিমিটেড')
    .replaceAll('এফ আর এম শপিং কমপ্লেক্স, ক্যাপসুলের দক্ষিণ পাশ (আন্ডার গ্রাউন্ড), টাঙ্গাইল।', 'মমতা কমপ্লেক্স, ক্লাব রোড, টাঙ্গাইল')
    .replace(/01628-?982555/g, '')
    .replace('q=Tangail,Bangladesh', 'q=Mamata+Complex,Club+Road,Tangail,Bangladesh')
}

async function update(db) {
  const settings = await db.siteSettings.findUniqueOrThrow({ where: { id: 'default' } })
  if (!['Shopno Land Housing', name].includes(settings.siteName)) throw Error('Unexpected site')
  const changes = []
  function collect(model, rows, fields) {
    for (const row of rows) {
      const data = {}
      for (const key of fields) {
        const next = rewrite(row[key])
        if (JSON.stringify(next) === JSON.stringify(row[key])) continue
        data[key] = next
      }
      if (Object.keys(data).length) changes.push({ model, where: { id: row.id, updatedAt: row.updatedAt }, data })
    }
  }
  collect('siteSettings', [settings], ['siteName','tagline','logoUrl','logoLightUrl','faviconUrl','address','footerText','contactConfig','aboutConfig','seoMeta'])
  collect('pageGadget', await db.pageGadget.findMany(), ['title','content'])
  collect('property', await db.property.findMany({ where: { sku: { startsWith: 'SLH-' }, submittedById: null } }),
    ['title','nameBn','summary','description','tags','seoMeta','dynamicSpecs','address'])
  console.log(changes.length, 'records', url)
  if (!apply || !changes.length) return
  const asset = await db.mediaAsset.findUnique({ where: { url }, include: { content: true } })
  if (asset && (asset.scope !== 'site' || asset.content?.sha256 !== sha256)) throw Error('Logo URL conflict')
  if (!asset) await db.mediaAsset.create({ data: {
    url, fileName, title: name, altText: 'স্বপ্ন গ্রীন সিটি লিমিটেড', folder: 'logo',
    mimeType: 'image/jpeg', sizeBytes: bytes.length, revision: 1, content: { create: { bytes, sha256 } },
  } })
  for (const { model, where, data } of changes) await db[model].update({ where, data })
}

try {
  if (apply) await prisma.$transaction(update, { timeout: 60000 })
  else await update(prisma)
} finally {
  await prisma.$disconnect()
}
