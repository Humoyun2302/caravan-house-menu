import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Phone, MapPin, X, Flame, Leaf, Star, Sparkles, Snowflake } from 'lucide-react'
import { useTranslation, LanguageSwitcher } from '@/lib/i18n'
import { useMenuData, type MenuDish } from '@/hooks/useMenuData'
import { formatPrice, phoneHref } from '@/lib/format'
import { trackEvent } from '@/lib/analytics'
import { RESTAURANT_ID } from '@/lib/constants'
import { cn } from '@/lib/utils'

function DishSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl bg-white/80 p-3 shadow-sm">
      <div className="aspect-square rounded-xl bg-[var(--color-cream)]" />
      <div className="mt-3 h-4 w-2/3 rounded bg-[var(--color-cream)]" />
      <div className="mt-2 h-3 w-full rounded bg-[var(--color-cream)]" />
      <div className="mt-2 h-3 w-1/3 rounded bg-[var(--color-cream)]" />
    </div>
  )
}

function DishCard({ dish, currency, onOpen }: { dish: MenuDish; currency: string; onOpen: () => void }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'group flex w-full flex-col rounded-2xl bg-white p-3 text-left shadow-[0_8px_30px_rgba(61,41,20,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(61,41,20,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-green)]',
        dish.sold_out && 'opacity-75',
      )}
    >
      <div className="relative aspect-square overflow-hidden rounded-xl bg-[var(--color-cream)]">
        {dish.image_url ? (
          <img
            src={dish.image_url}
            alt={dish.image_alt || dish.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[var(--color-brown)]/40">
            {dish.name}
          </div>
        )}
        {dish.sold_out && (
          <span className="absolute left-2 top-2 rounded-full bg-[var(--color-burgundy)] px-2.5 py-1 text-xs font-semibold text-white">
            {t.dish.soldOut}
          </span>
        )}
        <span className="absolute bottom-2 right-2 rounded-full bg-white/95 px-2.5 py-1 text-sm font-semibold text-[var(--color-green-dark)] shadow">
          {formatPrice(dish.price_cents, currency)}
        </span>
      </div>
      <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg leading-tight text-[var(--color-brown)]">
        {dish.name}
      </h3>
      {dish.description && (
        <p className="mt-1 line-clamp-2 text-sm text-[var(--color-brown)]/70">{dish.description}</p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(dish.portion || dish.unit) && (
          <span className="rounded-full bg-[var(--color-cream)] px-2 py-0.5 text-xs text-[var(--color-brown)]/80">
            {[dish.portion, dish.unit].filter(Boolean).join(' · ')}
          </span>
        )}
        {dish.popular && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-gold)]/20 px-2 py-0.5 text-xs text-[var(--color-brown)]">
            <Star className="h-3 w-3" /> {t.dish.popular}
          </span>
        )}
        {dish.is_new && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-green)]/10 px-2 py-0.5 text-xs text-[var(--color-green-dark)]">
            <Sparkles className="h-3 w-3" /> {t.dish.new}
          </span>
        )}
        {dish.seasonal && (
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800">
            <Snowflake className="h-3 w-3" /> {t.dish.seasonal}
          </span>
        )}
        {dish.vegetarian && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
            <Leaf className="h-3 w-3" /> {t.dish.vegetarian}
          </span>
        )}
        {dish.spicy && (
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-800">
            <Flame className="h-3 w-3" /> {t.dish.spicy}
          </span>
        )}
      </div>
    </button>
  )
}

