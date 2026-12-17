import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, interactive = false, padding = 'md', ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'glass-card min-w-0 max-w-full overflow-x-clip rounded-[24px]',
        interactive && 'glass-card-interactive',
        padding === 'sm' && 'p-4',
        padding === 'md' && 'p-5',
        padding === 'lg' && 'p-6',
        className,
      )}
      {...props}
    />
  ),
)
GlassCard.displayName = 'GlassCard'

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

export const GlassPanel = React.forwardRef<HTMLDivElement, GlassPanelProps>(
  ({ className, padding = 'none', ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'glass-panel min-w-0 max-w-full overflow-x-clip rounded-[24px]',
        padding === 'sm' && 'p-4',
        padding === 'md' && 'p-5',
        padding === 'lg' && 'p-6',
        className,
      )}
      {...props}
    />
  ),
)
GlassPanel.displayName = 'GlassPanel'

const glassButtonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-full text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985] cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'glass-button-primary',
        glass: 'glass-button-surface text-[var(--foreground)]',
        ghost:
          'bg-transparent text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]',
        destructive:
          'bg-[var(--destructive)] text-white border border-[var(--destructive)] hover:brightness-105 shadow-sm',
        outline:
          'border border-[var(--border-strong)] bg-transparent text-[var(--foreground)] hover:bg-[var(--surface-hover)]',
      },
      size: {
        sm: 'h-8 px-3.5 text-xs rounded-full',
        md: 'h-9.5 px-4.5 text-sm',
        lg: 'h-11 px-5.5 text-sm',
        icon: 'h-9.5 w-9.5 p-0 rounded-full',
        'icon-sm': 'h-8 w-8 p-0 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'glass',
      size: 'md',
    },
  },
)

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  asChild?: boolean
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        className={cn(glassButtonVariants({ variant, size }), className)}
        {...props}
      />
    )
  },
)
GlassButton.displayName = 'GlassButton'

export interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: React.ReactNode
}

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
  ({ className, leadingIcon, ...props }, ref) => {
    if (leadingIcon) {
      return (
        <div className="relative flex items-center w-full">
          <span className="pointer-events-none absolute left-3 text-[var(--muted-foreground)]">
            {leadingIcon}
          </span>
          <input
            ref={ref}
            className={cn(
              'glass-input h-9.5 w-full rounded-xl pl-9 pr-3.5 text-sm placeholder:text-[var(--subtle-foreground)] disabled:cursor-not-allowed disabled:opacity-50',
              className,
            )}
            {...props}
          />
        </div>
      )
    }

    return (
      <input
        ref={ref}
        className={cn(
          'glass-input h-9.5 w-full rounded-xl px-3.5 text-sm placeholder:text-[var(--subtle-foreground)] disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
    )
  },
)
GlassInput.displayName = 'GlassInput'

export const GlassTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'glass-input min-h-[88px] w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-[var(--subtle-foreground)] disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
))
GlassTextarea.displayName = 'GlassTextarea'
