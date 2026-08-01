import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  Ban,
  ArrowUp,
  ArrowDown,
  X,
  Upload,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import { formatPrice } from '@/lib/format'
import { writeAuditLog } from '@/lib/admin'
import {
  notifyMenuDataChanged,
  replacePrimaryDishImage,
} from '@/lib/replacePrimaryDishImage'
import {
  Button,
  ConfirmDialog,
  DropdownMenu,
  EmptyState,
  FilterChip,
  FormField,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
  useToast,
  type MenuItem,
} from '@/components/ui'
import { cn } from '@/lib/utils'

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

type PrimaryImage = {
  id: string
  public_url: string
  alt_text: string | null
}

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

const filterLabels = {
  all: 'All',
  published: 'Published',
  hidden: 'Hidden',
  sold_out: 'Sold out',
  review: 'Needs review',
} as const

function translationScore(dish: DishRow) {
  const langs = new Set((dish.dish_translations || []).filter((t) => t.name).map((t) => t.language))
  return `${langs.size}/3`
}

function dishName(dish: DishRow) {
  return dish.dish_translations?.find((x) => x.language === 'en')?.name || dish.slug
}

export default function MenuPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const toast = useToast()
  const rid = profile?.restaurant_id
  const [dishes, setDishes] = useState<DishRow[]>([])
  const [categories, setCategories] = useState<CategoryOpt[]>([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'published' | 'hidden' | 'sold_out' | 'review'>('all')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<DishRow | null | 'new'>(null)
  const [form, setForm] = useState(emptyForm)
  const [langTab, setLangTab] = useState<'en' | 'uz' | 'ru'>('en')
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirm, setConfirm] = useState<{ type: 'delete' | 'archive'; dish: DishRow } | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [primaryImage, setPrimaryImage] = useState<PrimaryImage | null>(null)
  const [imageUploading, setImageUploading] = useState(false)
  const primaryImageInputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    if (!rid) return
    setLoading(true)
    const [dRes, cRes] = await Promise.all([
      supabase
        .from('dishes')
        .select(
          'id, slug, category_id, price_cents, published, sold_out, popular, needs_review, archived_at, sort_order, dish_translations(language, name, description)',
        )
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

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories])

  const visible = useMemo(() => {
    return dishes.filter((d) => {
      if (filter === 'published' && !d.published) return false
      if (filter === 'hidden' && d.published) return false
      if (filter === 'sold_out' && !d.sold_out) return false
      if (filter === 'review' && !d.needs_review) return false
      if (filter !== 'all' && d.archived_at) return false
      const name = dishName(d)
      if (q && !name.toLowerCase().includes(q.toLowerCase()) && !d.slug.includes(q.toLowerCase())) return false
      return true
    })
  }, [dishes, filter, q])

  const missingForLang = (lang: 'en' | 'uz' | 'ru') => {
    const name = form[`name_${lang}`]
    return !name?.trim()
  }

  const openEdit = async (dish: DishRow | 'new') => {
    setLangTab('en')
    setPrimaryImage(null)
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

    if (rid) {
      const { data } = await supabase
        .from('dish_images')
        .select('id, public_url, alt_text')
        .eq('restaurant_id', rid)
        .eq('dish_id', dish.id)
        .eq('is_primary', true)
        .maybeSingle()
      if (data) setPrimaryImage(data)
    }
  }

  const replacePrimaryImage = async (file: File) => {
    if (!rid || typeof editing !== 'object' || !editing) return
    setImageUploading(true)
    try {
      const result = await replacePrimaryDishImage({
        restaurantId: rid,
        dishId: editing.id,
        file,
      })
      if (!result.ok) {
        toast.error(
          result.code === 'unsupported_type'
            ? t.admin.unsupportedImageType
            : result.error || t.common.error,
        )
        return
      }
      setPrimaryImage({
        id: result.image.id,
        public_url: result.image.publicUrl,
        alt_text: file.name,
      })
      toast.success(t.admin.imageReplaced)
      notifyMenuDataChanged()
    } finally {
      setImageUploading(false)
      if (primaryImageInputRef.current) primaryImageInputRef.current.value = ''
    }
  }

  const save = async () => {
    if (!rid) return
    if (!form.name_en.trim()) {
      toast.error('English name is required')
      setLangTab('en')
      return
    }
    setSaving(true)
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
      toast.success('Dish saved')
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const togglePublish = async (dish: DishRow) => {
    if (!rid) return
    await supabase.from('dishes').update({ published: !dish.published }).eq('id', dish.id).eq('restaurant_id', rid)
    toast.success(dish.published ? 'Dish hidden' : 'Dish published')
    await load()
  }

  const markSoldOut = async (dish: DishRow) => {
    if (!rid) return
    await supabase.from('dishes').update({ sold_out: !dish.sold_out }).eq('id', dish.id).eq('restaurant_id', rid)
    toast.success(dish.sold_out ? 'Marked available' : 'Marked sold out')
    await load()
  }

  const archive = async (dish: DishRow) => {
    if (!rid) return
    await supabase
      .from('dishes')
      .update({ archived_at: new Date().toISOString(), published: false })
      .eq('id', dish.id)
      .eq('restaurant_id', rid)
    toast.success('Dish archived')
    setConfirm(null)
    await load()
  }

  const remove = async (dish: DishRow) => {
    if (!rid) return
    await supabase.from('dishes').delete().eq('id', dish.id).eq('restaurant_id', rid)
    await writeAuditLog(rid, profile!.id, 'delete_dish', 'dish', dish.id)
    toast.success('Dish deleted')
    setConfirm(null)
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
    if (error || !data) {
      toast.error(error?.message || 'Duplicate failed')
      return
    }
    for (const tr of dish.dish_translations) {
      await supabase.from('dish_translations').insert({
        restaurant_id: rid,
        dish_id: data.id,
        language: tr.language,
        name: `${tr.name} (copy)`,
        description: tr.description,
      })
    }
    toast.success('Dish duplicated')
    await load()
  }

  const bulk = async (action: 'publish' | 'unpublish' | 'sold_out' | 'archive') => {
    if (!rid || selected.size === 0) return
    const ids = [...selected]
    if (action === 'publish') await supabase.from('dishes').update({ published: true }).in('id', ids).eq('restaurant_id', rid)
    if (action === 'unpublish')
      await supabase.from('dishes').update({ published: false }).in('id', ids).eq('restaurant_id', rid)
    if (action === 'sold_out') await supabase.from('dishes').update({ sold_out: true }).in('id', ids).eq('restaurant_id', rid)
    if (action === 'archive')
      await supabase
        .from('dishes')
        .update({ archived_at: new Date().toISOString(), published: false })
        .in('id', ids)
        .eq('restaurant_id', rid)
    setSelected(new Set())
    toast.success('Bulk update applied')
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

  const toggleSelect = (id: string, checked: boolean) => {
    const next = new Set(selected)
    if (checked) next.add(id)
    else next.delete(id)
    setSelected(next)
  }

  const selectAllVisible = (checked: boolean) => {
    if (!checked) {
      setSelected(new Set())
      return
    }
    setSelected(new Set(visible.map((d) => d.id)))
  }

  const dishActions = (dish: DishRow): MenuItem[] => [
    { label: 'Edit', icon: <Pencil className="h-3.5 w-3.5" />, onClick: () => openEdit(dish) },
    {
      label: dish.published ? 'Hide' : 'Publish',
      icon: dish.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />,
      onClick: () => void togglePublish(dish),
    },
    { label: 'Duplicate', icon: <Copy className="h-3.5 w-3.5" />, onClick: () => void duplicate(dish) },
    {
      label: dish.sold_out ? 'Mark available' : 'Mark sold out',
      icon: <Ban className="h-3.5 w-3.5" />,
      onClick: () => void markSoldOut(dish),
    },
    { label: 'Move up', icon: <ArrowUp className="h-3.5 w-3.5" />, onClick: () => void move(dish, -1) },
    { label: 'Move down', icon: <ArrowDown className="h-3.5 w-3.5" />, onClick: () => void move(dish, 1) },
    { label: 'sep', onClick: () => {}, separator: true },
    {
      label: 'Archive',
      icon: <Archive className="h-3.5 w-3.5" />,
      onClick: () => setConfirm({ type: 'archive', dish }),
    },
    {
      label: 'Delete',
      icon: <Trash2 className="h-3.5 w-3.5" />,
      danger: true,
      onClick: () => setConfirm({ type: 'delete', dish }),
    },
  ]

  const clearFilters = () => {
    setQ('')
    setFilter('all')
  }

  const hasActiveFilters = filter !== 'all' || q.trim().length > 0

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.menu}
        subtitle="Create, publish, and organize dishes for the public menu."
        actions={
          <>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-medium text-brown shadow-xs hover:bg-cream"
            >
              <ExternalLink className="h-4 w-4" />
              Public Preview
            </a>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => openEdit('new')}>
              Create Dish
            </Button>
          </>
        }
      />

      <div className="space-y-3 rounded-2xl border border-border bg-white p-3 shadow-sm sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brown/35" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search.placeholder}
            className="pl-10"
            aria-label={t.search.placeholder}
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden min-w-0 flex-1 gap-2 overflow-x-auto scrollbar-none sm:flex">
            {(Object.keys(filterLabels) as (keyof typeof filterLabels)[]).map((f) => (
              <FilterChip key={f} active={filter === f} onClick={() => setFilter(f)}>
                {filterLabels[f]}
              </FilterChip>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="sm:hidden"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            Filters{filter !== 'all' ? ` · ${filterLabels[filter]}` : ''}
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" leftIcon={<X className="h-3.5 w-3.5" />} onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>
        {filtersOpen && (
          <div className="flex flex-wrap gap-2 sm:hidden">
            {(Object.keys(filterLabels) as (keyof typeof filterLabels)[]).map((f) => (
              <FilterChip
                key={f}
                active={filter === f}
                onClick={() => {
                  setFilter(f)
                  setFiltersOpen(false)
                }}
              >
                {filterLabels[f]}
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-green/15 bg-green-muted/60 px-3 py-2.5">
          <span className="text-sm font-medium text-green-dark">{selected.size} selected</span>
          <div className="ml-auto flex flex-wrap gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => void bulk('publish')}>
              Publish
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void bulk('unpublish')}>
              Hide
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void bulk('sold_out')}>
              Sold out
            </Button>
            <Button size="sm" variant="outline" onClick={() => void bulk('archive')}>
              Archive
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No dishes match"
          description="Try clearing filters or create a new dish."
          action={
            <Button onClick={() => openEdit('new')} leftIcon={<Plus className="h-4 w-4" />}>
              Create Dish
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {visible.map((dish) => {
              const name = dishName(dish)
              const cat = dish.category_id ? catMap.get(dish.category_id) : null
              return (
                <li key={dish.id} className="rounded-2xl border border-border bg-white p-3.5 shadow-sm">
                  <div className="flex gap-3">
                    <label className="flex items-start pt-1">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-border text-green focus:ring-green/30"
                        checked={selected.has(dish.id)}
                        onChange={(e) => toggleSelect(dish.id, e.target.checked)}
                        aria-label={`Select ${name}`}
                      />
                    </label>
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-cream text-xs font-medium text-brown-muted">
                      {name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-brown">{name}</p>
                          <p className="mt-0.5 truncate text-xs text-brown-muted">
                            {cat || 'Uncategorized'} · {formatPrice(dish.price_cents)}
                          </p>
                        </div>
                        <DropdownMenu items={dishActions(dish)} />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <StatusBadge tone={dish.published ? 'success' : 'neutral'} dot>
                          {dish.published ? 'Published' : 'Hidden'}
                        </StatusBadge>
                        {dish.sold_out && <StatusBadge tone="danger">Sold out</StatusBadge>}
                        {dish.needs_review && <StatusBadge tone="warning">Review</StatusBadge>}
                        {dish.archived_at && <StatusBadge tone="neutral">Archived</StatusBadge>}
                        <StatusBadge tone="info">TR {translationScore(dish)}</StatusBadge>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-border bg-cream/80 backdrop-blur">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-brown-muted">
                    <th className="w-10 p-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-border text-green"
                        checked={selected.size > 0 && selected.size === visible.length}
                        onChange={(e) => selectAllVisible(e.target.checked)}
                        aria-label="Select all"
                      />
                    </th>
                    <th className="p-3">Dish</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Translations</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((dish) => {
                    const name = dishName(dish)
                    const cat = dish.category_id ? catMap.get(dish.category_id) : '—'
                    return (
                      <tr key={dish.id} className="border-b border-border/70 last:border-0 hover:bg-cream/40">
                        <td className="p-3 align-middle">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-border text-green"
                            checked={selected.has(dish.id)}
                            onChange={(e) => toggleSelect(dish.id, e.target.checked)}
                          />
                        </td>
                        <td className="p-3 align-middle">
                          <p className="font-medium text-brown">{name}</p>
                          <p className="text-xs text-brown-muted">{dish.slug}</p>
                        </td>
                        <td className="p-3 align-middle text-brown-muted">{cat}</td>
                        <td className="p-3 align-middle font-medium">{formatPrice(dish.price_cents)}</td>
                        <td className="p-3 align-middle">
                          <div className="flex flex-wrap gap-1">
                            <StatusBadge tone={dish.published ? 'success' : 'neutral'}>
                              {dish.published ? 'Published' : 'Hidden'}
                            </StatusBadge>
                            {dish.sold_out && <StatusBadge tone="danger">Sold out</StatusBadge>}
                            {dish.needs_review && <StatusBadge tone="warning">Review</StatusBadge>}
                            {dish.archived_at && <StatusBadge tone="neutral">Archived</StatusBadge>}
                          </div>
                        </td>
                        <td className="p-3 align-middle">
                          <StatusBadge tone="info">{translationScore(dish)}</StatusBadge>
                        </td>
                        <td className="p-3 align-middle text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(dish)}>
                              Edit
                            </Button>
                            <DropdownMenu items={dishActions(dish)} />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Create dish' : 'Edit dish'}
        description="Update names, pricing, availability, and translations."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              {t.common.cancel}
            </Button>
            <Button loading={saving} onClick={() => void save()}>
              {t.common.save}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Tabs
            value={langTab}
            onChange={(id) => setLangTab(id as 'en' | 'uz' | 'ru')}
            tabs={[
              { id: 'en', label: 'EN', badge: missingForLang('en') ? '!' : null },
              { id: 'uz', label: 'UZ', badge: missingForLang('uz') ? '!' : null },
              { id: 'ru', label: 'RU', badge: missingForLang('ru') ? '!' : null },
            ]}
          />
          {(['en', 'uz', 'ru'] as const).map((lang) => (
            <div key={lang} className={cn('grid gap-3', langTab !== lang && 'hidden')}>
              <FormField label={`Name (${lang.toUpperCase()})`} required={lang === 'en'}>
                <Input
                  value={form[`name_${lang}`]}
                  onChange={(e) => setForm({ ...form, [`name_${lang}`]: e.target.value })}
                />
              </FormField>
              <FormField label={`Description (${lang.toUpperCase()})`}>
                <Textarea
                  value={form[`desc_${lang}`]}
                  onChange={(e) => setForm({ ...form, [`desc_${lang}`]: e.target.value })}
                  rows={3}
                />
              </FormField>
            </div>
          ))}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Price (USD)" required>
              <Input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} inputMode="decimal" />
            </FormField>
            <FormField label="Category">
              <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Portion">
              <Input value={form.portion} onChange={(e) => setForm({ ...form, portion: e.target.value })} />
            </FormField>
            <FormField label="Unit">
              <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            </FormField>
          </div>

          {typeof editing === 'object' && editing && (
            <div className="space-y-2 rounded-xl border border-border bg-cream/30 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-brown">Primary image</p>
                <span className="rounded-md bg-green/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green">
                  Primary
                </span>
              </div>
              {primaryImage ? (
                <div className="flex items-start gap-3">
                  <img
                    src={primaryImage.public_url}
                    alt={primaryImage.alt_text || form.name_en || editing.slug}
                    className="h-20 w-20 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs text-brown-muted">
                      Uploading a new image will replace the current image.
                    </p>
                    <label
                      className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-sm text-brown ${
                        imageUploading ? 'pointer-events-none opacity-70' : ''
                      }`}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {imageUploading ? t.admin.uploading : 'Replace primary image'}
                      <input
                        ref={primaryImageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={imageUploading}
                        onChange={(e) => {
                          const next = e.target.files?.[0]
                          if (next) void replacePrimaryImage(next)
                        }}
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-brown-muted">No primary image yet.</p>
                  <label
                    className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 text-sm text-brown ${
                      imageUploading ? 'pointer-events-none opacity-70' : ''
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {imageUploading ? t.admin.uploading : 'Upload primary image'}
                    <input
                      ref={primaryImageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={imageUploading}
                      onChange={(e) => {
                        const next = e.target.files?.[0]
                        if (next) void replacePrimaryImage(next)
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(
              [
                ['published', 'Published'],
                ['sold_out', 'Sold out'],
                ['popular', 'Popular'],
                ['seasonal', 'Seasonal'],
                ['is_new', 'New'],
                ['vegetarian', 'Vegetarian'],
                ['spicy', 'Spicy'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-cream/40 px-3 text-sm"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-border text-green"
                  checked={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.type === 'delete' ? 'Delete dish?' : 'Archive dish?'}
        description={
          confirm?.type === 'delete'
            ? 'This permanently removes the dish. This cannot be undone.'
            : 'The dish will be unpublished and archived.'
        }
        confirmLabel={confirm?.type === 'delete' ? 'Delete' : 'Archive'}
        cancelLabel={t.common.cancel}
        danger={confirm?.type === 'delete'}
        onConfirm={() => {
          if (!confirm) return
          if (confirm.type === 'delete') void remove(confirm.dish)
          else void archive(confirm.dish)
        }}
      />
    </div>
  )
}
