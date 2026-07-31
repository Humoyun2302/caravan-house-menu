import { useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation, LanguageSwitcher } from '@/lib/i18n'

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
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_#FFF9EF,_#F7F1E6)] px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <p className="font-[family-name:var(--font-heading)] text-3xl text-[var(--color-brown)]">Caravan House</p>
            <p className="text-sm text-[var(--color-green)]">{t.admin.login}</p>
          </div>
          <LanguageSwitcher variant="buttons" />
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              className="h-12 w-full rounded-xl border border-[var(--color-brown)]/15 px-3 outline-none focus:ring-2 focus:ring-[var(--color-green)]/30"
              {...register('email')}
            />
            {errors.email && <p className="mt-1 text-sm text-[var(--color-burgundy)]">{errors.email.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="h-12 w-full rounded-xl border border-[var(--color-brown)]/15 px-3 outline-none focus:ring-2 focus:ring-[var(--color-green)]/30"
              {...register('password')}
            />
            {errors.password && <p className="mt-1 text-sm text-[var(--color-burgundy)]">{errors.password.message}</p>}
          </div>
          {error && <p className="rounded-xl bg-[var(--color-burgundy)]/10 px-3 py-2 text-sm text-[var(--color-burgundy)]">{error}</p>}
          {info && <p className="rounded-xl bg-[var(--color-green)]/10 px-3 py-2 text-sm text-[var(--color-green-dark)]">{info}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full rounded-xl bg-[var(--color-green)] font-semibold text-white disabled:opacity-60"
          >
            {submitting ? t.common.loading : t.admin.login}
          </button>
          <button type="button" onClick={() => void onReset()} className="w-full text-sm text-[var(--color-brown)]/70 underline">
            Reset password
          </button>
        </form>
        <Link to="/" className="mt-6 block text-center text-sm text-[var(--color-green)]">
          ← Public menu
        </Link>
      </div>
    </div>
  )
}
