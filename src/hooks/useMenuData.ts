import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { RESTAURANT_ID } from '@/lib/constants'
import { pickPrimaryDishImage } from '@/lib/menuImage'
import { MENU_DATA_CHANGED_EVENT } from '@/lib/replacePrimaryDishImage'
import type { Language } from '@/types/database'

export type MenuDish = {
  id: string
  slug: string
  category_id: string | null
  price_cents: number
  currency: string
  portion: string | null
  unit: string | null
  sold_out: boolean
  seasonal: boolean
  popular: boolean
  is_new: boolean
  vegetarian: boolean
  spicy: boolean
  sort_order: number
  name: string
  description: string
  image_url: string | null
  image_alt: string | null
}

export type MenuCategory = {
  id: string
  slug: string
  sort_order: number
  name: string
  description: string | null
  dishes: MenuDish[]
}

export type MenuSettings = {
  logo_url: string | null
  subtitle: string
  tagline: string
  phone_primary: string | null
  phone_secondary: string | null
  instagram: string | null
  address_line: string | null
  city: string | null
  state: string | null
  postal_code: string | null
  maps_url: string | null
  currency: string
}

function pickTranslation<T extends { language: string }>(
  rows: T[] | null | undefined,
  lang: Language,
): T | undefined {
  if (!rows?.length) return undefined
  return rows.find((r) => r.language === lang) ?? rows.find((r) => r.language === 'en') ?? rows[0]
}

export function useMenuData(lang: Language) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [restaurantName, setRestaurantName] = useState('Caravan House')
  const [settings, setSettings] = useState<MenuSettings | null>(null)
  const [categories, setCategories] = useState<MenuCategory[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [restRes, settingsRes, catRes, dishRes] = await Promise.all([
        supabase.from('restaurants').select('id, name').eq('id', RESTAURANT_ID).eq('is_active', true).single(),
        supabase.from('restaurant_settings').select('*').eq('restaurant_id', RESTAURANT_ID).single(),
        supabase
          .from('categories')
          .select('id, slug, sort_order, category_translations(language, name, description)')
          .eq('restaurant_id', RESTAURANT_ID)
          .eq('is_active', true)
          .is('archived_at', null)
          .order('sort_order'),
        supabase
          .from('dishes')
          .select(
            'id, slug, category_id, price_cents, currency, portion, unit, sold_out, seasonal, popular, is_new, vegetarian, spicy, sort_order, dish_translations(language, name, description), dish_images(public_url, alt_text, is_primary, sort_order)',
          )
          .eq('restaurant_id', RESTAURANT_ID)
          .eq('published', true)
          .is('archived_at', null)
          .eq('dish_images.is_primary', true)
          .order('sort_order'),
      ])

      if (restRes.error) throw restRes.error
      if (settingsRes.error) throw settingsRes.error
      if (catRes.error) throw catRes.error
      if (dishRes.error) throw dishRes.error

      setRestaurantName(restRes.data.name)
      const s = settingsRes.data
      setSettings({
        logo_url: s.logo_url,
        subtitle:
          (lang === 'uz' ? s.subtitle_uz : lang === 'ru' ? s.subtitle_ru : s.subtitle_en) ||
          s.subtitle_en ||
          'Halal Food Restaurant',
        tagline:
          (lang === 'uz' ? s.tagline_uz : lang === 'ru' ? s.tagline_ru : s.tagline_en) ||
          s.tagline_en ||
          'Authentic Uzbek & Central Asian Cuisine',
        phone_primary: s.phone_primary,
        phone_secondary: s.phone_secondary,
        instagram: s.instagram,
        address_line: s.address_line,
        city: s.city,
        state: s.state,
        postal_code: s.postal_code,
        maps_url: s.maps_url,
        currency: s.currency || 'USD',
      })

      const dishes: MenuDish[] = (dishRes.data || []).map((d) => {
        const tr = pickTranslation(
          d.dish_translations as { language: string; name: string; description: string }[],
          lang,
        )
        const imgs =
          (d.dish_images as {
            public_url: string
            alt_text: string | null
            is_primary: boolean
            sort_order: number
          }[]) || []
        const primary = pickPrimaryDishImage(imgs)
        return {
          id: d.id,
          slug: d.slug,
          category_id: d.category_id,
          price_cents: d.price_cents,
          currency: d.currency,
          portion: d.portion,
          unit: d.unit,
          sold_out: d.sold_out,
          seasonal: d.seasonal,
          popular: d.popular,
          is_new: d.is_new,
          vegetarian: d.vegetarian,
          spicy: d.spicy,
          sort_order: d.sort_order,
          name: tr?.name || d.slug,
          description: tr?.description || '',
          image_url: primary?.public_url || null,
          image_alt: primary?.alt_text || tr?.name || d.slug,
        }
      })

      const cats: MenuCategory[] = (catRes.data || []).map((c) => {
        const tr = pickTranslation(
          c.category_translations as { language: string; name: string; description: string | null }[],
          lang,
        )
        return {
          id: c.id,
          slug: c.slug,
          sort_order: c.sort_order,
          name: tr?.name || c.slug,
          description: tr?.description || null,
          dishes: dishes.filter((d) => d.category_id === c.id).sort((a, b) => a.sort_order - b.sort_order),
        }
      }).filter((c) => c.dishes.length > 0)

      setCategories(cats)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load menu')
    } finally {
      setLoading(false)
    }
  }, [lang])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const onMenuChanged = () => {
      void load()
    }
    window.addEventListener(MENU_DATA_CHANGED_EVENT, onMenuChanged)
    return () => window.removeEventListener(MENU_DATA_CHANGED_EVENT, onMenuChanged)
  }, [load])

  const allDishes = useMemo(() => categories.flatMap((c) => c.dishes), [categories])

  return { loading, error, reload: load, restaurantName, settings, categories, allDishes }
}
