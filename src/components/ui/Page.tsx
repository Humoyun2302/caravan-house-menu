import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="font-heading text-3xl tracking-tight text-green-dark sm:text-[2rem]">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm text-brown-muted sm:text-[15px]">{subtitle}</p> : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>
      ) : null}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center shadow-xs',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-green">
        {icon || <Inbox className="h-5 w-5" />}
      </div>
      <p className="font-heading text-xl text-green-dark">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-brown-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function LoadingSkeleton({
  rows = 4,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div className={cn('space-y-3', className)} aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-border bg-white p-4">
          <div className="flex gap-3">
            <div className="h-14 w-14 shrink-0 rounded-xl bg-cream" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-3.5 w-2/3 rounded bg-cream" />
              <div className="h-3 w-1/2 rounded bg-cream" />
              <div className="h-3 w-1/3 rounded bg-cream" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  className,
}: {
  label: string
  value: string | number
  icon?: ReactNode
  hint?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-white p-4 shadow-sm transition hover:shadow-md',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-brown-muted">{label}</p>
        {icon ? (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-muted text-green">
            {icon}
          </div>
        ) : null}
      </div>
      <p className="mt-2 font-heading text-3xl font-semibold text-green-dark">{value}</p>
      {hint ? <p className="mt-1 text-xs text-brown-muted">{hint}</p> : null}
    </div>
  )
}

export function MobileEntityCard({
  children,
  className,
  onClick,
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
}) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'w-full rounded-2xl border border-border bg-white p-3.5 text-left shadow-sm transition active:scale-[0.99] active:bg-cream/40',
        className,
      )}
    >
      {children}
    </Comp>
  )
}

export { Button }
