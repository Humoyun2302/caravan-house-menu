import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import { formatPrice } from '@/lib/format'
import { writeAuditLog } from '@/lib/admin'

type DishRow = {
  id: string
  slug: string
  category_id: string | null
  price_cents: number
  published: boolean
  sold_out: boolean
  popular: boolean
  needs_review: boolean
  archived_at: string | null
  sort_order: number
  dish_translations: { language: string; name: string; description: string | null }[]
}

type CategoryOpt = { id: string; slug: string; name: string }

const emptyForm = {
  name_en: '',
  name_uz: '',
  name_ru: '',
  desc_en: '',
  desc_uz: '',
  desc_ru: '',
  price: '',
  portion: '',
  unit: '',
  category_id: '',
  published: true,
  sold_out: false,
  popular: false,
  seasonal: false,
  is_new: false,
  vegetarian: false,
  spicy: false,
}

export default function MenuPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const rid = profile?.restaurant_id
  const [dishes, setDishes] = useState<DishRow[]>([])
  const [categories, setCategories] = useState<CategoryOpt[]>([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'published' | 'hidden' | 'sold_out' | 'review'>('all')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<DishRow | null | 'new'>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const load = useCallback(async () => {
    if (!rid) return
    setLoading(true)
    const [dRes, cRes] = await Promise.all([
      supabase
        .from('dishes')
        .select('id, slug, category_id, price_cents, published, sold_out, popular, needs_review, archived_at, sort_order, dish_translations(language, name, description)')
        .eq('restaurant_id', rid)
        .order('sort_order'),
      supabase
        .from('categories')
        .select('id, slug, category_translations(language, name)')
        .eq('restaurant_id', rid)
        .is('archived_at', null)
        .order('sort_order'),
    ])
    setDishes((dRes.data || []) as DishRow[])
    setCategories(
      (cRes.data || []).map((c) => {
        const tr = c.category_translations as { language: string; name: string }[]
        const en = tr?.find((x) => x.language === 'en') || tr?.[0]
        return { id: c.id, slug: c.slug, name: en?.name || c.slug }
      }),
    )
    setLoading(false)
  }, [rid])

  useEffect(() => {
    void load()
  }, [load])

  const visible = useMemo(() => {
    return dishes.filter((d) => {
      if (filter === 'published' && !d.published) return false
      if (filter === 'hidden' && d.published) return false
      if (filter === 'sold_out' && !d.sold_out) return false
      if (filter === 'review' && !d.needs_review) return false
      if (filter !== 'all' && d.archived_at) return false
      const name = d.dish_translations?.find((x) => x.language === 'en')?.name || d.slug
      if (q && !name.toLowerCase().includes(q.toLowerCase()) && !d.slug.includes(q.toLowerCase())) return false
      return true
    })
  }, [dishes, filter, q])

  const openEdit = (dish: DishRow | 'new') => {
    if (dish === 'new') {
      setEditing('new')
      setForm({ ...emptyForm, category_id: categories[0]?.id || '' })
      return
    }
    const get = (lang: string) => dish.dish_translations?.find((x) => x.language === lang)
    setEditing(dish)
    setForm({
      name_en: get('en')?.name || '',
      name_uz: get('uz')?.name || '',
      name_ru: get('ru')?.name || '',
      desc_en: get('en')?.description || '',
      desc_uz: get('uz')?.description || '',
      desc_ru: get('ru')?.description || '',
      price: (dish.price_cents / 100).toFixed(2),
      portion: '',
      unit: '',
      category_id: dish.category_id || '',
      published: dish.published,
      sold_out: dish.sold_out,
      popular: dish.popular,
      seasonal: false,
      is_new: false,
      vegetarian: false,
      spicy: false,
    })
  }

  const save = async () => {
    if (!rid) return
    setSaving(true)
    setMessage(null)
    const priceCents = Math.round(parseFloat(form.price || '0') * 100)
    const slugBase = form.name_en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    try {
      let dishId = typeof editing === 'object' && editing ? editing.id : null
      if (editing === 'new') {
        const { data, error } = await supabase
          .from('dishes')
          .insert({
            restaurant_id: rid,
            category_id: form.category_id || null,
            slug: `${slugBase}-${Date.now().toString(36)}`,
            price_cents: priceCents,
            currency: 'USD',
            portion: form.portion || null,
            unit: form.unit || null,
            published: form.published,
            sold_out: form.sold_out,
            popular: form.popular,
            seasonal: form.seasonal,
            is_new: form.is_new,
            vegetarian: form.vegetarian,
            spicy: form.spicy,
            sort_order: dishes.length + 1,
            image_status: 'missing',
          })
          .select('id')
          .single()
        if (error) throw error
        dishId = data.id
        await writeAuditLog(rid, profile!.id, 'create_dish', 'dish', dishId)
      } else if (dishId) {
        const { error } = await supabase
          .from('dishes')
          .update({
            category_id: form.category_id || null,
            price_cents: priceCents,
            portion: form.portion || null,
            unit: form.unit || null,
            published: form.published,
            sold_out: form.sold_out,
            popular: form.popular,
            seasonal: form.seasonal,
            is_new: form.is_new,
            vegetarian: form.vegetarian,
            spicy: form.spicy,
          })
          .eq('id', dishId)
          .eq('restaurant_id', rid)
        if (error) throw error
        await writeAuditLog(rid, profile!.id, 'update_dish', 'dish', dishId)
      }

      if (dishId) {
        for (const lang of ['en', 'uz', 'ru'] as const) {
          const name = form[`name_${lang}` as const]
          const description = form[`desc_${lang}` as const]
          const { data: existing } = await supabase
            .from('dish_translations')
            .select('id')
            .eq('dish_id', dishId)
            .eq('language', lang)
            .maybeSingle()
          if (existing) {
            await supabase.from('dish_translations').update({ name, description }).eq('id', existing.id)
          } else if (name) {
            await supabase.from('dish_translations').insert({
              restaurant_id: rid,
              dish_id: dishId,
              language: lang,
              name,
              description,
            })
          }
        }
      }
      setEditing(null)
      setMessage('Saved')
      await load()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const togglePublish = async (dish: DishRow) => {
    if (!rid) return
    await supabase.from('dishes').update({ published: !dish.published }).eq('id', dish.id).eq('restaurant_id', rid)
    await load()
  }

  const archive = async (dish: DishRow) => {
    if (!rid || !confirm('Archive this dish?')) return
    await supabase.from('dishes').update({ archived_at: new Date().toISOString(), published: false }).eq('id', dish.id).eq('restaurant_id', rid)
    await load()
  }

  const remove = async (dish: DishRow) => {
    if (!rid || !confirm('Permanently delete this dish?')) return
    await supabase.from('dishes').delete().eq('id', dish.id).eq('restaurant_id', rid)
    await writeAuditLog(rid, profile!.id, 'delete_dish', 'dish', dish.id)
    await load()
  }

  const duplicate = async (dish: DishRow) => {
    if (!rid) return
    const { data, error } = await supabase
      .from('dishes')
      .insert({
        restaurant_id: rid,
        category_id: dish.category_id,
        slug: `${dish.slug}-copy-${Date.now().toString(36)}`,
        price_cents: dish.price_cents,
        currency: 'USD',
        published: false,
        sort_order: dish.sort_order + 1,
        image_status: 'missing',
      })
      .select('id')
      .single()
    if (error || !data) return
    for (const tr of dish.dish_translations) {
      await supabase.from('dish_translations').insert({
        restaurant_id: rid,
        dish_id: data.id,
        language: tr.language,
        name: `${tr.name} (copy)`,
        description: tr.description,
      })
    }
    await load()
  }

  const bulk = async (action: 'publish' | 'unpublish' | 'sold_out' | 'archive') => {
    if (!rid || selected.size === 0) return
    const ids = [...selected]
    if (action === 'publish') await supabase.from('dishes').update({ published: true }).in('id', ids).eq('restaurant_id', rid)
    if (action === 'unpublish') await supabase.from('dishes').update({ published: false }).in('id', ids).eq('restaurant_id', rid)
    if (action === 'sold_out') await supabase.from('dishes').update({ sold_out: true }).in('id', ids).eq('restaurant_id', rid)
    if (action === 'archive') await supabase.from('dishes').update({ archived_at: new Date().toISOString(), published: false }).in('id', ids).eq('restaurant_id', rid)
    setSelected(new Set())
    await load()
  }

  const move = async (dish: DishRow, dir: -1 | 1) => {
    if (!rid) return
    const idx = dishes.findIndex((d) => d.id === dish.id)
    const swap = dishes[idx + dir]
    if (!swap) return
    await supabase.from('dishes').update({ sort_order: swap.sort_order }).eq('id', dish.id)
    await supabase.from('dishes').update({ sort_order: dish.sort_order }).eq('id', swap.id)
    await load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.menu}</h1>
        <div className="flex flex-wrap gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="rounded-xl border px-3 py-2 text-sm">
            Public preview
          </a>
          <button type="button" onClick={() => openEdit('new')} className="rounded-xl bg-[var(--color-green)] px-4 py-2 text-sm font-semibold text-white">
            {t.common.create}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.search.placeholder}
          className="h-11 min-w-[200px] flex-1 rounded-xl border px-3"
        />
        {(['all', 'published', 'hidden', 'sold_out', 'review'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-2 text-sm ${filter === f ? 'bg-[var(--color-green)] text-white' : 'bg-white'}`}
          >
            {f}
          </button>
        ))}
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap gap-2 rounded-xl bg-white p-3 shadow-sm">
          <span className="text-sm">{selected.size} selected</span>
          <button type="button" className="text-sm underline" onClick={() => void bulk('publish')}>Publish</button>
          <button type="button" className="text-sm underline" onClick={() => void bulk('unpublish')}>Unpublish</button>
          <button type="button" className="text-sm underline" onClick={() => void bulk('sold_out')}>Sold out</button>
          <button type="button" className="text-sm underline" onClick={() => void bulk('archive')}>Archive</button>
        </div>
      )}

      {message && <p className="text-sm text-[var(--color-green-dark)]">{message}</p>}
      {loading ? (
        <p>{t.common.loading}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-[var(--color-cream)]/50">
              <tr>
                <th className="p-3"><span className="sr-only">Select</span></th>
                <th className="p-3">Dish</th>
                <th className="p-3">Price</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((dish) => {
                const name = dish.dish_translations?.find((x) => x.language === 'en')?.name || dish.slug
                return (
                  <tr key={dish.id} className="border-b last:border-0">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selected.has(dish.id)}
                        onChange={(e) => {
                          const next = new Set(selected)
                          if (e.target.checked) next.add(dish.id)
                          else next.delete(dish.id)
                          setSelected(next)
                        }}
                      />
                    </td>
                    <td className="p-3">
                      <p className="font-medium">{name}</p>
                      <p className="text-xs text-[var(--color-brown)]/50">{dish.slug}</p>
                    </td>
                    <td className="p-3">{formatPrice(dish.price_cents)}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${dish.published ? 'bg-emerald-100' : 'bg-stone-100'}`}>
                          {dish.published ? 'Published' : 'Hidden'}
                        </span>
                        {dish.sold_out && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs">Sold out</span>}
                        {dish.needs_review && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs">Review</span>}
                        {dish.archived_at && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs">Archived</span>}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="underline" onClick={() => openEdit(dish)}>Edit</button>
                        <button type="button" className="underline" onClick={() => void togglePublish(dish)}>
                          {dish.published ? 'Hide' : 'Publish'}
                        </button>
                        <button type="button" className="underline" onClick={() => void duplicate(dish)}>Duplicate</button>
                        <button type="button" className="underline" onClick={() => void move(dish, -1)}>↑</button>
                        <button type="button" className="underline" onClick={() => void move(dish, 1)}>↓</button>
                        <button type="button" className="underline" onClick={() => void archive(dish)}>Archive</button>
                        <button type="button" className="text-[var(--color-burgundy)] underline" onClick={() => void remove(dish)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <h2 className="font-[family-name:var(--font-heading)] text-2xl">{editing === 'new' ? 'Create dish' : 'Edit dish'}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(['en', 'uz', 'ru'] as const).map((lang) => (
                <div key={lang} className="sm:col-span-2 grid gap-2 sm:grid-cols-2">
                  <label className="block text-sm">
                    Name ({lang.toUpperCase()})
                    <input
                      className="mt-1 h-11 w-full rounded-xl border px-3"
                      value={form[`name_${lang}`]}
                      onChange={(e) => setForm({ ...form, [`name_${lang}`]: e.target.value })}
                    />
                  </label>
                  <label className="block text-sm">
                    Description ({lang.toUpperCase()})
                    <input
                      className="mt-1 h-11 w-full rounded-xl border px-3"
                      value={form[`desc_${lang}`]}
                      onChange={(e) => setForm({ ...form, [`desc_${lang}`]: e.target.value })}
                    />
                  </label>
                </div>
              ))}
              <label className="block text-sm">
                Price (USD)
                <input className="mt-1 h-11 w-full rounded-xl border px-3" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </label>
              <label className="block text-sm">
                Category
                <select className="mt-1 h-11 w-full rounded-xl border px-3" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Portion
                <input className="mt-1 h-11 w-full rounded-xl border px-3" value={form.portion} onChange={(e) => setForm({ ...form, portion: e.target.value })} />
              </label>
              <label className="block text-sm">
                Unit
                <input className="mt-1 h-11 w-full rounded-xl border px-3" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              {(['published', 'sold_out', 'popular', 'seasonal', 'is_new', 'vegetarian', 'spicy'] as const).map((key) => (
                <label key={key} className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} />
                  {key}
                </label>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="rounded-xl px-4 py-2" onClick={() => setEditing(null)}>{t.common.cancel}</button>
              <button type="button" disabled={saving} className="rounded-xl bg-[var(--color-green)] px-4 py-2 text-white" onClick={() => void save()}>
                {saving ? t.common.loading : t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
