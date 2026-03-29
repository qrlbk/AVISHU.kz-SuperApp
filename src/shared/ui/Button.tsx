import { type ButtonHTMLAttributes } from 'react'
import { cn } from '@/shared/utils'

type ButtonVariant = 'primary' | 'secondary' | 'outlineGold' | 'danger' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  isLoading?: boolean
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-white text-brand-black hover:bg-brand-ivory active:bg-brand-gold-light',
  secondary:
    'border border-brand-border text-brand-white hover:bg-brand-surface active:bg-brand-border',
  outlineGold:
    'border border-brand-gold/55 text-brand-gold hover:bg-brand-gold/10 active:bg-brand-gold/15',
  danger:
    'bg-brand-danger text-white hover:bg-red-700 active:bg-red-800',
  ghost:
    'text-brand-gray-light hover:text-brand-white hover:bg-brand-surface',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-xs min-h-11',
  md: 'px-6 py-3 text-sm min-h-11',
  lg: 'px-8 py-4 text-base min-h-12',
  xl: 'px-10 py-5 text-lg min-h-14',
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  isLoading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-medium uppercase tracking-widest transition-all duration-200 motion-safe:active:scale-[0.98] will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-black',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        (disabled || isLoading) && 'opacity-50 cursor-not-allowed',
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin motion-reduce:animate-none mr-2" />
      ) : null}
      {children}
    </button>
  )
}
