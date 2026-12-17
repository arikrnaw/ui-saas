import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const GlassDrawer = DialogPrimitive.Root
export const GlassDrawerTrigger = DialogPrimitive.Trigger
export const GlassDrawerClose = DialogPrimitive.Close

const SIZE_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
  xl: 'max-w-2xl',
} as const

export interface GlassDrawerContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  side?: 'right' | 'left'
  size?: keyof typeof SIZE_CLASSES
  hideClose?: boolean
}

export const GlassDrawerContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  GlassDrawerContentProps
>(({ className, children, side = 'right', size = 'lg', hideClose = false, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[4px] transition-opacity duration-200" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'glass-overlay fixed top-3 bottom-3 z-50 flex w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-[26px] text-[var(--foreground)] focus:outline-none',
        SIZE_CLASSES[size],
        side === 'right' ? 'right-3' : 'left-3',
        className,
      )}
      {...props}
    >
      {children}
      {!hideClose && (
        <DialogPrimitive.Close
          aria-label="Close drawer"
          className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
GlassDrawerContent.displayName = 'GlassDrawerContent'

export function GlassDrawerHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col space-y-1 border-b border-[var(--border-subtle)] px-6 py-5 pr-12',
        className,
      )}
      {...props}
    />
  )
}

export const GlassDrawerTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      'font-display text-lg font-semibold tracking-tight text-[var(--foreground)]',
      className,
    )}
    {...props}
  />
))
GlassDrawerTitle.displayName = 'GlassDrawerTitle'

export const GlassDrawerDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm text-[var(--muted-foreground)]', className)}
    {...props}
  />
))
GlassDrawerDescription.displayName = 'GlassDrawerDescription'

export function GlassDrawerBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex-1 overflow-y-auto px-6 py-5', className)} {...props} />
}

export function GlassDrawerFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col-reverse gap-2 border-t border-[var(--border-subtle)] px-6 py-4 sm:flex-row sm:justify-end',
        className,
      )}
      {...props}
    />
  )
}
