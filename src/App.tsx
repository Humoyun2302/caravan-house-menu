import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from '@/components/admin/AdminLayout'
import ProtectedRoute from '@/components/admin/ProtectedRoute'
import { useTranslation } from '@/lib/i18n'
import AdminLoginPage from '@/pages/admin/AdminLoginPage'
import AnalyticsPage from '@/pages/admin/AnalyticsPage'
import CategoriesPage from '@/pages/admin/CategoriesPage'
import DashboardPage from '@/pages/admin/DashboardPage'
import ImportPage from '@/pages/admin/ImportPage'
import MediaPage from '@/pages/admin/MediaPage'
import MenuPage from '@/pages/admin/MenuPage'
import ReviewsPage from '@/pages/admin/ReviewsPage'
import SettingsPage from '@/pages/admin/SettingsPage'
import UsersPage from '@/pages/admin/UsersPage'

const PublicMenuPage = lazy(() => import('@/pages/PublicMenuPage'))

function PageLoader() {
  const { t } = useTranslation()

  return (
    <main className="flex min-h-screen min-h-dvh items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-pulse rounded-2xl bg-green/20" />
        <p className="font-body text-sm text-brown-muted">{t.common.loading}</p>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/"
          element={
            <Suspense fallback={<PageLoader />}>
              <PublicMenuPage />
            </Suspense>
          }
        />

        <Route path="/admin/login" element={<AdminLoginPage />} />

        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="media" element={<MediaPage />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="import" element={<ImportPage />} />
            <Route path="users" element={<UsersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
