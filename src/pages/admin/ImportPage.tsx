import { useEffect, useState } from 'react'
import { FileText, Terminal } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import { EmptyState, LoadingSkeleton, PageHeader, SectionCard, StatusBadge } from '@/components/ui'

export default function ImportPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const rid = profile?.restaurant_id
  const [needsReview, setNeedsReview] = useState<{ id: string; slug: string; review_notes: string | null; name: string }[]>([])
  const [report, setReport] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!rid) return
    void (async () => {
      setLoading(true)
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
      setLoading(false)
    })()
    void fetch('/docs/menu-import-report.md')
      .then((r) => (r.ok ? r.text() : ''))
      .then(setReport)
      .catch(() => setReport(''))
  }, [rid])

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.import}
        subtitle="Idempotent menu import tools and dishes flagged for manual review."
      />

      <SectionCard title="Local import commands" description="Run these from the project root with valid Supabase credentials.">
        <div className="flex items-start gap-3 rounded-xl bg-cream px-4 py-3">
          <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-green" />
          <pre className="overflow-x-auto text-xs leading-relaxed text-brown sm:text-sm">
            npm run process:images{'\n'}npm run import:menu
          </pre>
        </div>
        <p className="mt-3 text-sm text-brown-muted">
          Source of truth: <code className="rounded bg-cream px-1.5 py-0.5 text-xs">data/caravan-house-menu.json</code> and{' '}
          <code className="rounded bg-cream px-1.5 py-0.5 text-xs">docs/menu-import-report.md</code>.
        </p>
      </SectionCard>

      <SectionCard
        title="Needs manual review"
        description={`${needsReview.length} dish${needsReview.length === 1 ? '' : 'es'} flagged`}
      >
        {loading ? (
          <LoadingSkeleton rows={2} />
        ) : needsReview.length === 0 ? (
          <EmptyState title="All clear" description="No dishes currently need review." className="border-0 shadow-none py-8" />
        ) : (
          <ul className="divide-y divide-border">
            {needsReview.map((d) => (
              <li key={d.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-brown">{d.name}</p>
                  <p className="text-xs text-brown-muted">{d.review_notes || 'Needs manual review'}</p>
                </div>
                <StatusBadge tone="warning">Review</StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {report && (
        <SectionCard title="Import report" action={<FileText className="h-4 w-4 text-brown-muted" />}>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-cream p-4 text-xs leading-relaxed text-brown">
            {report}
          </pre>
        </SectionCard>
      )}
    </div>
  )
}
