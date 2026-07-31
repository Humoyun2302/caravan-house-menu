import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3,
  FolderOpen,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Upload,
  UtensilsCrossed,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { LanguageSwitcher, useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { IconButton } from '@/components/ui'

const navItems = [
  { to: '/admin', end: true, icon: LayoutDashboard, labelKey: 'dashboard' as const },
  { to: '/admin/menu', end: false, icon: UtensilsCrossed, labelKey: 'menu' as const },
  { to: '/admin/categories', end: false, icon: FolderOpen, labelKey: 'categories' as const },
  { to: '/admin/media', end: false, icon: Image, labelKey: 'media' as const },
  { to: '/admin/reviews', end: false, icon: MessageSquare, labelKey: 'reviews' as const },
  { to: '/admin/analytics', end: false, icon: BarChart3, labelKey: 'analytics' as const },
  { to: '/admin/settings', end: false, icon: Settings, labelKey: 'settings' as const },
  { to: '/admin/import', end: false, icon: Upload, labelKey: 'import' as const },
  { to: '/admin/users', end: false, icon: Users, labelKey: 'users' as const },
]

function usePageTitle(pathname: string, labels: Record<string, string>) {
  if (pathname === '/admin' || pathname === '/admin/') return labels.dashboard
  const item = navItems.find((n) => n.to !== '/admin' && pathname.startsWith(n.to))
  return item ? labels[item.labelKey] : labels.panel
}

export default function AdminLayout() {
  const { signOut, profile } = useAuth()
  const { t } = useTranslation()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const pageTitle = usePageTitle(location.pathname, t.admin)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-white/10 px-4 py-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-heading text-2xl font-semibold leading-tight text-ivory">{t.brand}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.14em] text-gold/90">{t.admin.panel}</p>
          </div>
          <IconButton
            label={t.common.close}
            onClick={() => setOpen(false)}
            className="shrink-0 text-ivory/80 hover:bg-white/10 hover:text-ivory md:hidden"
          >
            <X className="h-5 w-5" />
          </IconButton>
        </div>
        {profile && (
          <div className="mt-4 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
            <p className="truncate text-sm font-medium text-ivory">{profile.full_name || profile.email}</p>
            <p className="mt-0.5 text-xs capitalize text-gold/80">{profile.role}</p>
          </div>
        )}
      </div>

      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3" aria-label="Admin">
        {navItems.map(({ to, end, icon: Icon, labelKey }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'is-selected bg-green text-white shadow-sm ring-1 ring-white/10 hover:text-white'
                  : 'text-ivory/85 hover:bg-white/10 hover:text-ivory',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
            <span className="truncate">{t.admin[labelKey]}</span>
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 space-y-3 border-t border-white/10 px-3 py-4 safe-pb">
        <LanguageSwitcher
          className="w-full justify-stretch [&>button]:flex-1 [&>button]:rounded-lg"
          variant="buttons"
          tone="dark"
        />
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ivory/85 transition-colors hover:bg-burgundy/40 hover:text-ivory"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.admin.logout}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen min-h-dvh bg-cream">
      <aside className="sticky top-0 hidden h-screen h-dvh w-64 shrink-0 flex-col bg-green-dark text-ivory md:flex">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            type="button"
            className="absolute inset-0 bg-brown/50 backdrop-blur-[3px]"
            aria-label={t.common.close}
            onClick={() => setOpen(false)}
          />
          <aside
            className="relative z-10 flex h-full max-h-dvh flex-col bg-green-dark text-ivory shadow-[var(--shadow-drawer)]"
            style={{ width: 'var(--drawer-w)' }}
          >
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-ivory/95 px-3 py-2.5 backdrop-blur-md safe-pt md:hidden">
          <button
            type="button"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white shadow-xs"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5 text-brown" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-lg leading-tight text-green-dark">{t.brand}</p>
            <p className="truncate text-xs text-brown-muted">{pageTitle}</p>
          </div>
        </header>
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 pb-[max(1.25rem,var(--safe-bottom))] sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
