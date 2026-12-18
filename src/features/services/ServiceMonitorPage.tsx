import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import {
  Activity,
  ArrowLeft,
  Bell,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  GitCommitHorizontal,
  Hammer,
  HardDrive,
  Home,
  Loader2,
  LogOut,
  Megaphone,
  MessageCircle,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Users,
  WifiOff,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  deploymentsApi,
  servicesApi,
  type DeploymentEvent,
  type ServiceControlSettings,
  type ServiceLiveMonitorData,
  type ServicePresenceSnapshot,
} from '@/services/api'
import { API_BASE_URL, getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput, GlassTextarea } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassChart, GlassSkeleton, type GlassBadgeTone } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

type TabKey = 'telemetry' | 'control' | 'users' | 'households' | 'broadcast'

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (d > 0) return `${d}h ${h}j ${m}m`
  if (h > 0) return `${h}j ${m}m ${s}d`
  if (m > 0) return `${m}m ${s}d`
  return `${s} detik`
}

function statusTone(status: string): GlassBadgeTone {
  if (status === 'up' || status === 'WORKING') return 'success'
  if (status === 'degraded' || status === 'fallback_db') return 'warning'
  if (status === 'disabled') return 'neutral'
  return 'destructive'
}

function resolveSaasSocketOrigin(): string {
  try {
    if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
      return new URL(API_BASE_URL).origin
    }
  } catch {
    // fallback
  }
  return window.location.origin
}

