import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'gold'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-green text-white shadow-xs hover:bg-green-dark hover:text-white active:bg-green-dark focus-visible:ring-green/30',
  secondary:
    'bg-white text-brown border border-border shadow-xs hover:bg-cream active:bg-cream-dark focus-visible:ring-green/20',
  outline:
    'bg-transparent text-green border border-green/25 hover:bg-green-muted active:bg-green-muted focus-visible:ring-green/20',
  ghost:
    'bg-transparent text-brown hover:bg-cream active:bg-cream-dark focus-visible:ring-green/15',
  danger:
    'bg-burgundy text-white shadow-xs hover:bg-burgundy/90 active:bg-burgundy focus-visible:ring-burgundy/30',
  gold:
    'bg-gold-muted text-brown border border-gold/30 hover:bg-gold/20 active:bg-gold/25 focus-visible:ring-gold/30',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-sm',
  md: 'h-11 gap-2 rounded-xl px-4 text-sm font-medium',
  lg: 'h-12 gap-2 rounded-xl px-5 text-base font-medium',
  icon: 'h-11 w-11 rounded-xl p-0',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  asChild?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading,
      disabled,
      leftIcon,
      rightIcon,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex shrink-0 items-center justify-center whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-cream disabled:pointer-events-none disabled:opacity-55',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : leftIcon}
        {children}
        {!loading && rightIcon}
      </button>
    )
  },
)

Button.displayName = 'Button'

export const IconButton = forwardRef<HTMLButtonElement, ButtonProps & { label: string }>(
  ({ label, className, variant = 'ghost', size = 'icon', ...props }, ref) => (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      aria-label={label}
      title={label}
      className={cn('text-brown-muted hover:text-brown', className)}
      {...props}
    />
  ),
)
IconButton.displayName = 'IconButton'
