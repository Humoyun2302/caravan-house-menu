import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'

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
  const rid = profile?.restaurant_id
  const [rows, setRows] = useState<Cat[]>([])
  const [form, setForm] = useState({ name_en: '', name_uz: '', name_ru: '', slug: '' })
  const [editingId, setEditingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!rid) return
    const { data } = await supabase
      .from('categories')
      .select('id, slug, sort_order, is_active, archived_at, category_translations(language, name, description)')
      .eq('restaurant_id', rid)
      .order('sort_order')
    const cats = (data || []) as Cat[]
    const { data: dishes } = await supabase.from('dishes').select('category_id').eq('restaurant_id', rid).is('archived_at', null)
    const counts = new Map<string, number>()
    ;(dishes || []).forEach((d) => {
      if (d.category_id) counts.set(d.category_id, (counts.get(d.category_id) || 0) + 1)
    })
    setRows(cats.map((c) => ({ ...c, dish_count: counts.get(c.id) || 0 })))
  }, [rid])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    if (!rid || !form.name_en) return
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
      if (error) return alert(error.message)
      id = data.id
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
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.categories}</h1>
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="h-11 rounded-xl border px-3" placeholder="Name EN" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
          <input className="h-11 rounded-xl border px-3" placeholder="Name UZ" value={form.name_uz} onChange={(e) => setForm({ ...form, name_uz: e.target.value })} />
          <input className="h-11 rounded-xl border px-3" placeholder="Name RU" value={form.name_ru} onChange={(e) => setForm({ ...form, name_ru: e.target.value })} />
          <input className="h-11 rounded-xl border px-3" placeholder="slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
        </div>
        <button type="button" onClick={() => void save()} className="mt-3 rounded-xl bg-[var(--color-green)] px-4 py-2 text-white">
          {editingId ? t.common.save : t.common.create}
        </button>
      </div>
      <ul className="space-y-2">
        {rows.map((c) => {
          const name = c.category_translations?.find((x) => x.language === 'en')?.name || c.slug
          return (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-4 shadow-sm">
              <div>
                <p className="font-medium">{name}</p>
                <p className="text-xs text-[var(--color-brown)]/50">{c.slug} · {c.dish_count} dishes · {c.is_active ? 'active' : 'disabled'}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <button type="button" className="underline" onClick={() => void move(c, -1)}>↑</button>
                <button type="button" className="underline" onClick={() => void move(c, 1)}>↓</button>
                <button
                  type="button"
                  className="underline"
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
                </button>
                <button
                  type="button"
                  className="underline"
                  onClick={async () => {
                    await supabase.from('categories').update({ is_active: !c.is_active }).eq('id', c.id)
                    await load()
                  }}
                >
                  {c.is_active ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  className="underline"
                  onClick={async () => {
                    await supabase
                      .from('categories')
                      .update({ archived_at: c.archived_at ? null : new Date().toISOString() })
                      .eq('id', c.id)
                    await load()
                  }}
                >
                  {c.archived_at ? 'Restore' : 'Archive'}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
