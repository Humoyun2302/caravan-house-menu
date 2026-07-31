import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'

type Stats = {
  total: number
  published: number
  hidden: number
  soldOut: number
  categories: number
  noImage: number
  missingUz: number
  missingRu: number
  pendingReviews: number
  pageViews: number
}

export default function DashboardPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [popular, setPopular] = useState<{ name: string; id: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const rid = profile?.restaurant_id
    if (!rid) return

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [dishesRes, catsRes, reviewsRes, viewsRes, popularRes, translationsRes, imagesRes] =
          await Promise.all([
            supabase.from('dishes').select('id, published, sold_out, popular, archived_at').eq('restaurant_id', rid),
            supabase.from('categories').select('id').eq('restaurant_id', rid).is('archived_at', null),
            supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('restaurant_id', rid).eq('status', 'pending'),
            supabase
              .from('analytics_events')
              .select('id', { count: 'exact', head: true })
              .eq('restaurant_id', rid)
              .eq('event_type', 'page_view'),
            supabase
              .from('dishes')
              .select('id, dish_translations(language, name)')
              .eq('restaurant_id', rid)
              .eq('popular', true)
              .is('archived_at', null)
              .limit(8),
            supabase.from('dish_translations').select('dish_id, language').eq('restaurant_id', rid),
            supabase.from('dish_images').select('dish_id').eq('restaurant_id', rid),
          ])

        const dishes = (dishesRes.data || []).filter((d) => !d.archived_at)
        const dishIds = new Set(dishes.map((d) => d.id))
        const withImage = new Set((imagesRes.data || []).map((i) => i.dish_id))
        const tr = translationsRes.data || []
        const uz = new Set(tr.filter((x) => x.language === 'uz').map((x) => x.dish_id))
        const ru = new Set(tr.filter((x) => x.language === 'ru').map((x) => x.dish_id))

        setStats({
          total: dishes.length,
          published: dishes.filter((d) => d.published).length,
          hidden: dishes.filter((d) => !d.published).length,
          soldOut: dishes.filter((d) => d.sold_out).length,
          categories: catsRes.data?.length || 0,
          noImage: [...dishIds].filter((id) => !withImage.has(id)).length,
          missingUz: [...dishIds].filter((id) => !uz.has(id)).length,
          missingRu: [...dishIds].filter((id) => !ru.has(id)).length,
          pendingReviews: reviewsRes.count || 0,
          pageViews: viewsRes.count || 0,
        })

        setPopular(
          (popularRes.data || []).map((d) => {
            const names = d.dish_translations as { language: string; name: string }[]
            const en = names?.find((n) => n.language === 'en') || names?.[0]
            return { id: d.id, name: en?.name || d.id }
          }),
        )
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load dashboard')
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [profile?.restaurant_id])

  const cards = stats
    ? [
        { label: 'Total dishes', value: stats.total },
        { label: 'Published', value: stats.published },
        { label: 'Hidden', value: stats.hidden },
        { label: 'Sold out', value: stats.soldOut },
        { label: 'Categories', value: stats.categories },
        { label: 'No image', value: stats.noImage },
        { label: 'Missing UZ', value: stats.missingUz },
        { label: 'Missing RU', value: stats.missingRu },
        { label: 'Pending reviews', value: stats.pendingReviews },
        { label: 'Menu views', value: stats.pageViews },
      ]
    : []

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.dashboard}</h1>
      {loading && <p>{t.common.loading}</p>}
      {error && <p className="text-[var(--color-burgundy)]">{error}</p>}
      {stats && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {cards.map((c) => (
            <div key={c.label} className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-wide text-[var(--color-brown)]/55">{c.label}</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--color-green-dark)]">{c.value}</p>
            </div>
          ))}
        </div>
      )}
      {popular.length > 0 && (
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-[family-name:var(--font-heading)] text-xl">Popular dishes</h2>
          <ul className="mt-3 space-y-2">
            {popular.map((p) => (
              <li key={p.id} className="text-sm text-[var(--color-brown)]/80">
                {p.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
