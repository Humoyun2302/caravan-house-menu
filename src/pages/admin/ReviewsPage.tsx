import { useEffect, useState } from 'react'
import { MessageSquare, Star } from 'lucide-react'
import { format } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import {
  Button,
  EmptyState,
  Input,
  LoadingSkeleton,
  PageHeader,
  Select,
  StatusBadge,
  useToast,
} from '@/components/ui'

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

const statusTone = (s: string) => {
  if (s === 'approved') return 'success' as const
  if (s === 'rejected') return 'danger' as const
  if (s === 'archived') return 'neutral' as const
  return 'warning' as const
}

const statusLabel = (s: string) => {
  const map: Record<string, string> = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    archived: 'Archived',
  }
  return map[s] || s
}

export default function ReviewsPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const toast = useToast()
  const rid = profile?.restaurant_id
  const [rows, setRows] = useState<Review[]>([])
  const [note, setNote] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!rid) return
    setLoading(true)
    const { data } = await supabase.from('reviews').select('*').eq('restaurant_id', rid).order('created_at', { ascending: false })
    setRows((data || []) as Review[])
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [rid])

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.reviews}
        subtitle="Private admin-only reviews. Customer contact is never shown publicly."
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="Customer reviews will appear here when submitted."
          icon={<MessageSquare className="h-5 w-5" />}
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-brown">{r.customer_name || 'Anonymous'}</p>
                    <StatusBadge tone={statusTone(r.status)}>{statusLabel(r.status)}</StatusBadge>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-brown-muted">
                    <span className="inline-flex items-center gap-1 font-medium text-gold">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {r.rating}/5
                    </span>
                    <span>·</span>
                    <span>{format(new Date(r.created_at), 'MMM d, yyyy')}</span>
                  </div>
                </div>
                <Select
                  className="h-10 w-full sm:w-40"
                  value={r.status}
                  onChange={async (e) => {
                    await supabase.from('reviews').update({ status: e.target.value }).eq('id', r.id).eq('restaurant_id', rid!)
                    toast.success('Status updated')
                    await load()
                  }}
                  aria-label="Review status"
                >
                  {['pending', 'approved', 'rejected', 'archived'].map((s) => (
                    <option key={s} value={s}>
                      {statusLabel(s)}
                    </option>
                  ))}
                </Select>
              </div>

              {r.comment && <p className="mt-3 text-sm leading-relaxed text-brown/85">{r.comment}</p>}

              <div className="mt-3 rounded-xl bg-cream/70 px-3 py-2 text-xs text-brown-muted">
                <p>
                  Phone: <span className="font-medium text-brown">{r.customer_phone || '—'}</span>
                </p>
                <p className="mt-0.5">
                  Email: <span className="font-medium text-brown">{r.customer_email || '—'}</span>
                </p>
              </div>

              <div className="mt-3">
                {active !== r.id ? (
                  <Button size="sm" variant="secondary" onClick={() => setActive(r.id)}>
                    Add private note
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      className="flex-1"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Private note…"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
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
                          toast.success('Note saved')
                        }}
                      >
                        Save note
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setActive(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
