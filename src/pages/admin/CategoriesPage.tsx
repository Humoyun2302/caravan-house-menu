import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import {
  Button,
  DropdownMenu,
  EmptyState,
  FormField,
  Input,
  LoadingSkeleton,
  PageHeader,
  SectionCard,
  StatusBadge,
  Tabs,
  useToast,
} from '@/components/ui'

type Cat = {
  id: string
  slug: string
  sort_order: number
  is_active: boolean
  archived_at: string | null
  category_translations: { language: string; name: string; description: string | null }[]
  dish_count?: number
}

export default function CategoriesPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const toast = useToast()
  const rid = profile?.restaurant_id
  const [rows, setRows] = useState<Cat[]>([])
  const [form, setForm] = useState({ name_en: '', name_uz: '', name_ru: '', slug: '' })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [langTab, setLangTab] = useState<'en' | 'uz' | 'ru'>('en')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!rid) return
    setLoading(true)
    const { data } = await supabase
      .from('categories')
      .select('id, slug, sort_order, is_active, archived_at, category_translations(language, name, description)')
      .eq('restaurant_id', rid)
      .order('sort_order')
    const cats = (data || []) as Cat[]
    const { data: dishes } = await supabase
      .from('dishes')
      .select('category_id')
      .eq('restaurant_id', rid)
      .is('archived_at', null)
    const counts = new Map<string, number>()
    ;(dishes || []).forEach((d) => {
      if (d.category_id) counts.set(d.category_id, (counts.get(d.category_id) || 0) + 1)
    })
    setRows(cats.map((c) => ({ ...c, dish_count: counts.get(c.id) || 0 })))
    setLoading(false)
  }, [rid])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    if (!rid || !form.name_en) {
      toast.error('English name is required')
      setLangTab('en')
      return
    }
    setSaving(true)
    const slug =
      form.slug ||
      form.name_en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    let id = editingId
    if (!id) {
      const { data, error } = await supabase
        .from('categories')
        .insert({ restaurant_id: rid, slug, sort_order: rows.length + 1, is_active: true })
        .select('id')
        .single()
      if (error) {
        toast.error(error.message)
        setSaving(false)
        return
      }
      id = data.id
    } else {
      await supabase.from('categories').update({ slug }).eq('id', id).eq('restaurant_id', rid)
    }
    for (const lang of ['en', 'uz', 'ru'] as const) {
      const name = form[`name_${lang}` as const]
      if (!name) continue
      const { data: existing } = await supabase
        .from('category_translations')
        .select('id')
        .eq('category_id', id)
        .eq('language', lang)
        .maybeSingle()
      if (existing) await supabase.from('category_translations').update({ name }).eq('id', existing.id)
      else await supabase.from('category_translations').insert({ restaurant_id: rid, category_id: id, language: lang, name })
    }
    setForm({ name_en: '', name_uz: '', name_ru: '', slug: '' })
    setEditingId(null)
    setLangTab('en')
    toast.success(editingId ? 'Category updated' : 'Category created')
    setSaving(false)
    await load()
  }

  const move = async (cat: Cat, dir: -1 | 1) => {
    const idx = rows.findIndex((r) => r.id === cat.id)
    const swap = rows[idx + dir]
    if (!swap || !rid) return
    await supabase.from('categories').update({ sort_order: swap.sort_order }).eq('id', cat.id)
    await supabase.from('categories').update({ sort_order: cat.sort_order }).eq('id', swap.id)
    await load()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.categories}
        subtitle="Organize menu sections and control their visibility."
      />

      <SectionCard title={editingId ? 'Edit category' : 'Create category'}>
        <Tabs
          value={langTab}
          onChange={(id) => setLangTab(id as 'en' | 'uz' | 'ru')}
          tabs={[
            { id: 'en', label: 'EN', badge: !form.name_en.trim() ? '!' : null },
            { id: 'uz', label: 'UZ', badge: !form.name_uz.trim() ? '!' : null },
            { id: 'ru', label: 'RU', badge: !form.name_ru.trim() ? '!' : null },
          ]}
          className="mb-4"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {langTab === 'en' && (
            <FormField label="Name (EN)" required className="sm:col-span-2">
              <Input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
            </FormField>
          )}
          {langTab === 'uz' && (
            <FormField label="Name (UZ)" className="sm:col-span-2">
              <Input value={form.name_uz} onChange={(e) => setForm({ ...form, name_uz: e.target.value })} />
            </FormField>
          )}
          {langTab === 'ru' && (
            <FormField label="Name (RU)" className="sm:col-span-2">
              <Input value={form.name_ru} onChange={(e) => setForm({ ...form, name_ru: e.target.value })} />
            </FormField>
          )}
          <FormField label="Slug" helper="Leave blank to auto-generate from English name." className="sm:col-span-2">
            <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="e.g. soups" />
          </FormField>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button loading={saving} leftIcon={<Plus className="h-4 w-4" />} onClick={() => void save()}>
            {editingId ? t.common.save : t.common.create}
          </Button>
          {editingId && (
            <Button
              variant="secondary"
              onClick={() => {
                setEditingId(null)
                setForm({ name_en: '', name_uz: '', name_ru: '', slug: '' })
              }}
            >
              {t.common.cancel}
            </Button>
          )}
        </div>
      </SectionCard>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : rows.length === 0 ? (
        <EmptyState title="No categories yet" description="Create your first menu section above." />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {rows.map((c) => {
              const name = c.category_translations?.find((x) => x.language === 'en')?.name || c.slug
              return (
                <li key={c.id} className="rounded-2xl border border-border bg-white p-3.5 shadow-sm">
                  <div className="flex items-start gap-2">
                    <GripVertical className="mt-1 h-4 w-4 shrink-0 text-brown/30" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-brown">{name}</p>
                      <p className="mt-0.5 text-xs text-brown-muted">
                        {c.dish_count} dishes · {c.slug}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <StatusBadge tone={c.is_active ? 'success' : 'neutral'} dot>
                          {c.is_active ? 'Active' : 'Disabled'}
                        </StatusBadge>
                        {c.archived_at && <StatusBadge tone="warning">Archived</StatusBadge>}
                      </div>
                    </div>
                    <DropdownMenu
                      items={[
                        {
                          label: 'Edit',
                          icon: <Pencil className="h-3.5 w-3.5" />,
                          onClick: () => {
                            setEditingId(c.id)
                            setForm({
                              name_en: c.category_translations?.find((x) => x.language === 'en')?.name || '',
                              name_uz: c.category_translations?.find((x) => x.language === 'uz')?.name || '',
                              name_ru: c.category_translations?.find((x) => x.language === 'ru')?.name || '',
                              slug: c.slug,
                            })
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          },
                        },
                        { label: 'Move up', icon: <ArrowUp className="h-3.5 w-3.5" />, onClick: () => void move(c, -1) },
                        { label: 'Move down', icon: <ArrowDown className="h-3.5 w-3.5" />, onClick: () => void move(c, 1) },
                        {
                          label: c.is_active ? 'Disable' : 'Enable',
                          onClick: async () => {
                            await supabase.from('categories').update({ is_active: !c.is_active }).eq('id', c.id)
                            await load()
                          },
                        },
                        {
                          label: c.archived_at ? 'Restore' : 'Archive',
                          onClick: async () => {
                            await supabase
                              .from('categories')
                              .update({ archived_at: c.archived_at ? null : new Date().toISOString() })
                              .eq('id', c.id)
                            await load()
                          },
                        },
                      ]}
                    />
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="hidden overflow-hidden rounded-2xl border border-border bg-white shadow-sm md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-border bg-cream/70 text-xs font-semibold uppercase tracking-wide text-brown-muted">
                <tr>
                  <th className="p-3 w-10" />
                  <th className="p-3">Category</th>
                  <th className="p-3">Dishes</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const name = c.category_translations?.find((x) => x.language === 'en')?.name || c.slug
                  return (
                    <tr key={c.id} className="border-b border-border/70 last:border-0 hover:bg-cream/40">
                      <td className="p-3 text-brown/30">
                        <GripVertical className="h-4 w-4" />
                      </td>
                      <td className="p-3">
                        <p className="font-medium">{name}</p>
                        <p className="text-xs text-brown-muted">{c.slug}</p>
                      </td>
                      <td className="p-3 text-brown-muted">{c.dish_count}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          <StatusBadge tone={c.is_active ? 'success' : 'neutral'}>
                            {c.is_active ? 'Active' : 'Disabled'}
                          </StatusBadge>
                          {c.archived_at && <StatusBadge tone="warning">Archived</StatusBadge>}
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="ghost" onClick={() => void move(c, -1)} aria-label="Move up">
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => void move(c, 1)} aria-label="Move down">
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingId(c.id)
                              setForm({
                                name_en: c.category_translations?.find((x) => x.language === 'en')?.name || '',
                                name_uz: c.category_translations?.find((x) => x.language === 'uz')?.name || '',
                                name_ru: c.category_translations?.find((x) => x.language === 'ru')?.name || '',
                                slug: c.slug,
                              })
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              await supabase.from('categories').update({ is_active: !c.is_active }).eq('id', c.id)
                              await load()
                            }}
                          >
                            {c.is_active ? 'Disable' : 'Enable'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              await supabase
                                .from('categories')
                                .update({ archived_at: c.archived_at ? null : new Date().toISOString() })
                                .eq('id', c.id)
                              await load()
                            }}
                          >
                            {c.archived_at ? 'Restore' : 'Archive'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
