import * as React from 'react'
import * as AvatarPrimitive from '@radix-ui/react-avatar'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Inbox,
  MinusCircle,
  Search,
} from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { cn, getInitials } from '@/lib/utils'
import { GlassCard } from './glass-surfaces'

/* ---------------- GlassBadge (Semantic State) ---------------- */
export type GlassBadgeTone = 'success' | 'warning' | 'destructive' | 'info' | 'neutral'

const TONE_STYLES: Record<GlassBadgeTone, string> = {
  success:
    'bg-[var(--success-surface)] text-[var(--success)] border-[var(--success-border)]',
  warning:
    'bg-[var(--warning-surface)] text-[var(--warning)] border-[var(--warning-border)]',
  destructive:
    'bg-[var(--destructive-surface)] text-[var(--destructive)] border-[var(--destructive-border)]',
  info: 'bg-[var(--info-surface)] text-[var(--info)] border-[var(--info-border)]',
  neutral:
    'bg-[var(--surface-subtle)] text-[var(--muted-foreground)] border-[var(--border-subtle)]',
}

const TONE_ICONS: Record<GlassBadgeTone, React.ComponentType<{ className?: string }>> = {
  success: CheckCircle2,
  warning: Clock,
  destructive: AlertCircle,
  info: CheckCircle2,
  neutral: MinusCircle,
}

export interface GlassBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: GlassBadgeTone
  showIcon?: boolean
  pulsing?: boolean
}

export function GlassBadge({
  tone = 'neutral',
  showIcon = true,
  pulsing = false,
  className,
  children,
  ...props
}: GlassBadgeProps) {
  const Icon = TONE_ICONS[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-medium',
        TONE_STYLES[tone],
        className,
      )}
      {...props}
    >
      {pulsing ? (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current animate-pulse" aria-hidden="true" />
      ) : showIcon ? (
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
    </span>
  )
}

/* ---------------- GlassAvatar ---------------- */
export interface GlassAvatarProps {
  src?: string
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const AVATAR_SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9.5 w-9.5 text-xs',
  lg: 'h-14 w-14 text-base',
}

export function GlassAvatar({ src, name, size = 'md', className }: GlassAvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--secondary)] font-medium text-[var(--secondary-foreground)]',
        AVATAR_SIZES[size],
        className,
      )}
    >
      {src ? (
        <AvatarPrimitive.Image
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : null}
      <AvatarPrimitive.Fallback className="flex h-full w-full items-center justify-center font-display font-semibold">
        {getInitials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  )
}

/* ---------------- GlassStatCard ---------------- */
export type GlassStatAccent = 'blue' | 'indigo' | 'emerald' | 'amber'

const STAT_ACCENTS: Record<GlassStatAccent, { iconText: string; stroke: string }> = {
  blue: {
    iconText: 'text-[#0071e3]',
    stroke: '#0071e3',
  },
  indigo: {
    iconText: 'text-[#5856d6]',
    stroke: '#6366f1',
  },
  emerald: {
    iconText: 'text-[#059669]',
    stroke: '#10b981',
  },
  amber: {
    iconText: 'text-[#d97706]',
    stroke: '#f59e0b',
  },
}

export interface GlassStatCardProps {
  title: string
  value: string | number
  subtitle?: string
  badge?: React.ReactNode
  icon: React.ReactNode
  sparkline: number[]
  sparklineId: string
  accent?: GlassStatAccent
  footer?: React.ReactNode
}

export function GlassStatCard({
  title,
  value,
  subtitle,
  badge,
  icon,
  sparkline,
  sparklineId,
  accent = 'blue',
  footer,
}: GlassStatCardProps) {
  const chartData = sparkline.map((val, index) => ({ index, value: val }))
  const accentStyle = STAT_ACCENTS[accent]
  const strokeColor = accentStyle.stroke

  return (
    <GlassCard interactive className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[13px] font-medium text-[var(--muted-foreground)]">{title}</p>
          <p className="font-display text-2xl font-semibold tracking-tight text-[var(--foreground)] tabular-nums sm:text-[1.75rem]">
            {value}
          </p>
        </div>
        <div
          className={cn(
            'glass-medallion flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
            accentStyle.iconText,
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>

      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0 space-y-1">
          {badge}
          {subtitle ? (
            <p className="text-[11px] text-[var(--muted-foreground)] truncate">{subtitle}</p>
          ) : null}
        </div>

        <div className="h-11 w-24 shrink-0" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 3, right: 2, bottom: 2, left: 2 }}>
              <defs>
                <linearGradient id={`spark-${sparklineId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.34} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2.2}
                fill={`url(#spark-${sparklineId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {footer ? (
        <div className="border-t border-[var(--border-subtle)] pt-3">{footer}</div>
      ) : null}
    </GlassCard>
  )
}

/* ---------------- GlassChart Container ---------------- */
export interface GlassChartProps {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export function GlassChart({ title, description, action, children, className }: GlassChartProps) {
  return (
    <GlassCard className={cn('flex flex-col gap-5', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-[var(--foreground)]">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{description}</p>
          ) : null}
        </div>
        {action ? <div className="flex items-center gap-2 shrink-0">{action}</div> : null}
      </div>
      <div className="w-full">{children}</div>
    </GlassCard>
  )
}

/* ---------------- GlassSearch ---------------- */
export interface GlassSearchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void
}

export function GlassSearch({ className, value, onClear, ...props }: GlassSearchProps) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search
        className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--muted-foreground)]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        className="glass-input h-9.5 w-full rounded-xl pl-9 pr-3 text-sm placeholder:text-[var(--subtle-foreground)]"
        {...props}
      />
      {value && onClear ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
        >
          Clear
        </button>
      ) : null}
    </div>
  )
}

/* ---------------- GlassEmptyState ---------------- */
export interface GlassEmptyStateProps {
  title: string
  description: string
  action?: React.ReactNode
  icon?: React.ReactNode
}

export function GlassEmptyState({ title, description, action, icon }: GlassEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--muted-foreground)]">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="mt-3.5 font-display text-base font-semibold text-[var(--foreground)]">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

/* ---------------- GlassSkeleton ---------------- */
export function GlassSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-[var(--surface-hover)]',
        className,
      )}
    />
  )
}
