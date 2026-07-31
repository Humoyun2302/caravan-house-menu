import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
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

export default function AdminLayout() {
  const { signOut, profile } = useAuth()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  const sidebar = (
    <>
      <div className="border-b border-ivory/10 px-5 py-6">
        <p className="font-heading text-2xl font-semibold">{t.brand}</p>
        <p className="mt-1 text-sm text-ivory/70">{t.admin.panel}</p>
        {profile && (
          <p className="mt-3 text-xs text-gold">
            {profile.full_name || profile.email} · {profile.role}
          </p>
        )}
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map(({ to, end, icon: Icon, labelKey }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive ? 'bg-green text-ivory' : 'text-ivory/80 hover:bg-ivory/10 hover:text-ivory',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t.admin[labelKey]}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-3 border-t border-ivory/10 px-4 py-4">
        <LanguageSwitcher className="w-full" variant="buttons" />
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-ivory/80 transition-colors hover:bg-burgundy/30 hover:text-ivory"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.admin.logout}
        </button>
      </div>
    </>
  )

  return (
    <div className="flex min-h-screen bg-cream">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-green/10 bg-green-dark text-ivory md:flex">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="relative z-10 flex h-full w-72 flex-col bg-green-dark text-ivory shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-brown/10 bg-ivory px-4 py-3 md:hidden">
          <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow" onClick={() => setOpen(true)} aria-label="Open menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <p className="font-heading text-xl">{t.brand}</p>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
