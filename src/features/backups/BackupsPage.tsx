import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarClock,
  CheckCircle2,
  Cloud,
  CloudOff,
  CloudUpload,
  Copy,
  Database,
  ExternalLink,
  FolderOpen,
  HardDrive,
  HelpCircle,
  Loader2,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
  Unlink,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { backupsApi, type BackupFrequency, type BackupRunItem } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassSkeleton, type GlassBadgeTone } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

const DAYS_ID = [
  { value: 0, label: 'Minggu' },
  { value: 1, label: 'Senin' },
  { value: 2, label: 'Selasa' },
  { value: 3, label: 'Rabu' },
  { value: 4, label: 'Kamis' },
  { value: 5, label: 'Jumat' },
  { value: 6, label: 'Sabtu' },
]

const FREQUENCIES: Array<{ value: BackupFrequency; label: string; desc: string }> = [
  { value: 'daily', label: 'Harian', desc: 'Setiap hari' },
  { value: 'weekly', label: 'Mingguan', desc: 'Pilih hari' },
  { value: 'monthly', label: 'Bulanan', desc: 'Pilih tgl 1–28' },
]

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let val = bytes
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx += 1
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`
}

function formatWib(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso)) + ' WIB'
  } catch {
    return iso
  }
}

function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '—'
  if (ms < 1000) return `${ms} ms`
  return `${(ms / 1000).toFixed(1)} dtk`
}

function runStatusBadge(status: BackupRunItem['status']): { tone: GlassBadgeTone; label: string } {
  if (status === 'success') return { tone: 'success', label: 'Sukses' }
  if (status === 'running') return { tone: 'info', label: 'Berjalan' }
  return { tone: 'destructive', label: 'Gagal' }
}

export function BackupsPage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useAuthStore((s) => s.user)
  const canWrite = user?.role === 'superadmin' || user?.role === 'operator'

  const [showGuide, setShowGuide] = useState(false)
  const [customDbInput, setCustomDbInput] = useState('')
  const [runsPage, setRunsPage] = useState(1)

  // Schedule & DB form state
  const [enabled, setEnabled] = useState(false)
  const [scheduleFrequency, setScheduleFrequency] = useState<BackupFrequency>('weekly')
  const [scheduleDay, setScheduleDay] = useState(0)
  const [scheduleDayOfMonth, setScheduleDayOfMonth] = useState(1)
  const [scheduleHour, setScheduleHour] = useState(2)
  const [scheduleMinute, setScheduleMinute] = useState(0)
  const [retentionCount, setRetentionCount] = useState(8)
  const [selectedDbs, setSelectedDbs] = useState<string[]>([])

  // Google Drive OAuth form state
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [folderName, setFolderName] = useState('VPS Backups')
  const [redirectUri, setRedirectUri] = useState('')

  // WhatsApp (WAHA) notification form state
  const [waEnabled, setWaEnabled] = useState(false)
  const [waUrl, setWaUrl] = useState('')
  const [waApiKey, setWaApiKey] = useState('')
  const [waSession, setWaSession] = useState('default')
  const [waTargetChatId, setWaTargetChatId] = useState('')

  // Handle redirect callback toast from Google OAuth
  useEffect(() => {
    const gdriveStatus = searchParams.get('gdrive')
    if (!gdriveStatus) return
    if (gdriveStatus === 'connected') {
      toast.success('Google Drive berhasil terhubung!')
      queryClient.invalidateQueries({ queryKey: ['backups', 'config'] })
    } else if (gdriveStatus === 'error') {
      const reason = searchParams.get('reason') || 'Otorisasi dibatalkan'
      toast.error(`Gagal menghubungkan Google Drive: ${reason}`)
    }
    const next = new URLSearchParams(searchParams)
    next.delete('gdrive')
    next.delete('reason')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams, queryClient])

  const configQuery = useQuery({
    queryKey: ['backups', 'config'],
    queryFn: () => backupsApi.getConfig(),
    refetchInterval: (q) => (q.state.data?.is_running ? 3000 : false),
  })

  const runsQuery = useQuery({
    queryKey: ['backups', 'runs', runsPage],
    queryFn: () => backupsApi.listRuns({ page: runsPage, limit: 15 }),
    refetchInterval: (q) => {
      const hasRunning = (q.state.data?.data || []).some((r) => r.status === 'running')
      return hasRunning || configQuery.data?.is_running ? 3000 : false
    },
  })

  // Sync form state whenever config loads
  useEffect(() => {
    const cfg = configQuery.data
    if (!cfg) return
    setEnabled(cfg.enabled)
    setScheduleFrequency(cfg.schedule_frequency || 'weekly')
    setScheduleDay(cfg.schedule_day)
    setScheduleDayOfMonth(cfg.schedule_day_of_month || 1)
    setScheduleHour(cfg.schedule_hour)
    setScheduleMinute(cfg.schedule_minute)
    setRetentionCount(cfg.retention_count)
    setSelectedDbs(cfg.databases)
    setClientId(cfg.gdrive.client_id || '')
    setFolderName(cfg.gdrive.folder_name || 'VPS Backups')
    setRedirectUri(cfg.gdrive.redirect_uri || '')
    setWaEnabled(Boolean(cfg.whatsapp?.enabled))
    setWaUrl(cfg.whatsapp?.waha_url || '')
    setWaSession(cfg.whatsapp?.session || 'default')
    setWaTargetChatId(cfg.whatsapp?.target_chat_id || '')
  }, [configQuery.data])

  const saveScheduleMut = useMutation({
    mutationFn: () =>
      backupsApi.updateConfig({
        enabled,
        schedule_frequency: scheduleFrequency,
        schedule_day: scheduleDay,
        schedule_day_of_month: scheduleDayOfMonth,
        schedule_hour: scheduleHour,
        schedule_minute: scheduleMinute,
        retention_count: retentionCount,
        databases: selectedDbs,
      }),
    onSuccess: () => {
      toast.success('Jadwal backup otomatis disimpan.')
      queryClient.invalidateQueries({ queryKey: ['backups', 'config'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const saveDriveMut = useMutation({
    mutationFn: () =>
      backupsApi.updateConfig({
        gdrive_client_id: clientId.trim() || null,
        ...(clientSecret.trim() ? { gdrive_client_secret: clientSecret.trim() } : {}),
        gdrive_folder_name: folderName.trim() || 'VPS Backups',
        gdrive_redirect_uri: redirectUri.trim() || null,
      }),
    onSuccess: () => {
      setClientSecret('')
      toast.success('Konfigurasi Google Drive disimpan.')
      queryClient.invalidateQueries({ queryKey: ['backups', 'config'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const connectGoogleMut = useMutation({
    mutationFn: async () => {
      // Simpan kredensial dulu kalau ada input baru
      if (clientId.trim() || clientSecret.trim() || folderName.trim()) {
        await backupsApi.updateConfig({
          gdrive_client_id: clientId.trim() || null,
          ...(clientSecret.trim() ? { gdrive_client_secret: clientSecret.trim() } : {}),
          gdrive_folder_name: folderName.trim() || 'VPS Backups',
          gdrive_redirect_uri: redirectUri.trim() || null,
        })
      }
      const returnTo = `${window.location.origin}/backups`
      return backupsApi.getGoogleAuthUrl(returnTo)
    },
    onSuccess: (res) => {
      window.location.href = res.auth_url
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const disconnectGoogleMut = useMutation({
    mutationFn: () => backupsApi.disconnectGoogle(),
    onSuccess: () => {
      toast.success('Koneksi Google Drive diputus.')
      queryClient.invalidateQueries({ queryKey: ['backups', 'config'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const runNowMut = useMutation({
    mutationFn: (database?: string) => backupsApi.triggerRun(database),
    onSuccess: (res) => {
      toast.success(res.message || 'Backup dimulai...')
      queryClient.invalidateQueries({ queryKey: ['backups'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteRunMut = useMutation({
    mutationFn: ({ id, deleteFromDrive }: { id: string; deleteFromDrive: boolean }) =>
      backupsApi.deleteRun(id, deleteFromDrive),
    onSuccess: (res) => {
      toast.success(
        res.deleted_from_drive
          ? 'Riwayat & file di Google Drive dihapus.'
          : 'Riwayat backup dihapus.',
      )
      queryClient.invalidateQueries({ queryKey: ['backups'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const saveWaMut = useMutation({
    mutationFn: () =>
      backupsApi.updateConfig({
        wa_notify_enabled: waEnabled,
        wa_waha_url: waUrl.trim() || null,
        ...(waApiKey.trim() ? { wa_waha_api_key: waApiKey.trim() } : {}),
        wa_waha_session: waSession.trim() || 'default',
        wa_target_chat_id: waTargetChatId.trim() || null,
      }),
    onSuccess: () => {
      setWaApiKey('')
      toast.success('Pengaturan notifikasi WhatsApp disimpan.')
      queryClient.invalidateQueries({ queryKey: ['backups', 'config'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testWaMut = useMutation({
    mutationFn: async () => {
      await backupsApi.updateConfig({
        wa_notify_enabled: waEnabled,
        wa_waha_url: waUrl.trim() || null,
        ...(waApiKey.trim() ? { wa_waha_api_key: waApiKey.trim() } : {}),
        wa_waha_session: waSession.trim() || 'default',
        wa_target_chat_id: waTargetChatId.trim() || null,
      })
      setWaApiKey('')
      return backupsApi.testWhatsapp()
    },
    onSuccess: (res) => {
      toast.success(`Pesan tes WA terkirim ke ${res.chat_id}!`)
      queryClient.invalidateQueries({ queryKey: ['backups', 'config'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const cfg = configQuery.data
  const runs = runsQuery.data?.data || []
  const runsMeta = runsQuery.data?.meta

  // Gabungkan daftar DB terdeteksi + DB custom yang sudah dicentang
  const allDbEntries = useMemo(() => {
    const map = new Map<string, { name: string; size_pretty: string | null }>()
    for (const item of cfg?.available_databases || []) {
      map.set(item.name, { name: item.name, size_pretty: item.size_pretty })
    }
    for (const name of selectedDbs) {
      if (!map.has(name)) map.set(name, { name, size_pretty: null })
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [cfg?.available_databases, selectedDbs])

  const toggleDb = (name: string) => {
    setSelectedDbs((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name],
    )
  }

  const addCustomDb = () => {
    const clean = customDbInput.trim()
    if (!clean) return
    if (!selectedDbs.includes(clean)) {
      setSelectedDbs((prev) => [...prev, clean])
    }
    setCustomDbInput('')
  }

  const copyRedirectUri = async () => {
    const uri = redirectUri.trim() || cfg?.gdrive.suggested_redirect_uri || ''
    if (!uri) return
    try {
      await navigator.clipboard.writeText(uri)
      toast.success('Redirect URI disalin ke clipboard.')
    } catch {
      toast.error('Gagal menyalin Redirect URI.')
    }
  }

  const effectiveRedirectUri = redirectUri.trim() || cfg?.gdrive.suggested_redirect_uri || ''

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backup & Google Drive"
        description="Backup otomatis harian, mingguan, atau bulanan database PostgreSQL (pg_dump terkompresi) langsung ke Google Drive pribadimu."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <GlassButton
              variant="glass"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['backups'] })}
            >
              <RefreshCw className={cn('h-4 w-4', (configQuery.isFetching || runsQuery.isFetching) && 'animate-spin')} />
              Refresh
            </GlassButton>
            {canWrite && (
              <GlassButton
                variant="primary"
                size="sm"
                disabled={!cfg?.gdrive.connected || cfg?.is_running || runNowMut.isPending || selectedDbs.length === 0}
                onClick={() => runNowMut.mutate(undefined)}
              >
                {cfg?.is_running || runNowMut.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {cfg?.is_running ? 'Sedang Backup...' : 'Backup Sekarang'}
              </GlassButton>
            )}
          </div>
        }
      />

      {/* Top Status Strip */}
      {configQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <GlassSkeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GlassCard className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Google Drive</span>
              {cfg?.gdrive.connected ? (
                <Cloud className="h-4 w-4 text-emerald-500" />
              ) : (
                <CloudOff className="h-4 w-4 text-amber-500" />
              )}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <GlassBadge tone={cfg?.gdrive.connected ? 'success' : 'warning'}>
                {cfg?.gdrive.connected ? 'Terhubung' : 'Belum Terhubung'}
              </GlassBadge>
            </div>
            <p className="mt-1.5 truncate text-xs text-[var(--muted-foreground)]">
              {cfg?.gdrive.email || 'Hubungkan akun Google di bawah'}
            </p>
          </GlassCard>

          <GlassCard className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Jadwal Otomatis</span>
              <CalendarClock className="h-4 w-4 text-sky-500" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <GlassBadge tone={cfg?.enabled ? 'success' : 'neutral'}>
                {cfg?.enabled ? 'Aktif' : 'Nonaktif'}
              </GlassBadge>
              {cfg?.enabled && (
                <GlassBadge tone="info">
                  {cfg.schedule_frequency === 'daily'
                    ? 'Harian'
                    : cfg.schedule_frequency === 'monthly'
                      ? 'Bulanan'
                      : 'Mingguan'}
                </GlassBadge>
              )}
            </div>
            <p className="mt-1.5 truncate text-xs text-[var(--muted-foreground)]">
              {cfg?.schedule_label || 'Aktifkan jadwal backup otomatis'}
            </p>
          </GlassCard>

          <GlassCard className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Backup Terakhir</span>
              <CloudUpload className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">
              {formatWib(cfg?.last_run_at)}
            </p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              {selectedDbs.length} database terpilih · retensi {cfg?.retention_count ?? 8}x
            </p>
          </GlassCard>

          <GlassCard className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Total Sukses</span>
              <HardDrive className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-xl font-bold text-[var(--foreground)]">
              {cfg?.stats.success_count ?? 0}
              <span className="ml-1.5 text-xs font-normal text-[var(--muted-foreground)]">
                ({formatBytes(cfg?.stats.total_bytes)})
              </span>
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              {cfg?.stats.failed_count ? `${cfg.stats.failed_count} riwayat gagal` : 'Semua backup sehat'}
            </p>
          </GlassCard>
        </div>
      )}

      {/* Main 2-column config grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card 1: Google Drive Connection */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
                <Cloud className="h-4.5 w-4.5 text-[var(--accent)]" />
                Koneksi Google Drive (OAuth 2.0)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Pakai akun Google pribadi (15 GB gratis). Aplikasi hanya mengakses folder backup miliknya sendiri (scope <code>drive.file</code>).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {showGuide ? 'Tutup Panduan' : 'Cara Setup'}
            </button>
          </div>

          {showGuide && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs leading-relaxed text-[var(--muted-foreground)] space-y-1.5">
              <p className="font-semibold text-[var(--foreground)]">Langkah cepat di Google Cloud Console (3 menit):</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Buka <strong>console.cloud.google.com</strong> (boleh pakai project Google OAuth yang sama dengan Money Tracking).</li>
                <li>Masuk <strong>APIs &amp; Services → Library</strong>, cari <strong>Google Drive API</strong> lalu klik <strong>Enable</strong>.</li>
                <li>Masuk <strong>Credentials → OAuth 2.0 Client ID (Web application)</strong>, tambahkan <strong>Authorized redirect URI</strong> di bawah ini, lalu simpan.</li>
                <li>Copy <strong>Client ID</strong> &amp; <strong>Client Secret</strong> ke form di bawah, lalu klik <strong>Hubungkan Google Drive</strong>.</li>
              </ol>
              <p className="text-[11px] opacity-80">
                Tip: Kalau status OAuth Consent Screen masih &ldquo;Testing&rdquo;, tambahkan email Google kamu di <em>Test users</em> (atau klik <em>Publish App</em> supaya refresh token tidak kedaluwarsa tiap 7 hari!).
              </p>
            </div>
          )}

          {/* Connected Banner */}
          {cfg?.gdrive.connected && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Terhubung sebagai {cfg.gdrive.email || 'Akun Google'}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Folder target: <strong>{cfg.gdrive.folder_name}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {cfg.gdrive.folder_url && (
                  <a
                    href={cfg.gdrive.folder_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Buka Folder
                  </a>
                )}
                {canWrite && (
                  <GlassButton
                    variant="glass"
                    size="sm"
                    disabled={disconnectGoogleMut.isPending}
                    onClick={() => disconnectGoogleMut.mutate()}
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    Putuskan
                  </GlassButton>
                )}
              </div>
            </div>
          )}

          {/* Redirect URI helper */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">
              Authorized Redirect URI (paste ke Google Cloud Console)
            </label>
            <div className="flex items-center gap-2">
              <GlassInput
                value={redirectUri}
                onChange={(e) => setRedirectUri(e.target.value)}
                placeholder={cfg?.gdrive.suggested_redirect_uri || 'https://api-saas.domainkamu.com/api/v1/backups/google/callback'}
                disabled={!canWrite}
                className="font-mono text-xs"
              />
              <GlassButton type="button" variant="glass" size="sm" onClick={copyRedirectUri}>
                <Copy className="h-3.5 w-3.5" />
                Salin
              </GlassButton>
            </div>
            {!redirectUri && effectiveRedirectUri && (
              <p className="text-[11px] text-[var(--muted-foreground)] break-all">
                Otomatis terdeteksi: <code className="select-all break-all">{effectiveRedirectUri}</code>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--foreground)]">
                Google Client ID
              </label>
              <GlassInput
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder={cfg?.gdrive.using_env_credentials ? '(Pakai dari .env VPS)' : 'xxxxx.apps.googleusercontent.com'}
                disabled={!canWrite}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--foreground)]">
                Google Client Secret
                {cfg?.gdrive.has_client_secret && (
                  <span className="ml-1.5 text-[11px] font-normal text-emerald-600 dark:text-emerald-400">
                    (Tersimpan terenkripsi)
                  </span>
                )}
              </label>
              <GlassInput
                type="password"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
                placeholder={cfg?.gdrive.has_client_secret ? 'Biarkan kosong jika tidak diubah' : 'GOCSPX-xxxx'}
                disabled={!canWrite}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">
              Nama Folder di Google Drive
            </label>
            <GlassInput
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="VPS Backups"
              disabled={!canWrite}
            />
          </div>

          {canWrite && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <GlassButton
                variant="glass"
                size="sm"
                disabled={saveDriveMut.isPending}
                onClick={() => saveDriveMut.mutate()}
              >
                <Save className="h-4 w-4" />
                {saveDriveMut.isPending ? 'Menyimpan...' : 'Simpan Kredensial'}
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                disabled={connectGoogleMut.isPending}
                onClick={() => connectGoogleMut.mutate()}
              >
                {connectGoogleMut.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CloudUpload className="h-4 w-4" />
                )}
                {cfg?.gdrive.connected ? 'Hubungkan Ulang Google Drive' : 'Hubungkan Google Drive'}
              </GlassButton>
            </div>
          )}
        </GlassCard>

        {/* Card 2: Flexible Schedule & Databases */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
                <CalendarClock className="h-4.5 w-4.5 text-[var(--accent)]" />
                Jadwal Otomatis &amp; Database
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Pilih frekuensi Harian, Mingguan, atau Bulanan sesuai WIB (Asia/Jakarta). File dump sementara di VPS langsung dihapus setelah upload ke Drive selesai.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                disabled={!canWrite}
                className="h-4 w-4 rounded accent-[var(--accent)]"
              />
              <span className="text-xs font-semibold text-[var(--foreground)]">
                {enabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </label>
          </div>

          {/* Frequency Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">Frekuensi Backup</label>
            <div className="grid grid-cols-3 gap-2">
              {FREQUENCIES.map((opt) => {
                const active = scheduleFrequency === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={!canWrite}
                    onClick={() => setScheduleFrequency(opt.value)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-not-allowed',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--foreground)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] opacity-80">{opt.desc}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Day/Date / Hour / Minute / Retention */}
          <div className={cn('grid grid-cols-2 gap-3', scheduleFrequency === 'daily' ? 'sm:grid-cols-3' : 'sm:grid-cols-4')}>
            {scheduleFrequency === 'weekly' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--foreground)]">Hari</label>
                <select
                  value={scheduleDay}
                  onChange={(e) => setScheduleDay(Number(e.target.value))}
                  disabled={!canWrite}
                  className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--foreground)]"
                >
                  {DAYS_ID.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {scheduleFrequency === 'monthly' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--foreground)]">Tanggal</label>
                <select
                  value={scheduleDayOfMonth}
                  onChange={(e) => setScheduleDayOfMonth(Number(e.target.value))}
                  disabled={!canWrite}
                  className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--foreground)]"
                >
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((dayNum) => (
                    <option key={dayNum} value={dayNum}>
                      Tanggal {dayNum}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--foreground)]">Jam (WIB)</label>
              <select
                value={scheduleHour}
                onChange={(e) => setScheduleHour(Number(e.target.value))}
                disabled={!canWrite}
                className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--foreground)]"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--foreground)]">Menit</label>
              <select
                value={scheduleMinute}
                onChange={(e) => setScheduleMinute(Number(e.target.value))}
                disabled={!canWrite}
                className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--foreground)]"
              >
                {[0, 15, 30, 45].map((m) => (
                  <option key={m} value={m}>
                    :{String(m).padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--foreground)]">Simpan (x/DB)</label>
              <GlassInput
                type="number"
                min={1}
                max={52}
                value={retentionCount}
                onChange={(e) => setRetentionCount(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
                disabled={!canWrite}
              />
            </div>
          </div>

          <p className="text-[11px] text-[var(--muted-foreground)]">
            Backup lama melebihi <strong>{retentionCount} versi terakhir</strong> per database akan otomatis dihapus dari Google Drive agar kuota tetap lega.
          </p>

          {/* Database Selector */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)]">
              <Database className="h-3.5 w-3.5 text-[var(--accent)]" />
              Database PostgreSQL yang Dibackup ({selectedDbs.length} dipilih)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-48 overflow-y-auto pr-1">
              {allDbEntries.map((dbItem) => {
                const checked = selectedDbs.includes(dbItem.name)
                return (
                  <div
                    key={dbItem.name}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors',
                      checked
                        ? 'border-[var(--accent)]/50 bg-[var(--accent)]/10'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)]',
                    )}
                  >
                    <label className="flex min-w-0 flex-1 items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDb(dbItem.name)}
                        disabled={!canWrite}
                        className="h-4 w-4 rounded accent-[var(--accent)]"
                      />
                      <span className="truncate font-mono font-medium text-[var(--foreground)]">
                        {dbItem.name}
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {dbItem.size_pretty && (
                        <span className="text-[11px] text-[var(--muted-foreground)]">
                          {dbItem.size_pretty}
                        </span>
                      )}
                      {canWrite && cfg?.gdrive.connected && (
                        <button
                          type="button"
                          title={`Backup ${dbItem.name} sekarang`}
                          disabled={cfg.is_running || runNowMut.isPending}
                          onClick={() => runNowMut.mutate(dbItem.name)}
                          className="rounded-lg p-1 text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent)] cursor-pointer disabled:opacity-40"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {canWrite && (
              <div className="flex items-center gap-2 pt-1">
                <GlassInput
                  value={customDbInput}
                  onChange={(e) => setCustomDbInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addCustomDb()
                    }
                  }}
                  placeholder="Tambah nama database lain..."
                  className="text-xs"
                />
                <GlassButton type="button" variant="glass" size="sm" onClick={addCustomDb}>
                  <Plus className="h-3.5 w-3.5" />
                  Tambah
                </GlassButton>
              </div>
            )}
          </div>

          {canWrite && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <GlassButton
                variant="primary"
                size="sm"
                disabled={saveScheduleMut.isPending}
                onClick={() => saveScheduleMut.mutate()}
              >
                <Save className="h-4 w-4" />
                {saveScheduleMut.isPending ? 'Menyimpan...' : 'Simpan Jadwal'}
              </GlassButton>
              <span className="text-[11px] text-[var(--muted-foreground)]">
                Format: <code>pg_dump -Fc -Z 6</code> (siap <code>pg_restore</code>)
              </span>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Card 2.5: WhatsApp Notification via WAHA */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <MessageCircle className="h-4.5 w-4.5 text-emerald-500" />
              Notifikasi WhatsApp (WAHA)
              {cfg?.whatsapp?.enabled && cfg?.whatsapp?.ready && (
                <GlassBadge tone="success">Aktif</GlassBadge>
              )}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Kirim laporan otomatis ke WhatsApp setiap backup selesai atau gagal (lengkap ukuran file, durasi, &amp; link Google Drive).
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={waEnabled}
              onChange={(e) => setWaEnabled(e.target.checked)}
              disabled={!canWrite}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            <span className="text-xs font-semibold text-[var(--foreground)]">
              {waEnabled ? 'Aktif' : 'Nonaktif'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">
              WAHA URL
            </label>
            <GlassInput
              value={waUrl}
              onChange={(e) => setWaUrl(e.target.value)}
              placeholder="http://waha-money-tracking:3000"
              disabled={!canWrite}
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">
              WAHA API Key
              {cfg?.whatsapp?.has_api_key && (
                <span className="ml-1.5 text-[11px] font-normal text-emerald-600 dark:text-emerald-400">
                  (Tersimpan)
                </span>
              )}
            </label>
            <GlassInput
              type="password"
              value={waApiKey}
              onChange={(e) => setWaApiKey(e.target.value)}
              placeholder={cfg?.whatsapp?.has_api_key ? 'Kosongkan jika tidak diubah' : 'Isi WAHA_API_KEY'}
              disabled={!canWrite}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">
              Session WAHA
            </label>
            <GlassInput
              value={waSession}
              onChange={(e) => setWaSession(e.target.value)}
              placeholder="default"
              disabled={!canWrite}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--foreground)]">
              Nomor WA / ID Grup Tujuan
            </label>
            <GlassInput
              value={waTargetChatId}
              onChange={(e) => setWaTargetChatId(e.target.value)}
              placeholder="082335530022 atau 120363...@g.us"
              disabled={!canWrite}
            />
          </div>
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <GlassButton
              variant="primary"
              size="sm"
              disabled={saveWaMut.isPending}
              onClick={() => saveWaMut.mutate()}
            >
              <Save className="h-4 w-4" />
              {saveWaMut.isPending ? 'Menyimpan...' : 'Simpan Pengaturan WA'}
            </GlassButton>
            <GlassButton
              variant="glass"
              size="sm"
              disabled={testWaMut.isPending || (!waUrl.trim() && !cfg?.whatsapp?.effective_waha_url) || !waTargetChatId.trim()}
              onClick={() => testWaMut.mutate()}
            >
              {testWaMut.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Kirim Pesan Tes WA
            </GlassButton>
            <span className="text-[11px] text-[var(--muted-foreground)]">
              Tip: Di VPS Docker pakai <code>http://waha-money-tracking:3000</code> (satu network <code>infra_net</code>).
            </span>
          </div>
        )}
      </GlassCard>

      {/* Card 3: Backup History */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--foreground)]">Riwayat Backup</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Setiap file dump otomatis terunggah ke Google Drive dan tercatat di sini.
            </p>
          </div>
          {(runsMeta?.total ?? 0) > 0 && (
            <span className="text-xs text-[var(--muted-foreground)]">
              Total {runsMeta?.total ?? 0} riwayat
            </span>
          )}
        </div>

        {runsQuery.isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <GlassSkeleton key={i} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : runs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
            <CloudUpload className="mx-auto h-8 w-8 text-[var(--muted-foreground)]/60" />
            <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Belum ada riwayat backup</p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              Hubungkan Google Drive lalu klik <strong>Backup Sekarang</strong> untuk mencoba backup pertama.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--muted-foreground)]">
                  <th className="py-2.5 pr-3 font-medium">Waktu</th>
                  <th className="py-2.5 pr-3 font-medium">Database</th>
                  <th className="py-2.5 pr-3 font-medium">Pemicu</th>
                  <th className="py-2.5 pr-3 font-medium">Ukuran</th>
                  <th className="py-2.5 pr-3 font-medium">Durasi</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/60">
                {runs.map((run) => {
                  const badge = runStatusBadge(run.status)
                  return (
                    <tr key={run.id} className="hover:bg-[var(--surface-hover)]/40">
                      <td className="py-3 pr-3 whitespace-nowrap text-[var(--foreground)]">
                        {formatWib(run.started_at)}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-mono font-semibold text-[var(--foreground)]">
                          {run.database_name}
                        </div>
                        {run.file_name && (
                          <div className="max-w-[220px] truncate text-[11px] text-[var(--muted-foreground)]">
                            {run.file_name}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <GlassBadge tone={run.trigger_type === 'scheduled' ? 'info' : 'neutral'}>
                          {run.trigger_type === 'scheduled' ? 'Otomatis' : 'Manual'}
                        </GlassBadge>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap text-[var(--foreground)]">
                        {formatBytes(run.file_size_bytes)}
                        {run.pruned_count > 0 && (
                          <span className="ml-1 text-[11px] text-[var(--muted-foreground)]">
                            (-{run.pruned_count} lama)
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap text-[var(--muted-foreground)]">
                        {formatDuration(run.duration_ms)}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-1.5">
                          <GlassBadge tone={badge.tone}>
                            {run.status === 'running' && (
                              <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                            )}
                            {badge.label}
                          </GlassBadge>
                        </div>
                        {run.error_message && (
                          <p
                            title={run.error_message}
                            className="mt-1 flex max-w-[260px] items-start gap-1 text-[11px] text-rose-500 line-clamp-2"
                          >
                            <XCircle className="mt-0.5 h-3 w-3 shrink-0" />
                            <span>{run.error_message}</span>
                          </p>
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {run.drive_web_url && (
                            <a
                              href={run.drive_web_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Drive
                            </a>
                          )}
                          {canWrite && run.status !== 'running' && (
                            <button
                              type="button"
                              title="Hapus riwayat (dan file di Drive)"
                              disabled={deleteRunMut.isPending}
                              onClick={() => {
                                const delDrive = Boolean(
                                  run.drive_file_id
                                    && window.confirm('Hapus juga file backup-nya di Google Drive?\nOK = Hapus riwayat + file Drive\nCancel = Hanya hapus riwayat'),
                                )
                                deleteRunMut.mutate({ id: run.id, deleteFromDrive: delDrive })
                              }}
                              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {(runsMeta?.total_pages ?? 0) > 1 && (
          <div className="flex items-center justify-between pt-2 text-xs text-[var(--muted-foreground)]">
            <span>
              Halaman {runsMeta?.page ?? runsPage} dari {runsMeta?.total_pages ?? 1}
            </span>
            <div className="flex items-center gap-2">
              <GlassButton
                variant="glass"
                size="sm"
                disabled={runsPage <= 1}
                onClick={() => setRunsPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </GlassButton>
              <GlassButton
                variant="glass"
                size="sm"
                disabled={runsPage >= (runsMeta?.total_pages ?? 1)}
                onClick={() => setRunsPage((p) => p + 1)}
              >
                Berikutnya
              </GlassButton>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  )
}
