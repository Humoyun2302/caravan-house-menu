import { useEffect, useState } from 'react'
import { BarChart3, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  PageHeader,
  StatCard,
  useToast,
} from '@/components/ui'

const eventLabels: Record<string, string> = {
  page_view: 'Page views',
  dish_view: 'Dish views',
  category_view: 'Category views',
  search: 'Searches',
  language_change: 'Language changes',
  phone_click: 'Phone clicks',
  contact_click: 'Contact clicks',
}

export default function AnalyticsPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const toast = useToast()
  const rid = profile?.restaurant_id
  const [days, setDays] = useState(7)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    if (!rid) return
    void (async () => {
      setLoading(true)
      const since = new Date()
      since.setDate(since.getDate() - days)
      const { data } = await supabase
        .from('analytics_events')
        .select('event_type')
        .eq('restaurant_id', rid)
        .gte('created_at', since.toISOString())
      const map: Record<string, number> = {}
      ;(data || []).forEach((e) => {
        map[e.event_type] = (map[e.event_type] || 0) + 1
      })
      setCounts(map)
      setLoading(false)
    })()
  }, [rid, days])

  const clear = async () => {
    if (!rid) return
    setClearing(true)
    const { data, error } = await supabase.rpc('clear_restaurant_analytics')
    setClearing(false)
    setConfirmClear(false)
    if (error) toast.error(error.message)
    else {
      toast.success(`Deleted ${data} events`)
      setCounts({})
    }
  }

  const entries = Object.entries(counts)
  const max = Math.max(1, ...entries.map(([, v]) => v))

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.analytics}
        subtitle="Real event counts from your public menu. No fabricated data."
        actions={
          <Button
            variant="danger"
            size="sm"
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => setConfirmClear(true)}
          >
            Clear analytics
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {[7, 30].map((d) => (
          <FilterChip key={d} active={days === d} onClick={() => setDays(d)}>
            Last {d} days
          </FilterChip>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white shadow-sm" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          title="No events in this range"
          description="Visit the public menu to generate analytics events."
          icon={<BarChart3 className="h-5 w-5" />}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {entries.map(([k, v]) => (
              <StatCard key={k} label={eventLabels[k] || k.replace(/_/g, ' ')} value={v} />
            ))}
          </div>

          <section className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-heading text-xl text-green-dark">Event breakdown</h2>
            <p className="mt-0.5 text-sm text-brown-muted">Relative volume for the selected period</p>
            <ul className="mt-4 space-y-3">
              {entries
                .sort((a, b) => b[1] - a[1])
                .map(([k, v]) => (
                  <li key={k}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-brown">{eventLabels[k] || k.replace(/_/g, ' ')}</span>
                      <span className="tabular-nums text-brown-muted">{v}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full bg-green transition-all"
                        style={{ width: `${Math.max(4, (v / max) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear analytics?"
        description="Delete analytics events for this restaurant only. This cannot be undone."
        confirmLabel="Clear"
        danger
        loading={clearing}
        onConfirm={() => void clear()}
      />
    </div>
  )
}
