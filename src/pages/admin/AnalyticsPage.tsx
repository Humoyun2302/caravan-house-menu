import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'

export default function AnalyticsPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const rid = profile?.restaurant_id
  const [days, setDays] = useState(7)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!rid) return
    void (async () => {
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
    })()
  }, [rid, days])

  const clear = async () => {
    if (!rid || !confirm('Delete analytics events for this restaurant only?')) return
    const { data, error } = await supabase.rpc('clear_restaurant_analytics')
    setMsg(error ? error.message : `Deleted ${data} events`)
    setCounts({})
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.analytics}</h1>
        <div className="flex gap-2">
          {[7, 30].map((d) => (
            <button key={d} type="button" onClick={() => setDays(d)} className={`rounded-full px-3 py-1.5 text-sm ${days === d ? 'bg-[var(--color-green)] text-white' : 'bg-white'}`}>
              {d}d
            </button>
          ))}
          <button type="button" onClick={() => void clear()} className="rounded-full bg-[var(--color-burgundy)] px-3 py-1.5 text-sm text-white">
            Clear analytics
          </button>
        </div>
      </div>
      {msg && <p className="text-sm">{msg}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {Object.keys(counts).length === 0 && <p className="col-span-full text-sm text-[var(--color-brown)]/60">No events in this range.</p>}
        {Object.entries(counts).map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-[var(--color-brown)]/50">{k}</p>
            <p className="mt-2 text-3xl font-semibold">{v}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
