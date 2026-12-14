import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseProductCsv, upsertCategoriesFromPlan } from '../lib/product-csv'
import { prisma } from '../lib/prisma'

async function main() {
  const fileArg = process.argv.find((a) => a.startsWith('--file='))?.slice('--file='.length)
  const filePath = resolve(process.cwd(), fileArg || 'prisma/data/shopnoland-products.csv')
  const forcePublish = process.argv.includes('--publish')
  const mode = process.argv.includes('--create-only') ? 'create-only' : 'migrate'

  const csvText = readFileSync(filePath, 'utf8')
  const { categories, products, errors } = parseProductCsv(csvText)
  if (errors.length > 0) {
    console.error('CSV validation errors:', errors)
    process.exitCode = 1
    return
  }

  const categoryMap = await upsertCategoriesFromPlan(categories, { forcePublish })

  let created = 0
  let updated = 0
  let skipped = 0

  for (const item of products) {
    const categoryId = item.categorySlug
      ? categoryMap.get(item.categorySlug) ??
        (await prisma.propertyCategory.findUnique({ where: { slug: item.categorySlug }, select: { id: true } }))?.id ??
        null
      : null

    const matches = await prisma.property.findMany({
      where: { OR: [{ sku: item.sku }, { slug: item.slug }] },
      select: { id: true, sku: true, slug: true, isPublished: true },
    })

    if (matches.length > 1) {
      throw new Error(
        `SKU "${item.sku}" and slug "${item.slug}" belong to two different existing records (${matches.map((m) => m.id).join(', ')}).`,
      )
    }

    const existing = matches[0] ?? null
    const baseData = {
      sku: item.sku,
      slug: item.slug,
      title: item.title,
      nameBn: item.nameBn,
      summary: item.summary,
      description: item.description,
      status: item.status,
      type: item.type,
      commerceMode: item.commerceMode,
      badgeLabel: item.badgeLabel,
      priceMin: item.priceMin,
      priceMax: item.priceMax,
      sizeUnit: item.sizeUnit,
      address: item.address,
      city: item.city,
      amenities: item.amenities,
      tags: item.tags,
      isFeatured: item.isFeatured,
      sortOrder: item.sortOrder,
      categoryId,
      seoMeta: item.seoMeta,
      dynamicSpecs: item.dynamicSpecs,
    }

    if (existing) {
      if (mode === 'create-only') {
        skipped++
        continue
      }
      await prisma.property.update({
        where: { id: existing.id },
        data: {
          ...baseData,
          isPublished: forcePublish ? true : item.explicitPublish ? item.isPublished : existing.isPublished,
        },
      })
      updated++
    } else {
      await prisma.property.create({
        data: {
          ...baseData,
          isPublished: forcePublish ? true : item.isPublished,
        },
      })
      created++
    }
  }

  console.log(
    JSON.stringify(
      {
        file: filePath,
        categoriesProcessed: categories.length,
        productsProcessed: products.length,
        created,
        updated,
        skipped,
        published: forcePublish ? 'published' : 'from-csv',
      },
      null,
      2,
    ),
  )
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
