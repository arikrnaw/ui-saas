import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GitBranch, Play, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { migrationsApi, servicesApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassCard, GlassPanel } from '@/components/glass/glass-surfaces'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogHeader,
  GlassDialogTitle,
  GlassSelect,
  GlassSelectContent,
  GlassSelectItem,
  GlassSelectTrigger,
  GlassSelectValue,
} from '@/components/glass/glass-overlays'
import { GlassBadge, GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'

export function MigrationsPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [open, setOpen] = useState(false)
  const [serviceCode, setServiceCode] = useState('')

  const statusQ = useQuery({
    queryKey: ['migrations-status'],
    queryFn: () => migrationsApi.status(),
  })
  const rolloutsQ = useQuery({
    queryKey: ['migrations-rollouts'],
    queryFn: () => migrationsApi.rollouts(),
  })
  const servicesQ = useQuery({ queryKey: ['services'], queryFn: () => servicesApi.list() })

  const services = servicesQ.data?.data || []
  const statusItems = statusQ.data?.services || []
  const rollouts = rolloutsQ.data?.data || []

  const rolloutMut = useMutation({
    mutationFn: () =>
      migrationsApi.rollout({
        service_code: serviceCode || services[0]?.code,
        target: 'latest',
      }),
    onSuccess: () => {
      toast.success('Rollout migrasi dimulai')
      qc.invalidateQueries({ queryKey: ['migrations-rollouts'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const retryMut = useMutation({
    mutationFn: (id: string) => migrationsApi.retryFailed(id),
    onSuccess: () => {
      toast.success('Retry tenant yang gagal dimulai')
      qc.invalidateQueries({ queryKey: ['migrations-rollouts'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Siklus Schema Database', 'Database Schema Lifecycle')}
        title={tx('Migrasi Schema & Rollout', 'Schema Migrations & Rollouts')}
        description={tx(
          'Pantau versi schema aktif dan jalankan rollout migrasi database ke semua tenant per layanan api-kind-saas.',
          'Monitor active schema versions and roll out database migrations to all tenants per api-kind-saas service.',
        )}
        actions={
          <GlassButton variant="primary" onClick={() => setOpen(true)}>
            <Play className="h-4 w-4" /> {tx('Jalankan Rollout', 'Start Rollout')}
          </GlassButton>
        }
      />

      {statusQ.isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <GlassSkeleton className="h-32 w-full rounded-[24px]" />
          <GlassSkeleton className="h-32 w-full rounded-[24px]" />
        </div>
      )}

      {statusItems.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {statusItems.map((item) => (
            <GlassCard key={item.service.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-sm font-semibold text-[var(--foreground)]">
                  {item.service.name}{' '}
                  <span className="font-mono text-xs font-normal text-[var(--muted-foreground)]">
                    ({item.service.code})
                  </span>
                </div>
                <GlassBadge
                  tone={item.service_api?.latest_version ? 'info' : 'warning'}
                  showIcon={false}
                  className="font-mono"
                >
                  {item.service_api?.latest_version || 'unreachable'}
                </GlassBadge>
              </div>
              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--muted-foreground)]">
                {item.tenants_by_schema_version.length === 0 && (
                  <div>Belum ada tenant aktif.</div>
                )}
                {item.tenants_by_schema_version.map((v) => (
                  <div
                    key={String(v.schema_version)}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="font-mono text-[var(--foreground)]">
                      {v.schema_version || 'unversioned'}
                    </span>
                    <strong className="font-semibold text-[var(--foreground)] tabular-nums">
                      {v.tenants} DB
                    </strong>
                  </div>
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassPanel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="px-5 py-3.5">Service</th>
                <th className="px-4 py-3.5">Target Version</th>
                <th className="px-4 py-3.5">Progress</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Waktu</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rolloutsQ.isLoading && (
                <tr>
                  <td colSpan={6} className="p-5">
                    <GlassSkeleton className="h-12 w-full" />
                  </td>
                </tr>
              )}

              {!rolloutsQ.isLoading && rollouts.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6">
                    <GlassEmptyState
                      title="Belum ada riwayat rollout"
                      description="Jalankan rollout migrasi untuk memperbarui schema database seluruh tenant pada service tertentu."
                      icon={<GitBranch className="h-5 w-5" />}
                      action={
                        <GlassButton size="sm" variant="primary" onClick={() => setOpen(true)}>
                          <Play className="h-3.5 w-3.5" /> Jalankan Rollout
                        </GlassButton>
                      }
                    />
                  </td>
                </tr>
              )}

              {rollouts.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                  <td className="density-cell px-5 py-3.5 font-mono text-xs font-semibold text-[var(--foreground)]">
                    {r.service_code}
                  </td>
                  <td className="density-cell px-4 py-3.5 font-mono text-xs text-[var(--primary)]">
                    {r.target_version}
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    <span className="font-semibold text-[var(--success)]">{r.success_count} ok</span>{' '}
                    /{' '}
                    <span
                      className={
                        r.failed_count > 0
                          ? 'font-semibold text-[var(--destructive)]'
                          : ''
                      }
                    >
                      {r.failed_count} fail
                    </span>{' '}
                    / {r.total_tenants} total
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatDate(r.created_at)}
                  </td>
                  <td className="density-cell px-5 py-3.5 text-right">
                    {r.failed_count > 0 && (
                      <GlassButton
                        size="sm"
                        variant="glass"
                        disabled={retryMut.isPending}
                        onClick={() => retryMut.mutate(r.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Retry Failed
                      </GlassButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Rollout Migrasi ke Semua Tenant</GlassDialogTitle>
            <GlassDialogDescription>
              Pilih service untuk menjalankan migrasi versi schema terbaru ke seluruh tenant aktif.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              rolloutMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="mig-service">Pilih Service</Label>
              <GlassSelect
                value={serviceCode || services[0]?.code || ''}
                onValueChange={setServiceCode}
              >
                <GlassSelectTrigger id="mig-service">
                  <GlassSelectValue placeholder="Pilih service..." />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  {services.map((s) => (
                    <GlassSelectItem key={s.id} value={s.code}>
                      {s.name} ({s.code})
                    </GlassSelectItem>
                  ))}
                </GlassSelectContent>
              </GlassSelect>
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={rolloutMut.isPending}>
                Mulai Rollout Latest
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}
