import { cn } from '@/lib/utils'

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold' | 'green'

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-cream text-brown-muted ring-border',
  success: 'bg-green-muted text-green-dark ring-green/15',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200/80',
  danger: 'bg-burgundy-muted text-burgundy ring-burgundy/15',
  info: 'bg-sky-50 text-sky-800 ring-sky-200/80',
  gold: 'bg-gold-muted text-brown ring-gold/25',
  green: 'bg-green text-white ring-green/20',
}

export function StatusBadge({
  children,
  tone = 'neutral',
  className,
  dot,
}: {
  children: React.ReactNode
  tone?: BadgeTone
  className?: string
  dot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 truncate rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-80" aria-hidden /> : null}
      {children}
    </span>
  )
}

export function FilterChip({
  active,
  children,
  onClick,
  className,
}: {
  active?: boolean
  children: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={!!active}
      className={cn(
        'inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green/30',
        active
          ? 'is-selected bg-green text-white shadow-xs hover:text-white'
          : 'bg-white text-brown ring-1 ring-border hover:bg-cream',
        className,
      )}
    >
      {children}
    </button>
  )
}
