import { GlassBadge, type GlassBadgeTone } from '@/components/glass/glass-data-display'

const STATUS_TONE_MAP: Record<string, GlassBadgeTone> = {
  active: 'success',
  success: 'success',
  completed: 'success',
  trial: 'info',
  queued: 'info',
  migrating: 'info',
  info: 'info',
  running: 'warning',
  provisioning: 'warning',
  rolling_back: 'warning',
  maintenance: 'warning',
  suspended: 'warning',
  full: 'warning',
  failed: 'destructive',
  provisioning_failed: 'destructive',
  rollback_failed: 'destructive',
  completed_with_errors: 'destructive',
  deprovisioning: 'destructive',
  rolled_back: 'neutral',
  deleted: 'neutral',
  disabled: 'neutral',
  pending: 'neutral',
  skipped: 'neutral',
}

const PULSING_STATUSES = new Set([
  'running',
  'queued',
  'provisioning',
  'migrating',
  'deprovisioning',
  'rolling_back',
])

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string
  label?: string
  className?: string
}) {
  const key = (status || '').toLowerCase()
  const tone = STATUS_TONE_MAP[key] ?? 'neutral'
  const pulsing = PULSING_STATUSES.has(key)

  return (
    <GlassBadge tone={tone} pulsing={pulsing} className={className}>
      {label ?? status.replace(/_/g, ' ')}
    </GlassBadge>
  )
}