function DishModal({
  dish,
  currency,
  onClose,
}: {
  dish: MenuDish | null
  currency: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!dish) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [dish, onClose])

  if (!dish) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={dish.name}>
      <button type="button" className="absolute inset-0 bg-black/45" aria-label={t.common.close} onClick={onClose} />
      <div className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--color-ivory)] p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow focus-visible:ring-2 focus-visible:ring-[var(--color-green)]"
          aria-label={t.common.close}
        >
          <X className="h-5 w-5" />
        </button>
        {dish.image_url && (
          <img src={dish.image_url} alt={dish.image_alt || dish.name} className="aspect-square w-full rounded-2xl object-cover" />
        )}
        <h2 className="mt-4 pr-12 font-[family-name:var(--font-display)] text-3xl text-[var(--color-brown)]">{dish.name}</h2>
        <p className="mt-2 text-2xl font-semibold text-[var(--color-green-dark)]">{formatPrice(dish.price_cents, currency)}</p>
        {(dish.portion || dish.unit) && (
          <p className="mt-1 text-sm text-[var(--color-brown)]/70">
            {[dish.portion, dish.unit].filter(Boolean).join(' · ')}
          </p>
        )}
        {dish.description && <p className="mt-4 text-[var(--color-brown)]/80 leading-relaxed">{dish.description}</p>}
        {dish.sold_out && (
          <p className="mt-4 rounded-xl bg-[var(--color-burgundy)]/10 px-3 py-2 text-sm font-medium text-[var(--color-burgundy)]">
            {t.dish.soldOut}
          </p>
        )}
      </div>
    </div>
  )
}

