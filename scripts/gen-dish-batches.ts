import fs from 'node:fs'

const menu = JSON.parse(fs.readFileSync('data/caravan-house-menu.json', 'utf8'))
const RID = 'a1111111-1111-4111-8111-111111111111'
const esc = (s: unknown) => String(s ?? '').replace(/'/g, "''")

const catIds: Record<string, string> = {}
menu.categories.forEach((c: { slug: string }, i: number) => {
  catIds[c.slug] = `b1111111-1111-4111-8111-${String(i + 1).padStart(12, '0')}`
})

const batchSize = 5
for (let b = 0; b < Math.ceil(menu.dishes.length / batchSize); b++) {
  const slice = menu.dishes.slice(b * batchSize, (b + 1) * batchSize)
  const sql: string[] = []
  slice.forEach(
    (
      d: {
        slug: string
        categorySlug: string
        priceCents: number
        portion?: string
        unit?: string
        seasonal?: boolean
        popular?: boolean
        is_new?: boolean
        vegetarian?: boolean
        spicy?: boolean
        sortOrder: number
        sourceMenuNumber: number | null
        needsReview?: boolean
        reviewNotes?: string
        translations: Record<string, { name: string; description: string }>
      },
      j: number,
    ) => {
      const i = b * batchSize + j
      const id = `c1111111-1111-4111-8111-${String(i + 1).padStart(12, '0')}`
      const cat = catIds[d.categorySlug]
      sql.push(
        `INSERT INTO dishes (id, restaurant_id, category_id, slug, price_cents, currency, portion, unit, published, available, sold_out, seasonal, popular, is_new, vegetarian, spicy, sort_order, source_menu_number, image_status, needs_review, review_notes) VALUES ('${id}', '${RID}', '${cat}', '${d.slug}', ${d.priceCents}, 'USD', ${d.portion ? `'${esc(d.portion)}'` : 'NULL'}, ${d.unit ? `'${esc(d.unit)}'` : 'NULL'}, true, true, false, ${!!d.seasonal}, ${!!d.popular}, ${!!d.is_new}, ${!!d.vegetarian}, ${!!d.spicy}, ${d.sortOrder}, ${d.sourceMenuNumber ?? 'NULL'}, 'ready', ${!!d.needsReview}, ${d.reviewNotes ? `'${esc(d.reviewNotes)}'` : 'NULL'}) ON CONFLICT (restaurant_id, slug) DO UPDATE SET price_cents=EXCLUDED.price_cents, category_id=EXCLUDED.category_id, published=true, image_status='ready', needs_review=EXCLUDED.needs_review;`,
      )
      for (const lang of ['en', 'uz', 'ru'] as const) {
        const t = d.translations[lang]
        sql.push(
          `INSERT INTO dish_translations (restaurant_id, dish_id, language, name, description) VALUES ('${RID}', '${id}', '${lang}', '${esc(t.name)}', '${esc(t.description)}') ON CONFLICT (dish_id, language) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description;`,
        )
      }
      sql.push(
        `INSERT INTO dish_images (restaurant_id, dish_id, storage_path, public_url, alt_text, sort_order, is_primary, width, height) SELECT '${RID}', '${id}', 'local:${d.slug}.webp', '/dishes/${d.slug}.webp', '${esc(d.translations.en.name)}', 0, true, 800, 800 WHERE NOT EXISTS (SELECT 1 FROM dish_images WHERE dish_id='${id}' AND is_primary=true);`,
      )
    },
  )
  fs.writeFileSync(`scripts/dish-batch-${b}.sql`, sql.join('\n'), 'utf8')
  console.log('batch', b, sql.length)
}
