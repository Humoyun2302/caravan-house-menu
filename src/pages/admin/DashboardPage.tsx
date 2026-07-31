import { useEffect, useState } from 'react'
import {
  Eye,
  EyeOff,
  FolderOpen,
  ImageOff,
  Languages,
  MessageSquare,
  ShoppingBag,
  UtensilsCrossed,
  Ban,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import { EmptyState, LoadingSkeleton, PageHeader, StatCard, Button } from '@/components/ui'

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
            supabase
              .from('reviews')
              .select('id', { count: 'exact', head: true })
              .eq('restaurant_id', rid)
              .eq('status', 'pending'),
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
        { label: 'Total dishes', value: stats.total, icon: <UtensilsCrossed className="h-4 w-4" />, to: '/admin/menu' },
        { label: 'Published', value: stats.published, icon: <Eye className="h-4 w-4" />, to: '/admin/menu' },
        { label: 'Hidden', value: stats.hidden, icon: <EyeOff className="h-4 w-4" />, to: '/admin/menu' },
        { label: 'Sold out', value: stats.soldOut, icon: <Ban className="h-4 w-4" />, to: '/admin/menu' },
        { label: 'Categories', value: stats.categories, icon: <FolderOpen className="h-4 w-4" />, to: '/admin/categories' },
        { label: 'No image', value: stats.noImage, icon: <ImageOff className="h-4 w-4" />, to: '/admin/media' },
        { label: 'Missing UZ', value: stats.missingUz, icon: <Languages className="h-4 w-4" />, to: '/admin/menu' },
        { label: 'Missing RU', value: stats.missingRu, icon: <Languages className="h-4 w-4" />, to: '/admin/menu' },
        {
          label: 'Pending reviews',
          value: stats.pendingReviews,
          icon: <MessageSquare className="h-4 w-4" />,
          to: '/admin/reviews',
        },
        { label: 'Menu views', value: stats.pageViews, icon: <ShoppingBag className="h-4 w-4" />, to: '/admin/analytics' },
      ]
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.admin.dashboard}
        subtitle="Overview of your menu health, content gaps, and recent activity."
        actions={
          <Link to="/admin/menu">
            <Button>Manage menu</Button>
          </Link>
        }
      />

      {loading && <LoadingSkeleton rows={3} />}
      {error && (
        <div className="rounded-2xl border border-burgundy/20 bg-burgundy-muted px-4 py-3 text-sm text-burgundy" role="alert">
          {error}
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {cards.map((c) => (
            <Link key={c.label} to={c.to} className="block transition hover:-translate-y-0.5">
              <StatCard label={c.label} value={c.value} icon={c.icon} />
            </Link>
          ))}
        </div>
      )}

      {stats && !loading && (
        <section className="rounded-2xl border border-border bg-white shadow-sm">
          <div className="border-b border-border px-4 py-3.5 sm:px-5">
            <h2 className="font-heading text-xl text-green-dark">Popular dishes</h2>
            <p className="text-sm text-brown-muted">Marked as popular in your menu</p>
          </div>
          <div className="p-4 sm:p-5">
            {popular.length === 0 ? (
              <EmptyState
                title="No popular dishes yet"
                description="Mark dishes as popular from the menu editor."
                className="border-0 shadow-none"
              />
            ) : (
              <ul className="divide-y divide-border">
                {popular.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cream text-xs font-semibold text-brown-muted">
                      {i + 1}
                    </span>
                    <span className="text-sm font-medium text-brown">{p.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
