import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const labelClass = 'mb-1.5 block text-sm font-medium text-brown'

export const helperClass = 'mt-1.5 text-xs text-brown-muted'

export const errorClass = 'mt-1.5 text-xs font-medium text-burgundy'

export const inputClass =
  'h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-brown shadow-xs outline-none transition placeholder:text-brown/35 focus:border-green/40 focus:ring-2 focus:ring-green/15 disabled:cursor-not-allowed disabled:bg-cream/60 disabled:opacity-70'

export const selectClass = inputClass

export const textareaClass =
  'min-h-24 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-brown shadow-xs outline-none transition placeholder:text-brown/35 focus:border-green/40 focus:ring-2 focus:ring-green/15 disabled:cursor-not-allowed disabled:bg-cream/60 disabled:opacity-70'

export const cardClass = 'rounded-2xl border border-border bg-white shadow-sm'

export function FieldLabel({
  htmlFor,
  children,
  required,
}: {
  htmlFor?: string
  children: ReactNode
  required?: boolean
}) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {children}
      {required ? <span className="ml-0.5 text-burgundy" aria-hidden>*</span> : null}
    </label>
  )
}

export function SectionCard({
  children,
  className,
  title,
  description,
  action,
}: {
  children: ReactNode
  className?: string
  title?: string
  description?: string
  action?: ReactNode
}) {
  return (
    <section className={cn(cardClass, className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title ? <h2 className="font-heading text-xl text-green-dark">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-sm text-brown-muted">{description}</p> : null}
          </div>
          {action}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

export { cn }
