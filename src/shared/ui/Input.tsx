import { type InputHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/shared/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-[11px] font-semibold uppercase tracking-widest text-brand-gray-light mb-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={cn(
            /* text-base (16px): iOS Safari zooms focused inputs if font-size < 16px */
            'w-full min-h-11 bg-transparent border border-brand-border px-4 py-3 text-brand-white text-base',
            'placeholder:text-brand-gray focus:outline-none focus:border-brand-gold focus-visible:ring-2 focus-visible:ring-brand-gold/30 transition-colors',
            error && 'border-brand-danger',
            className
          )}
          {...props}
        />
        {error && (
          <p className="mt-1 text-xs text-brand-danger">{error}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
