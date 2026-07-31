import fs from 'node:fs'

const menu = JSON.parse(fs.readFileSync('data/caravan-house-menu.json', 'utf8'))
const RID = 'a1111111-1111-4111-8111-111111111111'
const esc = (s: unknown) => String(s ?? '').replace(/'/g, "''")

const sql: string[] = []
sql.push(`DELETE FROM dish_images WHERE restaurant_id = '${RID}';`)
sql.push(`DELETE FROM dish_translations WHERE restaurant_id = '${RID}';`)
sql.push(`DELETE FROM dishes WHERE restaurant_id = '${RID}';`)
sql.push(`DELETE FROM category_translations WHERE restaurant_id = '${RID}';`)
sql.push(`DELETE FROM categories WHERE restaurant_id = '${RID}';`)

const catIds: Record<string, string> = {}
menu.categories.forEach((c: { slug: string; sortOrder: number; translations: Record<string, { name: string; description: string }> }, i: number) => {
  const id = `b1111111-1111-4111-8111-${String(i + 1).padStart(12, '0')}`
  catIds[c.slug] = id
  sql.push(
    `INSERT INTO categories (id, restaurant_id, slug, sort_order, is_active) VALUES ('${id}', '${RID}', '${c.slug}', ${c.sortOrder}, true);`,
  )
  for (const lang of ['en', 'uz', 'ru'] as const) {
    const t = c.translations[lang]
    sql.push(
      `INSERT INTO category_translations (restaurant_id, category_id, language, name, description) VALUES ('${RID}', '${id}', '${lang}', '${esc(t.name)}', '${esc(t.description)}');`,
    )
  }
})

menu.dishes.forEach(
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
    i: number,
  ) => {
    const id = `c1111111-1111-4111-8111-${String(i + 1).padStart(12, '0')}`
    const cat = catIds[d.categorySlug]
    sql.push(
      `INSERT INTO dishes (id, restaurant_id, category_id, slug, price_cents, currency, portion, unit, published, available, sold_out, seasonal, popular, is_new, vegetarian, spicy, sort_order, source_menu_number, image_status, needs_review, review_notes) VALUES ('${id}', '${RID}', '${cat}', '${d.slug}', ${d.priceCents}, 'USD', ${d.portion ? `'${esc(d.portion)}'` : 'NULL'}, ${d.unit ? `'${esc(d.unit)}'` : 'NULL'}, true, true, false, ${!!d.seasonal}, ${!!d.popular}, ${!!d.is_new}, ${!!d.vegetarian}, ${!!d.spicy}, ${d.sortOrder}, ${d.sourceMenuNumber ?? 'NULL'}, 'ready', ${!!d.needsReview}, ${d.reviewNotes ? `'${esc(d.reviewNotes)}'` : 'NULL'});`,
    )
    for (const lang of ['en', 'uz', 'ru'] as const) {
      const t = d.translations[lang]
      sql.push(
        `INSERT INTO dish_translations (restaurant_id, dish_id, language, name, description) VALUES ('${RID}', '${id}', '${lang}', '${esc(t.name)}', '${esc(t.description)}');`,
      )
    }
    sql.push(
      `INSERT INTO dish_images (restaurant_id, dish_id, storage_path, public_url, alt_text, sort_order, is_primary, width, height) VALUES ('${RID}', '${id}', 'local:${d.slug}.webp', '/dishes/${d.slug}.webp', '${esc(d.translations.en.name)}', 0, true, 800, 800);`,
    )
  },
)

sql.push(`UPDATE restaurant_settings SET logo_url='/brand/logo.webp' WHERE restaurant_id='${RID}';`)
fs.writeFileSync('scripts/seed-menu.sql', sql.join('\n'))
console.log('Wrote', sql.length, 'statements')
