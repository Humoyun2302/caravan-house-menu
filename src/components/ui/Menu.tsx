import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { IconButton } from './Button'

export type MenuItem = {
  label: string
  onClick: () => void
  icon?: ReactNode
  danger?: boolean
  disabled?: boolean
  separator?: boolean
}

export function DropdownMenu({
  items,
  label = 'Actions',
  align = 'right',
  trigger,
}: {
  items: MenuItem[]
  label?: string
  align?: 'left' | 'right'
  trigger?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative inline-flex" ref={rootRef}>
      {trigger ? (
        <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      ) : (
        <IconButton
          label={label}
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="bg-cream/70"
        >
          <MoreHorizontal className="h-4 w-4" />
        </IconButton>
      )}
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-40 mt-1 min-w-[11rem] overflow-hidden rounded-xl border border-border bg-white py-1 shadow-md',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((item, i) =>
            item.separator ? (
              <div key={`sep-${i}`} className="my-1 border-t border-border" />
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-cream disabled:opacity-40',
                  item.danger ? 'text-burgundy' : 'text-brown',
                )}
                onClick={() => {
                  setOpen(false)
                  item.onClick()
                }}
              >
                {item.icon}
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}

export function Tabs({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: string; label: string; badge?: string | number | null }[]
  value: string
  onChange: (id: string) => void
  className?: string
}) {
  return (
    <div
      className={cn('flex gap-1 overflow-x-auto rounded-xl bg-cream p-1 scrollbar-none', className)}
      role="tablist"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition',
            value === tab.id
              ? 'is-selected bg-green text-white shadow-xs hover:text-white'
              : 'text-brown-muted hover:bg-white/70 hover:text-brown',
          )}
        >
          {tab.label}
          {tab.badge != null && tab.badge !== '' ? (
            <span className="rounded-full bg-burgundy-muted px-1.5 text-[10px] font-semibold text-burgundy">
              {tab.badge}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  )
}
