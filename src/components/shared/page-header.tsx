import * as React from 'react'
import { cn } from '@/lib/utils'

export interface PageHeaderProps {
  title: string
  description?: string
  meta?: string
  badge?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  meta,
  badge,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        'glass-panel flex min-w-0 max-w-full overflow-x-clip flex-col gap-4 rounded-[24px] px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-5',
        className,
      )}
    >
      <div className="space-y-1 min-w-0 flex-1">
        {meta ? (
          <p className="text-xs font-medium text-[var(--muted-foreground)] break-words">{meta}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-xl font-semibold tracking-tight text-[var(--foreground)] break-words sm:text-[1.75rem]">
            {title}
          </h1>
          {badge}
        </div>
        {description ? (
          <p className="max-w-2xl text-sm text-[var(--muted-foreground)] break-words">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex max-w-full flex-wrap items-center gap-2 shrink-0">{actions}</div>
      ) : null}
    </div>
  )
}