export default function PublicMenuPage() {
  const { t, language } = useTranslation()
  const { loading, error, reload, restaurantName, settings, categories, allDishes } = useMenuData(language)
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useState<string | null>(null)
  const [selected, setSelected] = useState<MenuDish | null>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const prevLang = useRef(language)

  useEffect(() => {
    void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'page_view', language })
  }, [])

  useEffect(() => {
    if (prevLang.current !== language) {
      void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'language_change', language })
      prevLang.current = language
    }
  }, [language])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return categories
    return categories
      .map((c) => ({
        ...c,
        dishes: c.dishes.filter(
          (d) => d.name.toLowerCase().includes(q) || d.description.toLowerCase().includes(q),
        ),
      }))
      .filter((c) => c.dishes.length > 0)
  }, [categories, query])

  useEffect(() => {
    if (!query.trim()) return
    void trackEvent({
      restaurant_id: RESTAURANT_ID,
      event_type: 'search',
      language,
      metadata: { q: query.trim() },
    })
  }, [query, language])

  useEffect(() => {
    const sections = filtered.map((c) => document.getElementById(`cat-${c.slug}`)).filter(Boolean) as HTMLElement[]
    if (!sections.length) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target.id) {
          const slug = visible.target.id.replace('cat-', '')
          setActiveCat(slug)
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: [0.1, 0.4] },
    )
    sections.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [filtered])

  const currency = settings?.currency || 'USD'
  const fullAddress = [settings?.address_line, settings?.city, settings?.state, settings?.postal_code]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#FFF9EF_0%,_var(--color-ivory)_45%,_var(--color-cream)_100%)] text-[var(--color-brown)]">
      <header className="relative overflow-hidden px-4 pb-6 pt-8 sm:px-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[var(--color-gold)]/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-8 top-20 h-32 w-32 rounded-full bg-[var(--color-green)]/10 blur-3xl" />
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <div className="mb-4 flex w-full items-center justify-end">
            <LanguageSwitcher variant="buttons" className="rounded-full bg-white/80 p-1 shadow-sm" />
          </div>
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="" className="mb-3 h-24 w-24 rounded-full object-cover shadow-md sm:h-28 sm:w-28" />
          ) : null}
          <p className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-[var(--color-brown)] sm:text-5xl md:text-6xl">
            {restaurantName}
          </p>
          <p className="mt-2 text-sm font-semibold uppercase tracking-[0.18em] text-[var(--color-green)]">
            {settings?.subtitle || t.tagline}
          </p>
          <p className="mt-2 max-w-md text-base text-[var(--color-brown)]/75">{settings?.tagline || t.subtitle}</p>
          <div className="mt-5 h-px w-24 bg-gradient-to-r from-transparent via-[var(--color-gold)] to-transparent" />
        </div>
      </header>

      <div className="sticky top-0 z-40 border-b border-[var(--color-brown)]/5 bg-[var(--color-ivory)]/90 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6">
          <label className="relative block">
            <span className="sr-only">{t.search.placeholder}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--color-brown)]/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search.placeholder}
              className="h-12 w-full rounded-2xl border border-[var(--color-brown)]/10 bg-white pl-11 pr-4 text-base shadow-sm outline-none focus:border-[var(--color-green)] focus:ring-2 focus:ring-[var(--color-green)]/20"
            />
          </label>
          <div ref={navRef} className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none" role="tablist" aria-label={t.nav.categories}>
            {filtered.map((c) => (
              <a
                key={c.id}
                href={`#cat-${c.slug}`}
                onClick={() => {
                  setActiveCat(c.slug)
                  void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'category_view', category_id: c.id, language })
                }}
                className={cn(
                  'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition',
                  activeCat === c.slug
                    ? 'bg-[var(--color-green)] text-white'
                    : 'bg-white text-[var(--color-brown)] ring-1 ring-[var(--color-brown)]/10',
                )}
              >
                {c.name}
              </a>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <DishSkeleton key={i} />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-white p-6 text-center shadow">
            <p className="text-[var(--color-burgundy)]">{t.common.error}</p>
            <p className="mt-1 text-sm text-[var(--color-brown)]/60">{error}</p>
            <button type="button" onClick={() => void reload()} className="mt-4 rounded-full bg-[var(--color-green)] px-5 py-2.5 text-white">
              {t.common.retry}
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center shadow">
            <p className="font-[family-name:var(--font-display)] text-2xl">{t.search.noResults}</p>
            <p className="mt-2 text-sm text-[var(--color-brown)]/60">{query}</p>
          </div>
        )}

        {!loading &&
          !error &&
          filtered.map((cat) => (
            <section key={cat.id} id={`cat-${cat.slug}`} className="mb-10 scroll-mt-36">
              <h2 className="font-[family-name:var(--font-display)] text-3xl text-[var(--color-green-dark)]">{cat.name}</h2>
              {cat.description && <p className="mt-1 text-sm text-[var(--color-brown)]/65">{cat.description}</p>}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {cat.dishes.map((dish) => (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    currency={currency}
                    onOpen={() => {
                      setSelected(dish)
                      void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'dish_view', dish_id: dish.id, language })
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
      </main>

      <footer className="border-t border-[var(--color-brown)]/10 bg-[var(--color-cream)]/60 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:justify-between">
          <div>
            <p className="font-[family-name:var(--font-display)] text-2xl">{restaurantName}</p>
            <p className="mt-1 text-sm text-[var(--color-brown)]/70">{settings?.subtitle}</p>
          </div>
          <div className="flex flex-col gap-3 text-sm">
            {settings?.phone_primary && (
              <a
                href={phoneHref(settings.phone_primary)}
                onClick={() => void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'phone_click', language, metadata: { which: 'primary' } })}
                className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--color-green-dark)]"
              >
                <Phone className="h-4 w-4" /> {settings.phone_primary}
              </a>
            )}
            {settings?.phone_secondary && (
              <a
                href={phoneHref(settings.phone_secondary)}
                onClick={() => void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'phone_click', language, metadata: { which: 'secondary' } })}
                className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--color-green-dark)]"
              >
                <Phone className="h-4 w-4" /> {settings.phone_secondary}
              </a>
            )}
            {settings?.instagram && (
              <a
                href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'contact_click', language, metadata: { target: 'instagram' } })}
                className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--color-green-dark)]"
              >
                <span aria-hidden className="text-base font-bold">IG</span> @{settings.instagram.replace('@', '')}
              </a>
            )}
            {fullAddress && (
              <a
                href={settings?.maps_url || `https://maps.google.com/?q=${encodeURIComponent(fullAddress)}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => void trackEvent({ restaurant_id: RESTAURANT_ID, event_type: 'contact_click', language, metadata: { target: 'directions' } })}
                className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--color-green-dark)]"
              >
                <MapPin className="h-4 w-4 shrink-0" /> {fullAddress}
              </a>
            )}
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-5xl text-center text-xs text-[var(--color-brown)]/45">
          © {new Date().getFullYear()} {restaurantName}. {allDishes.length} dishes.
        </p>
      </footer>

      <DishModal dish={selected} currency={currency} onClose={() => setSelected(null)} />
    </div>
  )
}
