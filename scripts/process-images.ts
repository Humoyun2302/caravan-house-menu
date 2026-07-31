/**
 * Crop dish photos from printed menu pages, enhance, and save as WebP.
 * Preserves original source-menu files unchanged.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const menuPath = path.join(root, 'data', 'caravan-house-menu.json')
const outDir = path.join(root, 'public', 'dishes')
const reportPath = path.join(root, 'docs', 'menu-import-report.md')

type Dish = {
  slug: string
  sourcePage: string
  grid: { row: number; col: number }
  cols?: number
  rows?: number
  section?: string
  needsReview?: boolean
  reviewNotes?: string
  translations: Record<string, { name: string; description: string }>
  priceCents: number
  categorySlug: string
  sourceMenuNumber: number | null
}

type MenuData = {
  categories: unknown[]
  dishes: Dish[]
  unclear: { item: string; issue: string; action: string }[]
}

const PAGE_FILES: Record<string, string> = {
  'soups-salads': 'source-menu/menu-soups-salads.png',
  'main-dishes': 'source-menu/menu-main-dishes.png',
  'desserts-sides': 'source-menu/menu-desserts-sides.png',
}

/** Tuned crop regions: content area relative to full page */
const PAGE_LAYOUT: Record<
  string,
  { top: number; bottom: number; left: number; right: number; rows: number; cols: number }
> = {
  'soups-salads': { top: 0.16, bottom: 0.9, left: 0.03, right: 0.97, rows: 4, cols: 4 },
  'main-dishes': { top: 0.2, bottom: 0.88, left: 0.03, right: 0.97, rows: 3, cols: 4 },
  'desserts-sides': { top: 0.18, bottom: 0.72, left: 0.04, right: 0.96, rows: 2, cols: 4 },
}

const SIDES_LAYOUT = { top: 0.74, bottom: 0.9, left: 0.04, right: 0.96, rows: 1, cols: 4 }

async function cropDish(dish: Dish, pagePath: string, meta: { width: number; height: number }) {
  const layout =
    dish.section === 'sides'
      ? SIDES_LAYOUT
      : PAGE_LAYOUT[dish.sourcePage]

  if (!layout) throw new Error(`No layout for ${dish.sourcePage}`)

  const cols = dish.cols ?? layout.cols
  const rows = dish.rows ?? layout.rows
  const contentW = meta.width * (layout.right - layout.left)
  const contentH = meta.height * (layout.bottom - layout.top)
  const cellW = contentW / cols
  const cellH = contentH / rows

  // Circular food photo sits in upper ~62% of each cell; inset to drop price bubble & label
  const padX = cellW * 0.12
  const padTop = cellH * 0.02
  const photoSize = Math.min(cellW - padX * 2, cellH * 0.58)

  const left = Math.round(meta.width * layout.left + dish.grid.col * cellW + (cellW - photoSize) / 2)
  const top = Math.round(meta.height * layout.top + dish.grid.row * cellH + padTop)
  const size = Math.round(photoSize)

  const outFile = path.join(outDir, `${dish.slug}.webp`)

  await sharp(pagePath)
    .extract({
      left: Math.max(0, left),
      top: Math.max(0, top),
      width: Math.min(size, meta.width - left),
      height: Math.min(size, meta.height - top),
    })
    .resize(800, 800, { fit: 'cover' })
    .modulate({ brightness: 1.05, saturation: 1.08 })
    .sharpen({ sigma: 0.8 })
    .webp({ quality: 82 })
    .toFile(outFile)

  return { outFile, publicUrl: `/dishes/${dish.slug}.webp`, width: 800, height: 800 }
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true })
  fs.mkdirSync(path.dirname(reportPath), { recursive: true })

  const menu: MenuData = JSON.parse(fs.readFileSync(menuPath, 'utf8'))
  const pageMeta: Record<string, { width: number; height: number; path: string }> = {}

  for (const [key, rel] of Object.entries(PAGE_FILES)) {
    const full = path.join(root, rel)
    const m = await sharp(full).metadata()
    pageMeta[key] = { width: m.width!, height: m.height!, path: full }
  }

  const results: {
    slug: string
    ok: boolean
    url?: string
    error?: string
    needsReview?: boolean
  }[] = []

  for (const dish of menu.dishes) {
    try {
      const page = pageMeta[dish.sourcePage]
      const cropped = await cropDish(dish, page.path, page)
      results.push({
        slug: dish.slug,
        ok: true,
        url: cropped.publicUrl,
        needsReview: dish.needsReview,
      })
      console.log('✓', dish.slug, cropped.publicUrl)
    } catch (e) {
      results.push({
        slug: dish.slug,
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        needsReview: true,
      })
      console.error('✗', dish.slug, e)
    }
  }

  const ok = results.filter((r) => r.ok)
  const failed = results.filter((r) => !r.ok)
  const review = menu.dishes.filter((d) => d.needsReview)

  const md = `# Caravan House Menu Import Report

Generated: ${new Date().toISOString()}

## Summary

| Metric | Count |
|--------|------:|
| Categories | ${menu.categories.length} |
| Dishes | ${menu.dishes.length} |
| Images processed | ${ok.length} |
| Image failures | ${failed.length} |
| Needs manual review | ${review.length + menu.unclear.length} |
| EN translations | ${menu.dishes.length} |
| UZ translations | ${menu.dishes.length} |
| RU translations | ${menu.dishes.length} |

## Categories imported

${menu.categories.map((c: { slug: string; translations: { en: { name: string } } }) => `- \`${c.slug}\` — ${c.translations.en.name}`).join('\n')}

## Dishes & prices

| # | Slug | Name (EN) | Price USD | Image | Review |
|---|------|-----------|----------:|-------|--------|
${menu.dishes
  .map((d) => {
    const img = results.find((r) => r.slug === d.slug)
    const price = (d.priceCents / 100).toFixed(2)
    return `| ${d.sourceMenuNumber ?? '—'} | ${d.slug} | ${d.translations.en.name} | $${price} | ${img?.ok ? img.url : 'FAILED'} | ${d.needsReview ? 'Yes' : 'No'} |`
  })
  .join('\n')}

## Unclear information

${menu.unclear.map((u) => `- **${u.item}**: ${u.issue} → *${u.action}*`).join('\n')}

## Image failures

${failed.length === 0 ? '_None_' : failed.map((f) => `- ${f.slug}: ${f.error}`).join('\n')}

## Notes

- Original files in \`source-menu/\` were not modified.
- Crops remove price bubbles and labels as much as grid geometry allows; low-resolution printed photos may still need manual replacement.
- Working hours seeded as placeholders — confirm with restaurant.
`

  fs.writeFileSync(reportPath, md)
  console.log('\nReport written to', reportPath)
  console.log(`Processed ${ok.length}/${menu.dishes.length} images`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
