/**
 * Idempotent menu import into Supabase.
 * Upserts categories, dishes, translations, and image records by slug.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'

config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') })
config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env.local') })

const RESTAURANT_ID = 'a1111111-1111-4111-8111-111111111111'
const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL and key')
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

type Lang = 'en' | 'uz' | 'ru'

async function main() {
  const menu = JSON.parse(
    fs.readFileSync(path.resolve('data/caravan-house-menu.json'), 'utf8'),
  )

  console.log('Importing categories…')
  const categoryIds: Record<string, string> = {}

  for (const cat of menu.categories) {
    const { data: existing } = await supabase
      .from('categories')
      .select('id')
      .eq('restaurant_id', RESTAURANT_ID)
      .eq('slug', cat.slug)
      .maybeSingle()

    let categoryId = existing?.id as string | undefined

    if (categoryId) {
      await supabase
        .from('categories')
        .update({
          sort_order: cat.sortOrder,
          is_active: true,
          archived_at: null,
        })
        .eq('id', categoryId)
    } else {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          restaurant_id: RESTAURANT_ID,
          slug: cat.slug,
          sort_order: cat.sortOrder,
          is_active: true,
        })
        .select('id')
        .single()
      if (error) throw error
      categoryId = data.id
    }

    categoryIds[cat.slug] = categoryId!

    for (const lang of ['en', 'uz', 'ru'] as Lang[]) {
      const t = cat.translations[lang]
      const { data: et } = await supabase
        .from('category_translations')
        .select('id')
        .eq('category_id', categoryId!)
        .eq('language', lang)
        .maybeSingle()

      if (et) {
        await supabase
          .from('category_translations')
          .update({ name: t.name, description: t.description ?? null })
          .eq('id', et.id)
      } else {
        await supabase.from('category_translations').insert({
          restaurant_id: RESTAURANT_ID,
          category_id: categoryId!,
          language: lang,
          name: t.name,
          description: t.description ?? null,
        })
      }
    }
  }

  console.log('Importing dishes…')
  let dishCount = 0

  for (const dish of menu.dishes) {
    const imagePath = `public/dishes/${dish.slug}.webp`
    const hasImage = fs.existsSync(imagePath)
    const publicUrl = `/dishes/${dish.slug}.webp`

    const { data: existing } = await supabase
      .from('dishes')
      .select('id')
      .eq('restaurant_id', RESTAURANT_ID)
      .eq('slug', dish.slug)
      .maybeSingle()

    const payload = {
      restaurant_id: RESTAURANT_ID,
      category_id: categoryIds[dish.categorySlug],
      slug: dish.slug,
      price_cents: dish.priceCents,
      currency: 'USD',
      portion: dish.portion ?? null,
      unit: dish.unit ?? null,
      published: true,
      available: true,
      sold_out: false,
      seasonal: !!dish.seasonal,
      popular: !!dish.popular,
      is_new: !!dish.is_new,
      vegetarian: !!dish.vegetarian,
      spicy: !!dish.spicy,
      sort_order: dish.sortOrder,
      source_menu_number: dish.sourceMenuNumber,
      image_status: hasImage ? 'ready' : 'missing',
      needs_review: !!dish.needsReview,
      review_notes: dish.reviewNotes ?? null,
      archived_at: null,
    }

    let dishId = existing?.id as string | undefined

    if (dishId) {
      const { error } = await supabase.from('dishes').update(payload).eq('id', dishId)
      if (error) throw error
    } else {
      const { data, error } = await supabase.from('dishes').insert(payload).select('id').single()
      if (error) throw error
      dishId = data.id
    }

    for (const lang of ['en', 'uz', 'ru'] as Lang[]) {
      const t = dish.translations[lang]
      const { data: et } = await supabase
        .from('dish_translations')
        .select('id')
        .eq('dish_id', dishId!)
        .eq('language', lang)
        .maybeSingle()

      if (et) {
        await supabase
          .from('dish_translations')
          .update({ name: t.name, description: t.description })
          .eq('id', et.id)
      } else {
        await supabase.from('dish_translations').insert({
          restaurant_id: RESTAURANT_ID,
          dish_id: dishId!,
          language: lang,
          name: t.name,
          description: t.description,
        })
      }
    }

    if (hasImage) {
      // Local static assets use ASCII-safe slug keys only (never raw upload filenames).
      const storagePath = `local:${dish.slug}.webp`
      const { data: imgs } = await supabase
        .from('dish_images')
        .select('id')
        .eq('dish_id', dishId!)
        .eq('is_primary', true)

      if (imgs && imgs.length > 0) {
        await supabase
          .from('dish_images')
          .update({
            public_url: publicUrl,
            storage_path: storagePath,
            alt_text: dish.translations.en.name,
            width: 800,
            height: 800,
          })
          .eq('id', imgs[0].id)
      } else {
        await supabase.from('dish_images').insert({
          restaurant_id: RESTAURANT_ID,
          dish_id: dishId!,
          public_url: publicUrl,
          storage_path: storagePath,
          alt_text: dish.translations.en.name,
          sort_order: 0,
          is_primary: true,
          width: 800,
          height: 800,
        })
      }
    }

    dishCount++
    console.log('✓', dish.slug)
  }

  // Update logo on settings
  await supabase
    .from('restaurant_settings')
    .update({ logo_url: '/brand/logo.webp' })
    .eq('restaurant_id', RESTAURANT_ID)

  console.log(`\nImported ${menu.categories.length} categories and ${dishCount} dishes.`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
