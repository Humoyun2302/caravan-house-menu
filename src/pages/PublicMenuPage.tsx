import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  Phone,
  MapPin,
  X,
  Flame,
  Leaf,
  Star,
  Sparkles,
  Snowflake,
  AtSign,
} from 'lucide-react'
import { useTranslation, LanguageSwitcher } from '@/lib/i18n'
import { useMenuData, type MenuDish } from '@/hooks/useMenuData'
import { formatPrice, phoneHref } from '@/lib/format'
import { trackEvent } from '@/lib/analytics'
import { RESTAURANT_ID } from '@/lib/constants'
import { cn } from '@/lib/utils'

function DishSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-border/60 bg-white p-3 shadow-xs">
      <div className="aspect-[4/3] rounded-xl bg-cream" />
      <div className="mt-3 h-4 w-2/3 rounded bg-cream" />
      <div className="mt-2 h-3 w-full rounded bg-cream" />
      <div className="mt-2 h-3 w-1/3 rounded bg-cream" />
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
        'group flex w-full flex-col rounded-2xl border border-border/70 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green active:scale-[0.99]',
        dish.sold_out && 'opacity-80',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-cream">
        {dish.image_url ? (
          <img
            src={dish.image_url}
            alt={dish.image_alt || dish.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-3 text-center text-sm text-brown/35">
            {dish.name}
          </div>
        )}
        {dish.sold_out && (
          <span className="absolute left-2 top-2 rounded-full bg-burgundy px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
            {t.dish.soldOut}
          </span>
        )}
        <span className="absolute bottom-2 right-2 rounded-full bg-white/95 px-2.5 py-1 text-sm font-semibold text-green-dark shadow-sm">
          {formatPrice(dish.price_cents, currency)}
        </span>
      </div>
      <h3 className="mt-3 font-display text-lg leading-tight text-brown">{dish.name}</h3>
      {dish.description && <p className="mt-1 line-clamp-2 text-sm text-brown/70">{dish.description}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(dish.portion || dish.unit) && (
          <span className="rounded-full bg-cream px-2 py-0.5 text-xs text-brown/80">
            {[dish.portion, dish.unit].filter(Boolean).join(' · ')}
          </span>
        )}
        {dish.popular && (
          <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2 py-0.5 text-xs text-brown">
            <Star className="h-3 w-3" /> {t.dish.popular}
          </span>
        )}
        {dish.is_new && (
          <span className="inline-flex items-center gap-1 rounded-full bg-green/10 px-2 py-0.5 text-xs text-green-dark">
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
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [dish, onClose])

  if (!dish) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={dish.name}
    >
      <button type="button" className="absolute inset-0 bg-brown/45 backdrop-blur-[2px]" aria-label={t.common.close} onClick={onClose} />
      <div className="relative z-10 flex max-h-[min(92dvh,900px)] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-ivory shadow-lg sm:rounded-3xl">
        <div className="relative shrink-0">
          {dish.image_url ? (
            <img
              src={dish.image_url}
              alt={dish.image_alt || dish.name}
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center bg-cream text-brown/40">{dish.name}</div>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 shadow-md focus-visible:ring-2 focus-visible:ring-green"
            aria-label={t.common.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 safe-pb">
          <h2 className="pr-2 font-display text-3xl text-brown">{dish.name}</h2>
          <p className="mt-2 text-2xl font-semibold text-green-dark">{formatPrice(dish.price_cents, currency)}</p>
          {(dish.portion || dish.unit) && (
            <p className="mt-1 text-sm text-brown/70">{[dish.portion, dish.unit].filter(Boolean).join(' · ')}</p>
          )}
          {dish.description && <p className="mt-4 leading-relaxed text-brown/80">{dish.description}</p>}
          {dish.sold_out && (
            <p className="mt-4 rounded-xl bg-burgundy-muted px-3 py-2 text-sm font-medium text-burgundy">{t.dish.soldOut}</p>
          )}
        </div>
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
    <div className="min-h-screen min-h-dvh bg-[radial-gradient(ellipse_at_top,_#FFF9EF_0%,_var(--color-ivory)_45%,_var(--color-cream)_100%)] text-brown">
      <header className="relative overflow-hidden px-4 pb-7 pt-[max(2rem,var(--safe-top))] sm:px-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-8 top-20 h-32 w-32 rounded-full bg-green/10 blur-3xl" />
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <div className="mb-5 flex w-full items-center justify-end">
            <LanguageSwitcher variant="buttons" className="rounded-full bg-white/90 p-1 shadow-sm ring-1 ring-border" />
          </div>
          {settings?.logo_url ? (
            <img
              src={settings.logo_url}
              alt=""
              className="mb-4 h-24 w-24 rounded-full object-cover shadow-md ring-2 ring-gold/30 sm:h-28 sm:w-28"
            />
          ) : (
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-dark text-ivory shadow-md sm:h-24 sm:w-24">
              <span className="font-display text-3xl font-semibold">CH</span>
            </div>
          )}
          <h1 className="font-display text-4xl font-semibold tracking-tight text-brown sm:text-5xl md:text-6xl">
            {restaurantName}
          </h1>
          <p className="mt-2 text-sm font-semibold uppercase tracking-[0.18em] text-green">
            {settings?.subtitle || t.tagline}
          </p>
          <p className="mt-2 max-w-md text-base text-brown/75">{settings?.tagline || t.subtitle}</p>
          <div className="mt-5 h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent" />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {settings?.phone_primary && (
              <a
                href={phoneHref(settings.phone_primary)}
                onClick={() =>
                  void trackEvent({
                    restaurant_id: RESTAURANT_ID,
                    event_type: 'phone_click',
                    language,
                    metadata: { which: 'primary' },
                  })
                }
                className="inline-flex h-11 items-center gap-2 rounded-full bg-green px-4 text-sm font-medium text-ivory shadow-sm"
              >
                <Phone className="h-4 w-4" />
                {t.contact.callUs}
              </a>
            )}
            {fullAddress && (
              <a
                href={settings?.maps_url || `https://maps.google.com/?q=${encodeURIComponent(fullAddress)}`}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  void trackEvent({
                    restaurant_id: RESTAURANT_ID,
                    event_type: 'contact_click',
                    language,
                    metadata: { target: 'directions' },
                  })
                }
                className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-brown shadow-xs"
              >
                <MapPin className="h-4 w-4" />
                {t.contact.getDirections}
              </a>
            )}
            {settings?.instagram && (
              <a
                href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  void trackEvent({
                    restaurant_id: RESTAURANT_ID,
                    event_type: 'contact_click',
                    language,
                    metadata: { target: 'instagram' },
                  })
                }
                className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-brown shadow-xs"
              >
                <AtSign className="h-4 w-4" />
                Instagram
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-40 border-b border-border/80 bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6">
          <label className="relative block">
            <span className="sr-only">{t.search.placeholder}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brown/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search.placeholder}
              className="h-12 w-full rounded-2xl border border-border bg-white pl-11 pr-4 text-base shadow-xs outline-none focus:border-green focus:ring-2 focus:ring-green/20"
            />
          </label>
          <div
            ref={navRef}
            className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none"
            role="tablist"
            aria-label={t.nav.categories}
          >
            {filtered.map((c) => (
              <a
                key={c.id}
                href={`#cat-${c.slug}`}
                onClick={() => {
                  setActiveCat(c.slug)
                  void trackEvent({
                    restaurant_id: RESTAURANT_ID,
                    event_type: 'category_view',
                    category_id: c.id,
                    language,
                  })
                }}
                className={cn(
                  'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition',
                  activeCat === c.slug
                    ? 'is-selected bg-green text-white shadow-xs hover:text-white'
                    : 'bg-white text-brown ring-1 ring-border hover:text-brown',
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
          <div className="rounded-2xl border border-border bg-white p-6 text-center shadow-sm">
            <p className="text-burgundy">{t.common.error}</p>
            <p className="mt-1 text-sm text-brown/60">{error}</p>
            <button
              type="button"
              onClick={() => void reload()}
              className="mt-4 rounded-full bg-green px-5 py-2.5 text-white"
            >
              {t.common.retry}
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="rounded-2xl border border-border bg-white p-10 text-center shadow-sm">
            <p className="font-display text-2xl">{t.search.noResults}</p>
            <p className="mt-2 text-sm text-brown/60">{query}</p>
          </div>
        )}

        {!loading &&
          !error &&
          filtered.map((cat) => (
            <section key={cat.id} id={`cat-${cat.slug}`} className="mb-10 scroll-mt-40">
              <h2 className="font-display text-3xl text-green-dark">{cat.name}</h2>
              {cat.description && <p className="mt-1 text-sm text-brown/65">{cat.description}</p>}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {cat.dishes.map((dish) => (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    currency={currency}
                    onOpen={() => {
                      setSelected(dish)
                      void trackEvent({
                        restaurant_id: RESTAURANT_ID,
                        event_type: 'dish_view',
                        dish_id: dish.id,
                        language,
                      })
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
      </main>

      <footer className="border-t border-border bg-cream/70 px-4 py-10 safe-pb sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:justify-between">
          <div>
            <p className="font-display text-2xl text-green-dark">{restaurantName}</p>
            <p className="mt-1 text-sm text-brown/70">{settings?.subtitle}</p>
            <p className="mt-2 text-xs font-medium uppercase tracking-wider text-green">{t.footer.halal}</p>
          </div>
          <div className="flex flex-col gap-2 text-sm">
            {settings?.phone_primary && (
              <a
                href={phoneHref(settings.phone_primary)}
                className="inline-flex min-h-11 items-center gap-2 font-medium text-green-dark"
              >
                <Phone className="h-4 w-4" /> {settings.phone_primary}
              </a>
            )}
            {settings?.phone_secondary && (
              <a
                href={phoneHref(settings.phone_secondary)}
                className="inline-flex min-h-11 items-center gap-2 font-medium text-green-dark"
              >
                <Phone className="h-4 w-4" /> {settings.phone_secondary}
              </a>
            )}
            {settings?.instagram && (
              <a
                href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 font-medium text-green-dark"
              >
                <AtSign className="h-4 w-4" /> @{settings.instagram.replace('@', '')}
              </a>
            )}
            {fullAddress && (
              <a
                href={settings?.maps_url || `https://maps.google.com/?q=${encodeURIComponent(fullAddress)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 font-medium text-green-dark"
              >
                <MapPin className="h-4 w-4 shrink-0" /> {fullAddress}
              </a>
            )}
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-5xl text-center text-xs text-brown/45">
          © {new Date().getFullYear()} {restaurantName}. {t.footer.rights} {allDishes.length} dishes.
        </p>
      </footer>

      <DishModal dish={selected} currency={currency} onClose={() => setSelected(null)} />
    </div>
  )
}
