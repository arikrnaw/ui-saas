import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import * as SelectPrimitive from '@radix-ui/react-select'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { Check, ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'

/* ---------------- GlassDialog ---------------- */
export const GlassDialog = DialogPrimitive.Root
export const GlassDialogTrigger = DialogPrimitive.Trigger
export const GlassDialogClose = DialogPrimitive.Close

export const GlassDialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    hideClose?: boolean
  }
>(({ className, children, hideClose = false, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[4px] transition-opacity duration-200" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'glass-overlay fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl p-6 text-[var(--foreground)] focus:outline-none max-h-[90vh] overflow-y-auto',
        className,
      )}
      {...props}
    >
      {children}
      {!hideClose && (
        <DialogPrimitive.Close
          aria-label="Close dialog"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
GlassDialogContent.displayName = 'GlassDialogContent'

export function GlassDialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col space-y-1.5 pr-7', className)} {...props} />
}

export const GlassDialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('font-display text-lg font-semibold tracking-tight text-[var(--foreground)]', className)}
    {...props}
  />
))
GlassDialogTitle.displayName = 'GlassDialogTitle'

export const GlassDialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm text-[var(--muted-foreground)]', className)}
    {...props}
  />
))
GlassDialogDescription.displayName = 'GlassDialogDescription'

export function GlassDialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  )
}

/* ---------------- GlassDropdown ---------------- */
export const GlassDropdown = DropdownMenuPrimitive.Root
export const GlassDropdownTrigger = DropdownMenuPrimitive.Trigger

export const GlassDropdownContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 8, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        'glass-overlay z-50 min-w-[11rem] overflow-hidden rounded-xl p-1.5 text-[var(--foreground)]',
        className,
      )}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
))
GlassDropdownContent.displayName = 'GlassDropdownContent'

export const GlassDropdownItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & { destructive?: boolean }
>(({ className, destructive, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors focus:bg-[var(--surface-hover)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      destructive
        ? 'text-[var(--destructive)] focus:bg-[var(--destructive-surface)]'
        : 'text-[var(--foreground)]',
      className,
    )}
    {...props}
  />
))
GlassDropdownItem.displayName = 'GlassDropdownItem'

export const GlassDropdownLabel = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn('px-2.5 py-1.5 text-xs font-medium text-[var(--muted-foreground)]', className)}
    {...props}
  />
))
GlassDropdownLabel.displayName = 'GlassDropdownLabel'

export const GlassDropdownSeparator = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn('my-1 h-px bg-[var(--border-subtle)]', className)}
    {...props}
  />
))
GlassDropdownSeparator.displayName = 'GlassDropdownSeparator'

/* ---------------- GlassPopover ---------------- */
export const GlassPopover = PopoverPrimitive.Root
export const GlassPopoverTrigger = PopoverPrimitive.Trigger

export const GlassPopoverContent = React.forwardRef<
  React.ComponentRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = 'end', sideOffset = 8, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        'glass-overlay z-50 w-80 rounded-2xl p-4 text-[var(--foreground)] outline-none',
        className,
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
))
GlassPopoverContent.displayName = 'GlassPopoverContent'

/* ---------------- GlassSelect ---------------- */
export const GlassSelect = SelectPrimitive.Root
export const GlassSelectValue = SelectPrimitive.Value

export const GlassSelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      'glass-input flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-sm text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] disabled:cursor-not-allowed disabled:opacity-50 [&>span]:truncate cursor-pointer',
      className,
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
))
GlassSelectTrigger.displayName = 'GlassSelectTrigger'

export const GlassSelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = 'popper', ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      position={position}
      sideOffset={6}
      className={cn(
        'glass-overlay relative z-50 max-h-72 min-w-[8rem] overflow-hidden rounded-xl p-1 text-[var(--foreground)]',
        position === 'popper' && 'w-[var(--radix-select-trigger-width)]',
        className,
      )}
      {...props}
    >
      <SelectPrimitive.Viewport className="p-0.5">{children}</SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
))
GlassSelectContent.displayName = 'GlassSelectContent'

export const GlassSelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex w-full cursor-pointer select-none items-center rounded-lg py-2 pl-8 pr-3 text-sm outline-none transition-colors focus:bg-[var(--surface-hover)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className,
    )}
    {...props}
  >
    <span className="absolute left-2.5 flex h-4 w-4 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-3.5 w-3.5 text-[var(--primary)]" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
GlassSelectItem.displayName = 'GlassSelectItem'

/* ---------------- GlassTabs ---------------- */
export const GlassTabs = TabsPrimitive.Root

export const GlassTabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'glass-panel inline-flex flex-wrap items-center gap-1 rounded-xl p-1',
      className,
    )}
    {...props}
  />
))
GlassTabsList.displayName = 'GlassTabsList'

export const GlassTabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium text-[var(--muted-foreground)] transition-all duration-150 hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] data-[state=active]:bg-[var(--surface-solid)] data-[state=active]:text-[var(--foreground)] data-[state=active]:shadow-sm cursor-pointer',
      className,
    )}
    {...props}
  />
))
GlassTabsTrigger.displayName = 'GlassTabsTrigger'

export const GlassTabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn('mt-5 focus-visible:outline-none', className)}
    {...props}
  />
))
GlassTabsContent.displayName = 'GlassTabsContent'

/* ---------------- GlassTooltip ---------------- */
export const GlassTooltipProvider = TooltipPrimitive.Provider
export const GlassTooltip = TooltipPrimitive.Root
export const GlassTooltipTrigger = TooltipPrimitive.Trigger

export const GlassTooltipContent = React.forwardRef<
  React.ComponentRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 8, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        'glass-overlay z-50 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)]',
        className,
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
))
GlassTooltipContent.displayName = 'GlassTooltipContent'
