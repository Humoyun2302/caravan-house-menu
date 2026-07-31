import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'

export default function ImportPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const rid = profile?.restaurant_id
  const [needsReview, setNeedsReview] = useState<{ id: string; slug: string; review_notes: string | null; name: string }[]>([])
  const [report, setReport] = useState<string>('')

  useEffect(() => {
    if (!rid) return
    void (async () => {
      const { data } = await supabase
        .from('dishes')
        .select('id, slug, review_notes, dish_translations(language, name)')
        .eq('restaurant_id', rid)
        .eq('needs_review', true)
      setNeedsReview(
        (data || []).map((d) => {
          const tr = d.dish_translations as { language: string; name: string }[]
          return {
            id: d.id,
            slug: d.slug,
            review_notes: d.review_notes,
            name: tr?.find((x) => x.language === 'en')?.name || d.slug,
          }
        }),
      )
    })()
    void fetch('/docs/menu-import-report.md')
      .then((r) => (r.ok ? r.text() : ''))
      .then(setReport)
      .catch(() => setReport(''))
  }, [rid])

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.import}</h1>
      <div className="rounded-2xl bg-white p-5 shadow-sm text-sm leading-relaxed">
        <p>Menu import is idempotent. Re-run locally:</p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-[var(--color-cream)] p-3 text-xs">npm run process:images{'\n'}npm run import:menu</pre>
        <p className="mt-3">Source of truth: <code>data/caravan-house-menu.json</code> and <code>docs/menu-import-report.md</code>.</p>
      </div>
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-[family-name:var(--font-heading)] text-xl">Needs manual review ({needsReview.length})</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {needsReview.map((d) => (
            <li key={d.id}>
              <strong>{d.name}</strong> — {d.review_notes || 'Needs manual review'}
            </li>
          ))}
          {needsReview.length === 0 && <li>None</li>}
        </ul>
      </div>
      {report && (
        <pre className="max-h-96 overflow-auto rounded-2xl bg-white p-4 text-xs shadow-sm whitespace-pre-wrap">{report}</pre>
      )}
    </div>
  )
}
