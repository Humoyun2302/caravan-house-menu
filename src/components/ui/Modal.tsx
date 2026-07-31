import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { IconButton } from './Button'

function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [locked])
}

function useEscape(onClose?: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled || !onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, enabled])
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  mobileSheet = true,
}: {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  mobileSheet?: boolean
}) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  useBodyScrollLock(open)
  useEscape(onClose, open)

  useEffect(() => {
    if (open) closeRef.current?.focus()
  }, [open])

  if (!open) return null

  const maxW =
    size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : size === 'xl' ? 'max-w-5xl' : 'max-w-2xl'

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex justify-center',
        mobileSheet ? 'items-end sm:items-center sm:p-4' : 'items-center p-4',
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
    >
      <button
        type="button"
        className="absolute inset-0 bg-brown/40 backdrop-blur-[2px]"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative z-10 flex w-full flex-col bg-white shadow-lg',
          mobileSheet
            ? 'max-h-[min(92dvh,920px)] rounded-t-3xl sm:rounded-2xl'
            : 'max-h-[min(90dvh,920px)] rounded-2xl',
          maxW,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="min-w-0 pr-2">
            {title ? (
              <h2 id={titleId} className="font-heading text-2xl text-green-dark">
                {title}
              </h2>
            ) : null}
            {description ? <p className="mt-0.5 text-sm text-brown-muted">{description}</p> : null}
          </div>
          <IconButton ref={closeRef} label="Close" onClick={onClose} className="shrink-0 bg-cream/80">
            <X className="h-5 w-5" />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
        {footer ? (
          <div className="safe-pb flex flex-wrap items-center justify-end gap-2 border-t border-border bg-cream/40 px-4 py-3 sm:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger,
  loading,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  loading?: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-medium text-brown hover:bg-cream"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={cn(
              'inline-flex h-11 items-center rounded-xl px-4 text-sm font-medium text-white hover:text-white disabled:opacity-55',
              danger ? 'bg-burgundy hover:bg-burgundy/90' : 'bg-green hover:bg-green-dark',
            )}
          >
            {loading ? '…' : confirmLabel}
          </button>
        </>
      }
    >
      {null}
    </Modal>
  )
}