export function ServiceMonitorPage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const accessToken = useAuthStore((s) => s.accessToken)

  const [tab, setTab] = useState<TabKey>('telemetry')
  const [liveAuto, setLiveAuto] = useState(true)
  const [socketConnected, setSocketConnected] = useState(false)
  const [upstreamConnected, setUpstreamConnected] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [userStatusFilter, setUserStatusFilter] = useState('')
  const [hhSearch, setHhSearch] = useState('')

  // Control settings form state
  const [maintEnabled, setMaintEnabled] = useState(false)
  const [maintMsg, setMaintMsg] = useState('')
  const [annEnabled, setAnnEnabled] = useState(false)
  const [annLevel, setAnnLevel] = useState<'info' | 'warning' | 'danger'>('info')
  const [annTitle, setAnnTitle] = useState('')
  const [annMsg, setAnnMsg] = useState('')
  const [flags, setFlags] = useState<ServiceControlSettings['feature_flags']>({
    registration_enabled: true,
    google_oauth_enabled: true,
    ai_chat_enabled: true,
    whatsapp_bot_enabled: true,
    web_push_enabled: true,
  })
  const [settingsDirty, setSettingsDirty] = useState(false)

  // Broadcast form state
  const [bcTitle, setBcTitle] = useState('')
  const [bcMessage, setBcMessage] = useState('')
  const [bcSeverity, setBcSeverity] = useState<'info' | 'warning' | 'danger' | 'success'>('info')
  const [bcPush, setBcPush] = useState(true)
  const [bcWa, setBcWa] = useState(false)

  const { data: svcDetail } = useQuery({
    queryKey: ['services', id],
    queryFn: () => servicesApi.detail(id),
    enabled: Boolean(id),
  })

  const { data: deployData } = useQuery({
    queryKey: ['deployments', 'service', svcDetail?.code],
    queryFn: () => deploymentsApi.list({ service_code: svcDetail?.code, limit: 10 }),
    enabled: Boolean(svcDetail?.code),
    staleTime: 10_000,
  })

  const {
    data: live,
    isLoading: liveLoading,
    isError: liveError,
    error: liveErrorObj,
    refetch: refetchLive,
    isFetching: liveFetching,
  } = useQuery({
    queryKey: ['services', id, 'monitor-live'],
    queryFn: () => servicesApi.monitorLive(id),
    enabled: Boolean(id),
    // Jika Socket.IO upstream sudah tersambung, tidak perlu HTTP polling lagi; fallback 5s bila socket putus
    refetchInterval: liveAuto && !(socketConnected && upstreamConnected) ? 5000 : false,
    retry: false,
  })

  // Real-time Socket.IO stream via api-saas /monitor bridge
  useEffect(() => {
    if (!id || !accessToken || !liveAuto) {
      setSocketConnected(false)
      setUpstreamConnected(false)
      return undefined
    }

    const socket = io(`${resolveSaasSocketOrigin()}/monitor`, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      auth: { token: accessToken },
      reconnectionDelay: 1500,
      reconnectionDelayMax: 10000,
    })

    socket.on('connect', () => {
      setSocketConnected(true)
      socket.emit('monitor:subscribe', { serviceId: id })
    })

    socket.on('disconnect', () => {
      setSocketConnected(false)
      setUpstreamConnected(false)
    })

    socket.on('monitor:upstream-status', (st: { service_id?: string; connected?: boolean }) => {
      if (st?.service_id === id) {
        setUpstreamConnected(Boolean(st.connected))
      }
    })

    socket.on('monitor:snapshot', (snapshot: ServiceLiveMonitorData) => {
      qc.setQueryData<ServiceLiveMonitorData>(['services', id, 'monitor-live'], (prev) => ({
        ...snapshot,
        _proxy_latency_ms: prev?._proxy_latency_ms,
      }))
    })

    socket.on('monitor:presence', (presence: ServicePresenceSnapshot) => {
      qc.setQueryData<ServiceLiveMonitorData | undefined>(['services', id, 'monitor-live'], (prev) =>
        prev ? { ...prev, presence } : prev,
      )
    })

    socket.on('monitor:settings', (settings: ServiceControlSettings) => {
      qc.setQueryData<ServiceLiveMonitorData | undefined>(['services', id, 'monitor-live'], (prev) =>
        prev ? { ...prev, settings } : prev,
      )
    })

    socket.on('deployment:update', (ev: DeploymentEvent) => {
      if (svcDetail?.code && ev.service_code === svcDetail.code) {
        qc.invalidateQueries({ queryKey: ['deployments', 'service', svcDetail.code] })
      }
    })

    socket.on(
      'monitor:request',
      (entry: ServiceLiveMonitorData['service']['recent_requests'][number]) => {
        qc.setQueryData<ServiceLiveMonitorData | undefined>(['services', id, 'monitor-live'], (prev) => {
          if (!prev) return prev
          const nextRequests = [entry, ...prev.service.recent_requests].slice(0, 40)
          const nextErrors =
            entry.status >= 400
              ? [entry, ...prev.service.recent_errors].slice(0, 20)
              : prev.service.recent_errors
          return {
            ...prev,
            service: {
              ...prev.service,
              totals: {
                ...prev.service.totals,
                requests: prev.service.totals.requests + 1,
                errors_4xx: prev.service.totals.errors_4xx + (entry.status >= 400 && entry.status < 500 ? 1 : 0),
                errors_5xx: prev.service.totals.errors_5xx + (entry.status >= 500 ? 1 : 0),
              },
              recent_requests: nextRequests,
              recent_errors: nextErrors,
            },
          }
        })
      },
    )

    return () => {
      socket.emit('monitor:unsubscribe', { serviceId: id })
      socket.disconnect()
    }
  }, [id, accessToken, liveAuto, qc])

  useEffect(() => {
    if (!live?.settings || settingsDirty) return
    setMaintEnabled(Boolean(live.settings.maintenance_mode?.enabled))
    setMaintMsg(live.settings.maintenance_mode?.message || '')
    setAnnEnabled(Boolean(live.settings.announcement?.enabled))
    setAnnLevel(live.settings.announcement?.level || 'info')
    setAnnTitle(live.settings.announcement?.title || '')
    setAnnMsg(live.settings.announcement?.message || '')
    if (live.settings.feature_flags) setFlags(live.settings.feature_flags)
  }, [live?.settings, settingsDirty])

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['services', id, 'control-users', userSearch, userStatusFilter],
    queryFn: () => servicesApi.listControlUsers(id, { search: userSearch, status: userStatusFilter }),
    enabled: Boolean(id) && tab === 'users',
  })

  const { data: hhData, isLoading: hhLoading } = useQuery({
    queryKey: ['services', id, 'control-households', hhSearch],
    queryFn: () => servicesApi.listControlHouseholds(id, { search: hhSearch }),
    enabled: Boolean(id) && tab === 'households',
  })

  const saveSettingsMut = useMutation({
    mutationFn: () =>
      servicesApi.updateControlSettings(id, {
        maintenance_mode: { enabled: maintEnabled, message: maintMsg },
        announcement: { enabled: annEnabled, level: annLevel, title: annTitle, message: annMsg },
        feature_flags: flags,
      }),
    onSuccess: () => {
      setSettingsDirty(false)
      qc.invalidateQueries({ queryKey: ['services', id, 'monitor-live'] })
      toast.success('Pengaturan kontrol live berhasil diterapkan ke aplikasi!')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const userStatusMut = useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      servicesApi.updateControlUserStatus(id, userId, isActive),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['services', id, 'control-users'] })
      qc.invalidateQueries({ queryKey: ['services', id, 'monitor-live'] })
      toast.success(res.is_active ? 'User berhasil diaktifkan kembali.' : 'User disuspend & seluruh sesinya dicabut.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const forceLogoutMut = useMutation({
    mutationFn: (userId: string) => servicesApi.forceLogoutControlUser(id, userId),
    onSuccess: (res) => {
      toast.success(`Berhasil mencabut ${res.revoked_tokens} sesi aktif user.`)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const migrateMut = useMutation({
    mutationFn: () => servicesApi.runControlMigrations(id),
    onSuccess: (res) => {
      toast.success(
        res.executed.length
          ? `Migrasi sukses! Batch #${res.batch} (${res.executed.length} migrasi baru).`
          : `Database sudah up-to-date (${res.applied_count} migrasi terpasang).`,
      )
      refetchLive()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const schedulerMut = useMutation({
    mutationFn: () => servicesApi.runControlScheduler(id),
    onSuccess: () => toast.success('Scheduler tagihan rutin & notifikasi pintar berhasil dijalankan!'),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const broadcastMut = useMutation({
    mutationFn: () =>
      servicesApi.sendControlBroadcast(id, {
        title: bcTitle.trim(),
        message: bcMessage.trim(),
        severity: bcSeverity,
        send_push: bcPush,
        send_whatsapp: bcWa,
      }),
    onSuccess: (res) => {
      toast.success(
        `Broadcast terkirim! ${res.households_notified} in-app · ${res.push_delivered} Push HP · ${res.whatsapp_delivered} WA.`,
      )
      setBcTitle('')
      setBcMessage('')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const svcName = svcDetail?.name || live?.service?.name || 'Service'

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Live Control Plane"
        title={`Live Monitor & Control — ${svcName}`}
        description={svcDetail ? `${svcDetail.code} · ${svcDetail.internal_url}` : 'Pantau kesehatan service secara real-time & kendalikan fitur secara langsung.'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <GlassButton variant="glass" size="sm" onClick={() => navigate('/services')}>
              <ArrowLeft className="h-4 w-4" /> Kembali
            </GlassButton>
            <GlassBadge
              tone={socketConnected && upstreamConnected ? 'success' : liveAuto ? 'warning' : 'neutral'}
              showIcon={false}
            >
              {socketConnected && upstreamConnected ? (
                <span className="inline-flex items-center gap-1.5">
                  <Radio className="h-3 w-3 animate-pulse" /> Socket.IO Live
                </span>
              ) : liveAuto ? (
                <span className="inline-flex items-center gap-1.5">
                  <WifiOff className="h-3 w-3" /> HTTP Fallback
                </span>
              ) : (
                'Dijeda'
              )}
            </GlassBadge>
            <GlassButton
              variant={liveAuto ? 'primary' : 'glass'}
              size="sm"
              onClick={() => setLiveAuto((v) => !v)}
            >
              {liveAuto ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {liveAuto ? 'Live ON' : 'Live Dijeda'}
            </GlassButton>
            <GlassButton variant="glass" size="sm" disabled={liveFetching} onClick={() => refetchLive()}>
              <RefreshCw className={cn('h-3.5 w-3.5', liveFetching && 'animate-spin')} />
              Refresh
            </GlassButton>
          </div>
        }
      />

      {liveLoading && !live && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <GlassSkeleton className="h-28 rounded-[22px]" />
          <GlassSkeleton className="h-28 rounded-[22px]" />
          <GlassSkeleton className="h-28 rounded-[22px]" />
          <GlassSkeleton className="h-28 rounded-[22px]" />
        </div>
      )}

      {liveError && !live && (
        <GlassCard className="p-6 space-y-3 border-[var(--destructive-border)]">
          <div className="flex items-center gap-2 text-[var(--destructive)] font-semibold">
            <ShieldAlert className="h-5 w-5" />
            Tidak dapat terhubung ke endpoint Live Monitor service ini
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            {getErrorMessage(liveErrorObj, 'Pastikan service sedang berjalan, URL /internal benar, dan INTERNAL_CONTROL_KEY cocok dengan Provisioning Key service.')}
          </p>
        </GlassCard>
      )}

      {live && (
        <>
          {/* Live Infrastructure Dependency Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <GlassCard className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                  <Cpu className="h-3.5 w-3.5 text-[var(--primary)]" /> API Process
                </span>
                <GlassBadge tone={live.settings.maintenance_mode.enabled ? 'warning' : 'success'} showIcon={false}>
                  {live.settings.maintenance_mode.enabled ? 'Maintenance' : 'Online'}
                </GlassBadge>
              </div>
              <p className="font-display text-lg font-bold tabular-nums">{formatUptime(live.service.uptime_seconds)}</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                RAM {live.service.memory_mb.rss} MB · Proxy {live._proxy_latency_ms ?? '-'}ms
              </p>
            </GlassCard>

            <GlassCard className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                  <Database className="h-3.5 w-3.5 text-[var(--primary)]" /> PostgreSQL
                </span>
                <GlassBadge tone={statusTone(live.dependencies.postgres.status)} showIcon={false}>
                  {live.dependencies.postgres.status.toUpperCase()}
                </GlassBadge>
              </div>
              <p className="font-display text-lg font-bold tabular-nums">
                {live.dependencies.postgres.size || '-'}
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {live.dependencies.postgres.database || '-'} · {live.dependencies.postgres.latency_ms ?? '-'}ms · {live.dependencies.postgres.active_connections ?? 0} conn
              </p>
            </GlassCard>

            <GlassCard className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                  <MessageCircle className="h-3.5 w-3.5 text-[var(--primary)]" /> WAHA Bot
                </span>
                <GlassBadge tone={statusTone(live.dependencies.waha.status)} showIcon={false}>
                  {live.dependencies.waha.session_status || live.dependencies.waha.status}
                </GlassBadge>
              </div>
              <p className="truncate font-display text-base font-bold">
                {live.dependencies.waha.me_name || live.dependencies.waha.session || '-'}
              </p>
              <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                {live.dependencies.waha.me_id || live.dependencies.waha.error || 'Siap menerima webhook'}
              </p>
            </GlassCard>

            <GlassCard className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                  <HardDrive className="h-3.5 w-3.5 text-[var(--primary)]" /> RustFS / S3
                </span>
                <GlassBadge tone={statusTone(live.dependencies.storage.status)} showIcon={false}>
                  {live.dependencies.storage.enabled ? live.dependencies.storage.status.toUpperCase() : 'DB Fallback'}
                </GlassBadge>
              </div>
              <p className="truncate font-display text-base font-bold">
                {live.dependencies.storage.bucket || 'PostgreSQL'}
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {live.dependencies.storage.enabled
                  ? `Latency ${live.dependencies.storage.latency_ms ?? '-'}ms`
                  : 'S3_ENABLED=false'}
              </p>
            </GlassCard>

            <GlassCard className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                  <Bell className="h-3.5 w-3.5 text-[var(--primary)]" /> Web Push
                </span>
                <GlassBadge tone={live.dependencies.web_push.configured ? 'success' : 'neutral'} showIcon={false}>
                  {live.dependencies.web_push.configured ? 'VAPID OK' : 'Belum Set'}
                </GlassBadge>
              </div>
              <p className="font-display text-lg font-bold tabular-nums">
                {live.dependencies.web_push.devices} perangkat
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                AI: {live.dependencies.ai.primary_provider.toUpperCase()} {live.dependencies.ai.allow_server_key ? '(Server+BYOK)' : '(BYOK)'}
              </p>
            </GlassCard>
          </div>

          {/* Live Business KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <GlassCard className="p-4 border-[var(--primary)]/30 bg-[var(--primary)]/6">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[11px] text-[var(--muted-foreground)]">Online Sekarang</p>
                <span className="h-2 w-2 rounded-full bg-[var(--success)] animate-pulse" />
              </div>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--success)]">
                {live.presence?.online_users_count ?? 0}
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {live.presence?.total_connections ?? 0} koneksi ({live.presence?.guest_connections ?? 0} tamu)
              </p>
            </GlassCard>
            <GlassCard className="p-4">
              <p className="text-[11px] text-[var(--muted-foreground)]">Total User</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{live.metrics.total_users}</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {live.metrics.active_users} aktif · {live.metrics.suspended_users} suspend
              </p>
            </GlassCard>
            <GlassCard className="p-4">
              <p className="text-[11px] text-[var(--muted-foreground)]">Buku Kas (Households)</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{live.metrics.total_households}</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {live.metrics.unread_notifications} notif belum dibaca
              </p>
            </GlassCard>
            <GlassCard className="p-4">
              <p className="text-[11px] text-[var(--muted-foreground)]">Total Transaksi</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {live.metrics.total_transactions.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[var(--success)]">+{live.metrics.transactions_today} hari ini</p>
            </GlassCard>
            <GlassCard className="p-4">
              <p className="text-[11px] text-[var(--muted-foreground)]">Pesan WA &amp; Traffic</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{live.metrics.wa_messages_today}</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {live.service.totals.requests} req · avg {live.service.totals.avg_latency_ms}ms · {live.service.totals.errors_5xx} err 5xx
              </p>
            </GlassCard>
          </div>

          {/* Section Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'telemetry', label: 'Live Telemetry & Logs', icon: Activity },
                { id: 'control', label: 'Full Control & Flags', icon: Sliders },
                { id: 'users', label: `Users (${live.metrics.total_users})`, icon: Users },
                { id: 'households', label: `Buku Kas (${live.metrics.total_households})`, icon: Home },
                { id: 'broadcast', label: 'Broadcast Notif', icon: Megaphone },
              ] as Array<{ id: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((tItem) => {
              const Icon = tItem.icon
              return (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => setTab(tItem.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer',
                    tab === tItem.id
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'glass-input text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tItem.label}
                </button>
              )
            })}
          </div>

          {/* TAB 1: TELEMETRY & LIVE REQUEST LOGS */}
          {tab === 'telemetry' && (
            <div className="space-y-4">
              {/* Live Online Presence Card */}
              <GlassCard className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)] animate-pulse" />
                    <h3 className="font-display text-sm font-semibold">
                      Pengguna Sedang Online Real-Time ({live.presence?.online_users_count ?? 0} user · {live.presence?.total_connections ?? 0} tab aktif)
                    </h3>
                  </div>
                </div>
                {live.presence && live.presence.users.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {live.presence.users.map((u) => (
                      <div
                        key={u.user_id}
                        className="flex w-full min-w-0 max-w-full items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs sm:w-auto sm:max-w-[420px] sm:items-center"
                      >
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--success)] sm:mt-0" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[var(--foreground)] truncate">{u.full_name}</p>
                          <p className="text-[11px] text-[var(--muted-foreground)] break-words">
                            <span className="break-all">{u.email}</span> · {u.devices.join(', ')} ({u.tabs} tab) · {u.ip}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Belum ada user yang membuka UI Money Tracking saat ini ({live.presence?.guest_connections ?? 0} di halaman login).
                  </p>
                )}
              </GlassCard>

              <GlassChart
                title="Traffic Request Live (20 Menit Terakhir)"
                description="Jumlah request per menit (RPM) & error secara real-time"
              >
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={live.service.rpm_series} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                      <XAxis dataKey="minute" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          background: 'var(--surface-solid)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '14px',
                          fontSize: '12px',
                        }}
                      />
                      <Area type="monotone" dataKey="requests" name="Requests" stroke="#10b981" fill="#10b981" fillOpacity={0.2} strokeWidth={2} />
                      <Area type="monotone" dataKey="errors" name="Errors (4xx/5xx)" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </GlassChart>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <GlassCard className="p-4 space-y-3">
                  <h3 className="font-display text-sm font-semibold">Live Request Stream (Terbaru)</h3>
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-subtle)] font-mono text-[11px]">
                    {live.service.recent_requests.length === 0 ? (
                      <p className="py-6 text-center text-[var(--muted-foreground)] font-sans">Belum ada request tercatat sejak restart.</p>
                    ) : (
                      live.service.recent_requests.map((r, idx) => (
                        <div key={`${r.request_id || idx}-${idx}`} className="flex items-center justify-between gap-2 py-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0',
                                r.status >= 500
                                  ? 'bg-[var(--destructive-surface)] text-[var(--destructive)]'
                                  : r.status >= 400
                                    ? 'bg-[var(--warning-surface)] text-[var(--warning)]'
                                    : 'bg-[var(--success-surface)] text-[var(--success)]',
                              )}
                            >
                              {r.status}
                            </span>
                            <span className="font-semibold text-[var(--foreground)] shrink-0">{r.method}</span>
                            <span className="truncate text-[var(--muted-foreground)]">{r.path}</span>
                          </div>
                          <span className="shrink-0 text-[var(--muted-foreground)] tabular-nums">{r.duration_ms}ms</span>
                        </div>
                      ))
                    )}
                  </div>
                </GlassCard>

                <GlassCard className="p-4 space-y-3">
                  <h3 className="font-display text-sm font-semibold">Log Error Terbaru (4xx / 5xx)</h3>
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-subtle)] font-mono text-[11px]">
                    {live.service.recent_errors.length === 0 ? (
                      <p className="py-6 text-center text-[var(--success)] font-sans">Aman! Belum ada error 4xx/5xx tercatat.</p>
                    ) : (
                      live.service.recent_errors.map((r, idx) => (
                        <div key={`${r.request_id || idx}-${idx}`} className="flex items-center justify-between gap-2 py-1.5">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[var(--destructive)]">{r.status}</span>
                              <span className="font-semibold">{r.method}</span>
                              <span className="truncate text-[var(--foreground)]">{r.path}</span>
                            </div>
                            <p className="text-[10px] text-[var(--muted-foreground)]">
                              {new Date(r.timestamp).toLocaleTimeString('id-ID')} · IP {r.ip || '-'}
                            </p>
                          </div>
                          <span className="shrink-0 text-[var(--muted-foreground)]">{r.duration_ms}ms</span>
                        </div>
                      ))
                    )}
                  </div>
                </GlassCard>
              </div>

              {/* Riwayat Build & Deploy (GitHub Actions) */}
              <GlassCard className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Hammer className="h-4 w-4 text-[var(--primary)]" />
                    <h3 className="font-display text-sm font-semibold">
                      Riwayat Build &amp; Deploy (GitHub Actions)
                    </h3>
                  </div>
                  {(deployData?.active_builds?.length ?? 0) > 0 && (
                    <GlassBadge tone="warning" showIcon={false}>
                      <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                      {deployData?.active_builds.length} sedang build
                    </GlassBadge>
                  )}
                </div>
                {(deployData?.items?.length ?? 0) === 0 ? (
                  <p className="py-3 text-xs text-[var(--muted-foreground)]">
                    Belum ada riwayat build tercatat. Saat kamu <code>git push</code> ke GitHub, status build API &amp; UI otomatis tampil live di sini.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)] text-xs">
                    {(deployData?.items || []).map((d) => {
                      const tone: GlassBadgeTone =
                        d.status === 'success' ? 'success' : d.status === 'building' ? 'warning' : 'destructive'
                      const label =
                        d.status === 'success' ? 'Sukses' : d.status === 'building' ? 'Sedang Build' : 'Gagal'
                      const firstLine = d.commit_message ? d.commit_message.split('\n')[0].trim() : ''
                      return (
                        <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <GlassBadge tone={tone} showIcon={false}>
                                {d.status === 'building' && <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />}
                                {label}
                              </GlassBadge>
                              <span className="font-mono font-semibold text-[var(--foreground)]">{d.repo}</span>
                              {d.commit_sha && (
                                <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[var(--muted-foreground)]">
                                  <GitCommitHorizontal className="h-3 w-3" />
                                  {d.commit_sha.slice(0, 7)}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--muted-foreground)] break-words">
                              {firstLine || 'Manual / Push deploy'}
                              {' · '}
                              {new Date(d.started_at).toLocaleString('id-ID', {
                                timeZone: 'Asia/Jakarta',
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}{' '}
                              WIB
                              {d.duration_ms ? ` · ${(d.duration_ms / 1000).toFixed(1)} dtk` : ''}
                            </p>
                          </div>
                          {d.run_url && (
                            <a
                              href={d.run_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Log
                            </a>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </GlassCard>
            </div>
          )}

          {/* TAB 2: FULL CONTROL (MAINTENANCE, BANNER, FLAGS, OPS) */}
          {tab === 'control' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Maintenance Mode */}
                <GlassCard className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-[var(--warning)]" />
                      <h3 className="font-display text-sm font-semibold">Maintenance Mode (Live Kill-Switch)</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMaintEnabled((v) => !v)
                        setSettingsDirty(true)
                      }}
                      className={cn(
                        'inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors cursor-pointer',
                        maintEnabled ? 'bg-[var(--destructive)]' : 'bg-[var(--border-strong)]',
                      )}
                    >
                      <span
                        className={cn(
                          'h-5 w-5 rounded-full bg-white shadow transition-transform',
                          maintEnabled ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Saat aktif, seluruh pengguna di UI Money Tracking otomatis melihat layar pemeliharaan &amp; API user diblokir (503).
                  </p>
                  <GlassTextarea
                    rows={2}
                    placeholder="Pesan pemeliharaan untuk user..."
                    value={maintMsg}
                    onChange={(e) => {
                      setMaintMsg(e.target.value)
                      setSettingsDirty(true)
                    }}
                  />
                </GlassCard>

                {/* Global Announcement Banner */}
                <GlassCard className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Megaphone className="h-4 w-4 text-[var(--primary)]" />
                      <h3 className="font-display text-sm font-semibold">Banner Pengumuman Global di UI</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAnnEnabled((v) => !v)
                        setSettingsDirty(true)
                      }}
                      className={cn(
                        'inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors cursor-pointer',
                        annEnabled ? 'bg-[var(--primary)]' : 'bg-[var(--border-strong)]',
                      )}
                    >
                      <span
                        className={cn(
                          'h-5 w-5 rounded-full bg-white shadow transition-transform',
                          annEnabled ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <select
                      value={annLevel}
                      onChange={(e) => {
                        setAnnLevel(e.target.value as 'info' | 'warning' | 'danger')
                        setSettingsDirty(true)
                      }}
                      className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
                    >
                      <option value="info">Info (Hijau/Biru)</option>
                      <option value="warning">Peringatan (Kuning)</option>
                      <option value="danger">Penting (Merah)</option>
                    </select>
                    <GlassInput
                      placeholder="Judul pengumuman"
                      value={annTitle}
                      onChange={(e) => {
                        setAnnTitle(e.target.value)
                        setSettingsDirty(true)
                      }}
                      className="sm:col-span-2"
                    />
                  </div>
                  <GlassTextarea
                    rows={2}
                    placeholder="Isi pengumuman yang tampil di atas UI Money Tracking..."
                    value={annMsg}
                    onChange={(e) => {
                      setAnnMsg(e.target.value)
                      setSettingsDirty(true)
                    }}
                  />
                </GlassCard>
              </div>

              {/* Feature Flags */}
              <GlassCard className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold">Feature Flags Runtime</h3>
                    <p className="text-xs text-[var(--muted-foreground)]">Nyalakan atau matikan modul secara instan tanpa restart container.</p>
                  </div>
                  <GlassButton
                    variant="primary"
                    size="sm"
                    disabled={saveSettingsMut.isPending}
                    onClick={() => saveSettingsMut.mutate()}
                  >
                    {saveSettingsMut.isPending ? 'Menyimpan...' : 'Terapkan Semua Pengaturan Live'}
                  </GlassButton>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {(
                    [
                      { key: 'registration_enabled', label: 'Pendaftaran Akun Baru' },
                      { key: 'google_oauth_enabled', label: 'Login Google OAuth' },
                      { key: 'ai_chat_enabled', label: 'Chat AI & Scan Struk Web' },
                      { key: 'whatsapp_bot_enabled', label: 'Bot WhatsApp (WAHA Webhook)' },
                      { key: 'web_push_enabled', label: 'Web Push Notification' },
                    ] as Array<{ key: keyof ServiceControlSettings['feature_flags']; label: string }>
                  ).map((item) => {
                    const on = Boolean(flags[item.key])
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setFlags((prev) => ({ ...prev, [item.key]: !on }))
                          setSettingsDirty(true)
                        }}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-2xl border p-3 text-left text-xs transition-all cursor-pointer',
                          on
                            ? 'border-[var(--primary)]/40 bg-[var(--primary)]/10 text-[var(--foreground)] font-medium'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--muted-foreground)]',
                        )}
                      >
                        <span>{item.label}</span>
                        <GlassBadge tone={on ? 'success' : 'neutral'} showIcon={false}>
                          {on ? 'ON' : 'OFF'}
                        </GlassBadge>
                      </button>
                    )
                  })}
                </div>
              </GlassCard>

              {/* Quick Operations */}
              <GlassCard className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold">Operasional Cepat (Remote Actions)</h3>
                  <p className="text-xs text-[var(--muted-foreground)]">Jalankan migrasi database atau scheduler tagihan rutin secara langsung dari control plane.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <GlassButton
                    variant="glass"
                    size="sm"
                    disabled={migrateMut.isPending}
                    onClick={() => migrateMut.mutate()}
                  >
                    <Database className="h-3.5 w-3.5 text-[var(--primary)]" />
                    {migrateMut.isPending ? 'Menjalankan Migrasi...' : 'Jalankan Migrasi DB'}
                  </GlassButton>
                  <GlassButton
                    variant="glass"
                    size="sm"
                    disabled={schedulerMut.isPending}
                    onClick={() => schedulerMut.mutate()}
                  >
                    <Clock className="h-3.5 w-3.5 text-[var(--primary)]" />
                    {schedulerMut.isPending ? 'Menjalankan...' : 'Trigger Scheduler Sekarang'}
                  </GlassButton>
                </div>
              </GlassCard>
            </div>
          )}

          {/* TAB 3: USERS CONTROL */}
          {tab === 'users' && (
            <GlassCard className="p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <GlassInput
                  placeholder="Cari nama, email, atau nomor WA..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="min-w-[220px] flex-1"
                />
                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value)}
                  className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
                >
                  <option value="">Semua Status</option>
                  <option value="active">Aktif</option>
                  <option value="suspended">Disuspend</option>
                </select>
              </div>

              {usersLoading ? (
                <GlassSkeleton className="h-40 rounded-2xl" />
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {(usersData?.items || []).map((u) => (
                    <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--foreground)]">{u.full_name}</span>
                          <GlassBadge tone={u.is_active ? 'success' : 'destructive'} showIcon={false}>
                            {u.is_active ? 'Aktif' : 'Suspended'}
                          </GlassBadge>
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {u.email} {u.whatsapp_phone ? `· WA ${u.whatsapp_phone}` : ''} · {u.household_count} buku kas · {u.transaction_count} transaksi · {u.push_device_count} push HP
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <GlassButton
                          size="sm"
                          variant="glass"
                          disabled={forceLogoutMut.isPending}
                          onClick={() => forceLogoutMut.mutate(u.id)}
                        >
                          <LogOut className="h-3.5 w-3.5" /> Force Logout
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant={u.is_active ? 'destructive' : 'primary'}
                          disabled={userStatusMut.isPending}
                          onClick={() => userStatusMut.mutate({ userId: u.id, isActive: !u.is_active })}
                        >
                          {u.is_active ? (
                            <>
                              <ShieldAlert className="h-3.5 w-3.5" /> Suspend
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" /> Aktifkan
                            </>
                          )}
                        </GlassButton>
                      </div>
                    </div>
                  ))}
                  {(usersData?.items || []).length === 0 && (
                    <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">Tidak ada user ditemukan.</p>
                  )}
                </div>
              )}
            </GlassCard>
          )}

          {/* TAB 4: HOUSEHOLDS */}
          {tab === 'households' && (
            <GlassCard className="p-5 space-y-4">
              <GlassInput
                placeholder="Cari nama buku kas atau email owner..."
                value={hhSearch}
                onChange={(e) => setHhSearch(e.target.value)}
              />
              {hhLoading ? (
                <GlassSkeleton className="h-40 rounded-2xl" />
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {(hhData?.items || []).map((h) => (
                    <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[var(--foreground)]">{h.name}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Owner: {h.owner_name || '-'} ({h.owner_email || '-'}) · {h.member_count} anggota · {h.wallet_count} dompet · {h.transaction_count} transaksi
                        </p>
                        {h.whatsapp_group_id && (
                          <p className="font-mono text-[11px] text-[var(--primary)]">WA Group: {h.whatsapp_group_id}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold tabular-nums">
                          Rp {Math.round(h.total_balance || 0).toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] text-[var(--muted-foreground)]">{h.base_currency}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          )}

          {/* TAB 5: BROADCAST */}
          {tab === 'broadcast' && (
            <GlassCard className="p-5 space-y-4 max-w-2xl">
              <div>
                <h3 className="font-display text-base font-semibold">Broadcast Notifikasi ke Semua Pengguna</h3>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Kirim pengumuman langsung ke Lonceng Aplikasi, Push Lockscreen HP, dan (opsional) WhatsApp seluruh pengguna aktif.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={bcSeverity}
                  onChange={(e) => setBcSeverity(e.target.value as 'info' | 'warning' | 'danger' | 'success')}
                  className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
                >
                  <option value="info">Info</option>
                  <option value="success">Kabar Baik</option>
                  <option value="warning">Peringatan</option>
                  <option value="danger">Darurat</option>
                </select>
                <GlassInput
                  placeholder="Judul notifikasi (cth. Update Fitur Baru!)"
                  value={bcTitle}
                  onChange={(e) => setBcTitle(e.target.value)}
                  className="sm:col-span-2"
                />
              </div>
              <GlassTextarea
                rows={3}
                placeholder="Tulis isi pesan pengumuman..."
                value={bcMessage}
                onChange={(e) => setBcMessage(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={bcPush} onChange={(e) => setBcPush(e.target.checked)} />
                  <span>Kirim ke Push Lockscreen HP</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={bcWa} onChange={(e) => setBcWa(e.target.checked)} />
                  <span>Kirim juga ke WhatsApp pribadi user</span>
                </label>
              </div>
              <div className="flex justify-end">
                <GlassButton
                  variant="primary"
                  disabled={!bcTitle.trim() || !bcMessage.trim() || broadcastMut.isPending}
                  onClick={() => broadcastMut.mutate()}
                >
                  <Send className="h-4 w-4" />
                  {broadcastMut.isPending ? 'Mengirim Broadcast...' : 'Kirim Broadcast Sekarang'}
                </GlassButton>
              </div>
            </GlassCard>
          )}
        </>
      )}
    </div>
  )
}
