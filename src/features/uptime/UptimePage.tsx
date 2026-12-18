import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Globe,
  HardDrive,
  HeartPulse,
  Loader2,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { servicesApi, uptimeApi, type UptimeMonitorItem, type UptimeTargetType } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassSkeleton, type GlassBadgeTone } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

function statusTone(status: string): GlassBadgeTone {
  if (status === 'up') return 'success'
  if (status === 'degraded') return 'warning'
  if (status === 'down') return 'destructive'
  return 'neutral'
}

function statusLabel(status: string): string {
  if (status === 'up') return 'Sehat'
  if (status === 'degraded') return 'Peringatan'
  if (status === 'down') return 'Down'
  return 'Belum Dicek'
}

function typeMeta(type: UptimeTargetType) {
  if (type === 'postgres') return { label: 'PostgreSQL', icon: Database }
  if (type === 'disk') return { label: 'Disk VPS', icon: HardDrive }
  if (type === 'ssl') return { label: 'SSL Cert', icon: ShieldCheck }
  if (type === 'service_internal') return { label: 'Service + WAHA + S3', icon: Server }
  return { label: 'HTTP/HTTPS', icon: Globe }
}

function formatWib(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return `${new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))} WIB`
  } catch {
    return iso
  }
}

export function UptimePage() {
  const qc = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const canWrite = user?.role === 'superadmin' || user?.role === 'operator'

  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [targetType, setTargetType] = useState<UptimeTargetType>('http')
  const [targetUrl, setTargetUrl] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [diskThreshold, setDiskThreshold] = useState(85)
  const [sslWarnDays, setSslWarnDays] = useState(14)

  const uptimeQuery = useQuery({
    queryKey: ['uptime', 'monitors'],
    queryFn: () => uptimeApi.list(),
    refetchInterval: 30_000,
  })

  const incidentsQuery = useQuery({
    queryKey: ['uptime', 'incidents'],
    queryFn: () => uptimeApi.incidents(30),
    refetchInterval: 30_000,
  })

  const servicesQuery = useQuery({
    queryKey: ['services'],
    queryFn: () => servicesApi.list(),
    enabled: showAdd,
  })

  const checkAllMut = useMutation({
    mutationFn: () => uptimeApi.checkNow(),
    onSuccess: (res) => {
      toast.success(`Cek selesai: ${res.up} sehat, ${res.degraded} peringatan, ${res.down} down.`)
      qc.invalidateQueries({ queryKey: ['uptime'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const checkOneMut = useMutation({
    mutationFn: (id: string) => uptimeApi.checkOne(id),
    onSuccess: (res) => {
      toast.info(`${res.name}: ${statusLabel(res.last_status)} (${res.last_latency_ms ?? '-'}ms)`)
      qc.invalidateQueries({ queryKey: ['uptime'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const createMut = useMutation({
    mutationFn: () =>
      uptimeApi.create({
        name: name.trim(),
        target_type: targetType,
        target_url: ['http', 'ssl'].includes(targetType) ? targetUrl.trim() : null,
        service_id: targetType === 'service_internal' ? serviceId || null : null,
        disk_threshold_pct: diskThreshold,
        ssl_warn_days: sslWarnDays,
      }),
    onSuccess: () => {
      setName('')
      setTargetUrl('')
      setShowAdd(false)
      toast.success('Monitor ditambahkan & langsung dicek!')
      qc.invalidateQueries({ queryKey: ['uptime'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const toggleMut = useMutation({
    mutationFn: (m: UptimeMonitorItem) => uptimeApi.update(m.id, { enabled: !m.enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['uptime'] }),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => uptimeApi.remove(id),
    onSuccess: () => {
      toast.success('Monitor dihapus.')
      qc.invalidateQueries({ queryKey: ['uptime'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const data = uptimeQuery.data
  const monitors = data?.items || []
  const incidents = incidentsQuery.data || []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Uptime & Server Health Alert"
        description="Pengecekan otomatis setiap 5 menit untuk API, WAHA, RustFS, PostgreSQL, Disk VPS, dan masa berlaku SSL + alert langsung ke WhatsApp."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canWrite && (
              <>
                <GlassButton variant="glass" size="sm" onClick={() => setShowAdd((v) => !v)}>
                  <Plus className="h-4 w-4" />
                  Tambah Monitor
                </GlassButton>
                <GlassButton
                  variant="primary"
                  size="sm"
                  disabled={checkAllMut.isPending}
                  onClick={() => checkAllMut.mutate()}
                >
                  {checkAllMut.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Cek Semua Sekarang
                </GlassButton>
              </>
            )}
          </div>
        }
      />

      {/* Alert WAHA status banner */}
      {data && !data.whatsapp_alert_ready && (
        <GlassCard className="p-4 border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Pengaturan <strong>WhatsApp (WAHA)</strong> belum terisi — alert otomatis baru akan masuk ke WA setelah WAHA diisi di menu <strong>Backup &amp; Drive</strong>.
            </span>
          </div>
          <Link
            to="/backups"
            className="rounded-full border border-amber-500/40 px-3 py-1 font-semibold text-amber-600 hover:bg-amber-500/20 dark:text-amber-300"
          >
            Atur WAHA →
          </Link>
        </GlassCard>
      )}

      {/* KPI Strip */}
      {uptimeQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <GlassSkeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <GlassCard className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
              <span>Monitor Aktif</span>
              <HeartPulse className="h-4 w-4 text-[var(--primary)]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[var(--foreground)]">
              {data?.summary.enabled ?? 0}
              <span className="ml-1 text-xs font-normal text-[var(--muted-foreground)]">
                / {data?.summary.total ?? 0}
              </span>
            </p>
            <p className="text-[11px] text-[var(--muted-foreground)]">Cek tiap 5 menit</p>
          </GlassCard>

          <GlassCard className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
              <span>Sehat (UP)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-500">{data?.summary.up ?? 0}</p>
            <p className="text-[11px] text-[var(--muted-foreground)]">Semua layanan normal</p>
          </GlassCard>

          <GlassCard className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
              <span>Bermasalah / Down</span>
              <XCircle className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-rose-500">
              {(data?.summary.degraded ?? 0) + (data?.summary.down ?? 0)}
            </p>
            <p className="text-[11px] text-[var(--muted-foreground)]">
              {data?.summary.degraded ?? 0} peringatan · {data?.summary.down ?? 0} down
            </p>
          </GlassCard>

          <GlassCard className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
              <span>Alert WhatsApp</span>
              <MessageCircle className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2">
              <GlassBadge tone={data?.whatsapp_alert_ready ? 'success' : 'warning'} showIcon={false}>
                {data?.whatsapp_alert_ready ? 'WAHA Siap' : 'Belum Diatur'}
              </GlassBadge>
            </div>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              Alert saat Down &amp; Recovered
            </p>
          </GlassCard>
        </div>
      )}

      {/* Add Monitor Panel */}
      {showAdd && canWrite && (
        <GlassCard className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Tambah Target Monitor Baru</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="text-xs font-medium">Nama Monitor</label>
              <GlassInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth: Website Money Tracking"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Tipe Pengecekan</label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as UptimeTargetType)}
                className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--foreground)]"
              >
                <option value="http">HTTP / HTTPS URL</option>
                <option value="ssl">Sertifikat SSL Domain</option>
                <option value="service_internal">Service Terdaftar (API + WAHA + S3)</option>
                <option value="disk">Disk VPS (%)</option>
                <option value="postgres">PostgreSQL Server</option>
              </select>
            </div>

            {['http', 'ssl'].includes(targetType) && (
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium">URL / Domain</label>
                <GlassInput
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://chilo-money-tracking.my.id"
                />
              </div>
            )}

            {targetType === 'service_internal' && (
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium">Pilih Service</label>
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--foreground)]"
                >
                  <option value="">-- Pilih service --</option>
                  {(servicesQuery.data?.data || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetType === 'disk' && (
              <div className="space-y-1">
                <label className="text-xs font-medium">Batas Peringatan Disk (%)</label>
                <GlassInput
                  type="number"
                  min={50}
                  max={99}
                  value={diskThreshold}
                  onChange={(e) => setDiskThreshold(Number(e.target.value) || 85)}
                />
              </div>
            )}

            {targetType === 'ssl' && (
              <div className="space-y-1">
                <label className="text-xs font-medium">Peringatkan Sisa Hari SSL</label>
                <GlassInput
                  type="number"
                  min={1}
                  max={90}
                  value={sslWarnDays}
                  onChange={(e) => setSslWarnDays(Number(e.target.value) || 14)}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <GlassButton
              variant="primary"
              size="sm"
              disabled={!name.trim() || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              Simpan &amp; Cek Sekarang
            </GlassButton>
            <GlassButton variant="glass" size="sm" onClick={() => setShowAdd(false)}>
              Batal
            </GlassButton>
          </div>
        </GlassCard>
      )}

      {/* Monitor List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {monitors.map((m) => {
          const meta = typeMeta(m.target_type)
          const Icon = meta.icon
          return (
            <GlassCard key={m.id} className={cn('p-4 space-y-3', !m.enabled && 'opacity-60')}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--primary)]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--foreground)] break-words">
                      {m.name}
                    </h3>
                    <p className="text-[11px] text-[var(--muted-foreground)] break-all">
                      {meta.label}
                      {m.target_url ? ` · ${m.target_url}` : ''}
                    </p>
                  </div>
                </div>
                <GlassBadge tone={statusTone(m.last_status)} showIcon={false}>
                  {statusLabel(m.last_status)}
                </GlassBadge>
              </div>

              <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--foreground)] break-words">
                {m.last_message || 'Menunggu pengecekan pertama...'}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted-foreground)]">
                <span>
                  Terakhir cek: {formatWib(m.last_checked_at)}
                  {m.last_latency_ms !== null ? ` · ${m.last_latency_ms} ms` : ''}
                </span>
                {canWrite && (
                  <div className="flex items-center gap-1.5">
                    <GlassButton
                      variant="glass"
                      size="sm"
                      disabled={checkOneMut.isPending}
                      onClick={() => checkOneMut.mutate(m.id)}
                    >
                      <Play className="h-3 w-3" />
                      Cek
                    </GlassButton>
                    <GlassButton variant="glass" size="sm" onClick={() => toggleMut.mutate(m)}>
                      {m.enabled ? 'Pause' : 'Aktifkan'}
                    </GlassButton>
                    <button
                      type="button"
                      onClick={() => deleteMut.mutate(m.id)}
                      className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                      aria-label={`Hapus ${m.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </GlassCard>
          )
        })}
      </div>

      {/* Incident History */}
      <GlassCard className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[var(--primary)]" />
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Riwayat Perubahan Status &amp; Alert WA</h2>
        </div>
        {incidents.length === 0 ? (
          <p className="py-4 text-xs text-[var(--muted-foreground)]">
            Belum ada perubahan status tercatat.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]/70 text-xs">
            {incidents.map((inc) => (
              <div key={inc.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <GlassBadge tone={statusTone(inc.status)} showIcon={false}>
                      {statusLabel(inc.status)}
                    </GlassBadge>
                    <span className="font-semibold text-[var(--foreground)]">{inc.monitor_name}</span>
                    {inc.alert_sent && (
                      <GlassBadge tone="info" showIcon={false}>
                        WA Terkirim
                      </GlassBadge>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)] break-words">
                    {inc.message || '-'}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-[var(--muted-foreground)]">
                  {formatWib(inc.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  )
}
