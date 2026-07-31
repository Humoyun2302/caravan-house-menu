import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'

type Review = {
  id: string
  rating: number
  customer_name: string | null
  customer_phone: string | null
  customer_email: string | null
  comment: string | null
  status: string
  created_at: string
}

export default function ReviewsPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const rid = profile?.restaurant_id
  const [rows, setRows] = useState<Review[]>([])
  const [note, setNote] = useState('')
  const [active, setActive] = useState<string | null>(null)

  const load = async () => {
    if (!rid) return
    const { data } = await supabase.from('reviews').select('*').eq('restaurant_id', rid).order('created_at', { ascending: false })
    setRows((data || []) as Review[])
  }

  useEffect(() => {
    void load()
  }, [rid])

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.reviews}</h1>
      <p className="text-sm text-[var(--color-brown)]/60">Private admin-only reviews. Customer contact is never shown publicly.</p>
      {rows.length === 0 && <p className="rounded-2xl bg-white p-6 text-sm shadow-sm">No reviews yet.</p>}
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{r.customer_name || 'Anonymous'} · {r.rating}/5</p>
              <select
                className="rounded-lg border px-2 py-1 text-sm"
                value={r.status}
                onChange={async (e) => {
                  await supabase.from('reviews').update({ status: e.target.value }).eq('id', r.id).eq('restaurant_id', rid!)
                  await load()
                }}
              >
                {['pending', 'approved', 'rejected', 'archived'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <p className="mt-2 text-sm">{r.comment}</p>
            <p className="mt-2 text-xs text-[var(--color-brown)]/50">
              {r.customer_phone || '—'} · {r.customer_email || '—'}
            </p>
            <button type="button" className="mt-2 text-sm underline" onClick={() => setActive(r.id)}>
              Add private note
            </button>
            {active === r.id && (
              <div className="mt-2 flex gap-2">
                <input className="h-10 flex-1 rounded-xl border px-3 text-sm" value={note} onChange={(e) => setNote(e.target.value)} />
                <button
                  type="button"
                  className="rounded-xl bg-[var(--color-green)] px-3 text-sm text-white"
                  onClick={async () => {
                    if (!note.trim() || !rid) return
                    await supabase.from('review_notes').insert({
                      restaurant_id: rid,
                      review_id: r.id,
                      author_id: profile!.id,
                      note: note.trim(),
                    })
                    setNote('')
                    setActive(null)
                  }}
                >
                  Save note
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
