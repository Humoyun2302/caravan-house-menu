import { useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation, LanguageSwitcher } from '@/lib/i18n'
import { Button, FormField, Input } from '@/components/ui'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

type FormValues = z.infer<typeof schema>

export default function AdminLoginPage() {
  const { t } = useTranslation()
  const { session, loading, signIn, resetPassword } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  if (!loading && session) return <Navigate to="/admin" replace />

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true)
    setError(null)
    setInfo(null)
    const result = await signIn(values.email, values.password)
    if (result.error) setError(result.error)
    setSubmitting(false)
  })

  const onReset = async () => {
    const email = getValues('email')
    if (!email) {
      setError('Enter your email first')
      return
    }
    setSubmitting(true)
    const result = await resetPassword(email)
    setSubmitting(false)
    if (result.error) setError(result.error)
    else setInfo('Password reset email sent if the account exists.')
  }

  return (
    <div className="relative flex min-h-screen min-h-dvh items-center justify-center overflow-hidden bg-cream px-4 py-10">
      <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-green/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brown-muted transition hover:text-green"
          >
            <ArrowLeft className="h-4 w-4" />
            Public menu
          </Link>
          <LanguageSwitcher variant="buttons" className="rounded-xl bg-white/80 p-1 shadow-xs ring-1 ring-border" />
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-lg sm:p-8">
          <div className="mb-6 text-center sm:text-left">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-dark text-ivory shadow-md sm:mx-0">
              <span className="font-heading text-2xl font-semibold">CH</span>
            </div>
            <h1 className="font-heading text-3xl text-green-dark">{t.brand}</h1>
            <p className="mt-1 text-sm text-brown-muted">{t.admin.welcome} — {t.admin.login}</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <FormField label={t.admin.email} htmlFor="email" required error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                {...register('email')}
              />
            </FormField>

            <FormField label={t.admin.password} htmlFor="password" required error={errors.password?.message}>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="pr-12"
                  {...register('password')}
                />
                <button
                  type="button"
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-brown-muted hover:bg-cream hover:text-brown"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            {error && (
              <p className="rounded-xl border border-burgundy/15 bg-burgundy-muted px-3 py-2.5 text-sm text-burgundy" role="alert">
                {error}
              </p>
            )}
            {info && (
              <p className="rounded-xl border border-green/15 bg-green-muted px-3 py-2.5 text-sm text-green-dark" role="status">
                {info}
              </p>
            )}

            <Button type="submit" className="w-full" size="lg" loading={submitting}>
              {t.admin.signIn}
            </Button>

            <button
              type="button"
              onClick={() => void onReset()}
              className="w-full text-center text-sm font-medium text-brown-muted transition hover:text-green"
            >
              {t.admin.forgotPassword}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
