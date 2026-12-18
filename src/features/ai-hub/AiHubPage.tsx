import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  AlertTriangle,
  Bot,
  Boxes,
  Copy,
  KeyRound,
  Loader2,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Route,
  Save,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { aiHubApi, type AiHubProvider } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassSkeleton } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

type TabKey = 'providers' | 'apps' | 'waha' | 'logs'

function formatWib(iso: string): string {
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

function ProviderCard({
  provider,
  canWrite,
  onUpdated,
}: {
  provider: AiHubProvider
  canWrite: boolean
  onUpdated: () => void
}) {
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState(provider.default_model)
  const [priority, setPriority] = useState(provider.priority)
  const [enabled, setEnabled] = useState(provider.is_enabled)

  const saveMut = useMutation({
    mutationFn: () =>
      aiHubApi.upsertProvider({
        code: provider.code,
        default_model: model.trim() || provider.default_model,
        priority: Number(priority) || 1,
        is_enabled: enabled,
        ...(apiKey.trim() ? { api_key: apiKey.trim() } : {}),
      }),
    onSuccess: () => {
      setApiKey('')
      toast.success(`Provider ${provider.name} disimpan.`)
      onUpdated()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testMut = useMutation({
    mutationFn: () => aiHubApi.testProvider(provider.code),
    onSuccess: (res) => {
      toast.success(`${res.provider} (${res.model}) OK dalam ${res.latency_ms} ms: "${res.text.slice(0, 40)}"`)
      onUpdated()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <GlassCard className="p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">{provider.name}</h3>
            <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--muted-foreground)]">
              {provider.code}
            </code>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {provider.supports_vision && <GlassBadge tone="info" showIcon={false}>Vision</GlassBadge>}
            {provider.supports_audio && <GlassBadge tone="info" showIcon={false}>Audio VN</GlassBadge>}
            {provider.supports_tools && <GlassBadge tone="neutral" showIcon={false}>Tools</GlassBadge>}
          </div>
        </div>
        <GlassBadge tone={provider.ready ? 'success' : 'neutral'} showIcon={false}>
          {provider.ready ? 'Siap Pakai' : provider.is_enabled ? 'Butuh API Key' : 'Nonaktif'}
        </GlassBadge>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <div className="space-y-1 sm:col-span-6">
          <label className="text-[11px] font-medium text-[var(--muted-foreground)]">
            API Key {provider.has_api_key ? '(Tersimpan di DB)' : provider.has_env_fallback ? '(Dari .env)' : ''}
          </label>
          <GlassInput
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={provider.has_api_key ? 'Kosongkan jika tidak diubah' : 'Tempel API Key...'}
            disabled={!canWrite}
            className="text-xs"
          />
        </div>
        <div className="space-y-1 sm:col-span-4">
          <label className="text-[11px] font-medium text-[var(--muted-foreground)]">Model Default</label>
          <GlassInput
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={!canWrite}
            className="font-mono text-xs"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-[11px] font-medium text-[var(--muted-foreground)]">Prioritas</label>
          <GlassInput
            type="number"
            min={1}
            max={99}
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value) || 1)}
            disabled={!canWrite}
            className="text-xs"
          />
        </div>
      </div>

      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            <span>Aktifkan</span>
          </label>
          <div className="flex items-center gap-2">
            <GlassButton
              variant="glass"
              size="sm"
              disabled={!provider.ready || testMut.isPending}
              onClick={() => testMut.mutate()}
            >
              {testMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Tes AI
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              disabled={saveMut.isPending}
              onClick={() => saveMut.mutate()}
            >
              <Save className="h-3.5 w-3.5" />
              Simpan
            </GlassButton>
          </div>
        </div>
      )}
    </GlassCard>
  )
}

export function AiHubPage() {
  const qc = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const canWrite = user?.role === 'superadmin' || user?.role === 'operator'
  const [tab, setTab] = useState<TabKey>('providers')

  // Create App state
  const [appCode, setAppCode] = useState('')
  const [appName, setAppName] = useState('')
  const [appWebhookUrl, setAppWebhookUrl] = useState('')
  const [appWebhookSecret, setAppWebhookSecret] = useState('')
  const [freshAppKey, setFreshAppKey] = useState<{ code: string; key: string } | null>(null)

  // Create WAHA state
  const [wahaCode, setWahaCode] = useState('')
  const [wahaName, setWahaName] = useState('')
  const [wahaBaseUrl, setWahaBaseUrl] = useState('http://waha-money-tracking:3000')
  const [wahaApiKey, setWahaApiKey] = useState('')
  const [testWaInstance, setTestWaInstance] = useState('')
  const [testWaTo, setTestWaTo] = useState('')

  // Create Routing Rule state
  const [ruleName, setRuleName] = useState('')
  const [ruleWahaId, setRuleWahaId] = useState('')
  const [ruleAppId, setRuleAppId] = useState('')
  const [ruleMatchType, setRuleMatchType] = useState<'all' | 'group' | 'phone' | 'prefix'>('all')
  const [ruleMatchValue, setRuleMatchValue] = useState('')
  const [ruleAutoVn, setRuleAutoVn] = useState(false)

  const statusQuery = useQuery({
    queryKey: ['ai-hub', 'status'],
    queryFn: () => aiHubApi.status(),
  })

  const hubOnline = Boolean(statusQuery.data?.connected)

  const overviewQuery = useQuery({
    queryKey: ['ai-hub', 'overview'],
    queryFn: () => aiHubApi.overview(),
    enabled: hubOnline,
    refetchInterval: 30_000,
  })

  const rulesQuery = useQuery({
    queryKey: ['ai-hub', 'rules'],
    queryFn: () => aiHubApi.listRules(),
    enabled: hubOnline && tab === 'waha',
  })

  const aiLogsQuery = useQuery({
    queryKey: ['ai-hub', 'logs-ai'],
    queryFn: () => aiHubApi.aiLogs(40),
    enabled: hubOnline && tab === 'logs',
  })

  const waLogsQuery = useQuery({
    queryKey: ['ai-hub', 'logs-wa'],
    queryFn: () => aiHubApi.waLogs(40),
    enabled: hubOnline && tab === 'logs',
  })

  const refreshAll = () => qc.invalidateQueries({ queryKey: ['ai-hub'] })

  const createAppMut = useMutation({
    mutationFn: () =>
      aiHubApi.createApp({
        code: appCode.trim(),
        name: appName.trim(),
        webhook_url: appWebhookUrl.trim() || undefined,
        webhook_secret: appWebhookSecret.trim() || undefined,
      }),
    onSuccess: (res) => {
      if (res.api_key) setFreshAppKey({ code: res.code, key: res.api_key })
      setAppCode('')
      setAppName('')
      setAppWebhookUrl('')
      setAppWebhookSecret('')
      toast.success(`Project "${res.name}" didaftarkan! Salin App Key di bawah.`)
      refreshAll()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const rotateKeyMut = useMutation({
    mutationFn: (id: string) => aiHubApi.rotateAppKey(id),
    onSuccess: (res) => {
      if (res.api_key) setFreshAppKey({ code: res.code, key: res.api_key })
      toast.success(`App Key untuk "${res.code}" dibuat ulang!`)
      refreshAll()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteAppMut = useMutation({
    mutationFn: (id: string) => aiHubApi.deleteApp(id),
    onSuccess: () => {
      toast.success('Project dihapus.')
      refreshAll()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const createWahaMut = useMutation({
    mutationFn: () =>
      aiHubApi.createWaha({
        code: wahaCode.trim(),
        name: wahaName.trim(),
        base_url: wahaBaseUrl.trim(),
        api_key: wahaApiKey.trim() || undefined,
      }),
    onSuccess: () => {
      setWahaCode('')
      setWahaName('')
      setWahaApiKey('')
      toast.success('WAHA instance ditambahkan!')
      refreshAll()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteWahaMut = useMutation({
    mutationFn: (id: string) => aiHubApi.deleteWaha(id),
    onSuccess: () => {
      toast.success('WAHA instance dihapus.')
      refreshAll()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const checkWahaMut = useMutation({
    mutationFn: (code: string) => aiHubApi.wahaHealth(code),
    onSuccess: (res) => {
      const s = res.sessions[0]
      toast.info(`WAHA status: ${res.status.toUpperCase()}${s ? ` · Sesi ${s.name}: ${s.status}` : ''}`)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testWaSendMut = useMutation({
    mutationFn: () =>
      aiHubApi.wahaTestSend({
        instance_code: testWaInstance || undefined,
        chat_id: testWaTo.trim(),
      }),
    onSuccess: (res) => toast.success(`Pesan tes WA terkirim ke ${res.chat_id}!`),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const createRuleMut = useMutation({
    mutationFn: () =>
      aiHubApi.createRule({
        name: ruleName.trim(),
        waha_instance_id: ruleWahaId,
        app_id: ruleAppId,
        match_type: ruleMatchType,
        match_value: ruleMatchType === 'all' ? null : ruleMatchValue.trim() || null,
        auto_transcribe_vn: ruleAutoVn,
      }),
    onSuccess: () => {
      setRuleName('')
      setRuleMatchValue('')
      toast.success('Routing rule WA ditambahkan!')
      refreshAll()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteRuleMut = useMutation({
    mutationFn: (id: string) => aiHubApi.deleteRule(id),
    onSuccess: () => {
      toast.success('Routing rule dihapus.')
      refreshAll()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const copyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val)
      toast.success(`${label} disalin!`)
    } catch {
      toast.error(`Gagal menyalin ${label}.`)
    }
  }

  const ov = overviewQuery.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI & WhatsApp Hub"
        description="Pusat kendali 1 pintu untuk AI Gateway (Gemini, OpenAI, Groq, DeepSeek) & routing Bot WhatsApp (WAHA) lintas semua project."
        actions={
          <GlassButton variant="glass" size="sm" onClick={refreshAll}>
            <RefreshCw className={cn('h-4 w-4', (statusQuery.isFetching || overviewQuery.isFetching) && 'animate-spin')} />
            Refresh
          </GlassButton>
        }
      />

      {/* Connection Status Warning if api-ai-hub is not configured/running */}
      {statusQuery.data && !statusQuery.data.connected && (
        <GlassCard className="p-5 border-amber-500/40 bg-amber-500/10 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-amber-600 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>api-ai-hub belum terhubung</span>
          </div>
          <p className="text-[var(--muted-foreground)]">
            {statusQuery.data.error || 'Pastikan container api-ai-hub sudah berjalan di infra_net.'}
          </p>
          <p className="font-mono text-[11px] text-[var(--foreground)]">
            Set di ~/api/api-saas/.env: <code>AI_HUB_URL=http://api-ai-hub:9090</code> &amp; <code>AI_HUB_ADMIN_KEY=...</code>
          </p>
        </GlassCard>
      )}

      {hubOnline && (
        <>
          {/* KPI Strip */}
          {overviewQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => <GlassSkeleton key={i} className="h-24 rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span>Provider AI Siap</span>
                  <Sparkles className="h-4 w-4 text-[var(--primary)]" />
                </div>
                <p className="mt-2 text-2xl font-bold">{ov?.summary.active_providers_count ?? 0}</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">Auto-fallback by prioritas</p>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span>Project Terhubung</span>
                  <Boxes className="h-4 w-4 text-sky-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">{ov?.summary.apps_count ?? 0}</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {ov?.summary.routing_rules_count ?? 0} routing rule WA aktif
                </p>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span>AI Calls (24 Jam)</span>
                  <Bot className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">{ov?.ai_24h.total ?? 0}</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {(ov?.ai_24h.total_tokens ?? 0).toLocaleString('id-ID')} token · avg {ov?.ai_24h.avg_latency_ms ?? 0}ms
                </p>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span>Pesan WA (24 Jam)</span>
                  <MessageCircle className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {(ov?.wa_24h.inbound ?? 0) + (ov?.wa_24h.outbound ?? 0)}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {ov?.wa_24h.inbound ?? 0} masuk · {ov?.wa_24h.outbound ?? 0} keluar
                </p>
              </GlassCard>
            </div>
          )}

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'providers', label: 'Provider AI & Fallback', icon: Sparkles },
                { id: 'apps', label: `Project & App Keys (${ov?.apps.length ?? 0})`, icon: KeyRound },
                { id: 'waha', label: `WAHA & Routing (${ov?.waha_instances.length ?? 0})`, icon: Route },
                { id: 'logs', label: 'Log AI & WA', icon: Activity },
              ] as const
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

          {/* TAB 1: PROVIDERS */}
          {tab === 'providers' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {(ov?.providers || []).map((p) => (
                <ProviderCard key={p.id} provider={p} canWrite={canWrite} onUpdated={refreshAll} />
              ))}
            </div>
          )}

          {/* TAB 2: APPS & KEYS */}
          {tab === 'apps' && (
            <div className="space-y-4">
              {freshAppKey && (
                <GlassCard className="p-4 border-emerald-500/40 bg-emerald-500/10 space-y-2">
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    App Key baru untuk <code>{freshAppKey.code}</code> (salin sekarang, tidak ditampilkan lagi):
                  </p>
                  <div className="flex items-center gap-2">
                    <GlassInput value={freshAppKey.key} readOnly className="font-mono text-xs" />
                    <GlassButton variant="primary" size="sm" onClick={() => copyText(freshAppKey.key, 'App Key')}>
                      <Copy className="h-3.5 w-3.5" />
                      Salin
                    </GlassButton>
                  </div>
                </GlassCard>
              )}

              {canWrite && (
                <GlassCard className="p-4 space-y-3">
                  <h3 className="text-sm font-semibold">Daftarkan Project / Aplikasi Baru</h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    <GlassInput
                      value={appCode}
                      onChange={(e) => setAppCode(e.target.value)}
                      placeholder="Kode app (cth: money-tracking)"
                      className="font-mono text-xs"
                    />
                    <GlassInput
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      placeholder="Nama project (cth: Chilo Money)"
                      className="text-xs"
                    />
                    <GlassInput
                      value={appWebhookUrl}
                      onChange={(e) => setAppWebhookUrl(e.target.value)}
                      placeholder="Webhook WA tujuan (opsional)"
                      className="font-mono text-xs"
                    />
                    <GlassInput
                      value={appWebhookSecret}
                      onChange={(e) => setAppWebhookSecret(e.target.value)}
                      placeholder="Webhook Secret (opsional)"
                      className="text-xs"
                    />
                  </div>
                  <GlassButton
                    variant="primary"
                    size="sm"
                    disabled={!appCode.trim() || !appName.trim() || createAppMut.isPending}
                    onClick={() => createAppMut.mutate()}
                  >
                    <Plus className="h-4 w-4" />
                    Buat Project &amp; Generate Key
                  </GlassButton>
                </GlassCard>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {(ov?.apps || []).map((a) => (
                  <GlassCard key={a.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold">{a.name}</h4>
                        <p className="font-mono text-[11px] text-[var(--muted-foreground)]">
                          code: {a.code} · key: {a.api_key_prefix}
                        </p>
                      </div>
                      <GlassBadge tone={a.is_active ? 'success' : 'neutral'} showIcon={false}>
                        {a.is_active ? 'Aktif' : 'Nonaktif'}
                      </GlassBadge>
                    </div>
                    {a.webhook_url && (
                      <p className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-[11px] break-all text-[var(--muted-foreground)]">
                        Webhook: {a.webhook_url}
                      </p>
                    )}
                    {canWrite && (
                      <div className="flex items-center gap-2 pt-1">
                        <GlassButton variant="glass" size="sm" onClick={() => rotateKeyMut.mutate(a.id)}>
                          <KeyRound className="h-3.5 w-3.5" />
                          Rotate Key
                        </GlassButton>
                        <button
                          type="button"
                          onClick={() => deleteAppMut.mutate(a.id)}
                          className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </GlassCard>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: WAHA & ROUTING RULES */}
          {tab === 'waha' && (
            <div className="space-y-4">
              {canWrite && (
                <GlassCard className="p-4 space-y-3">
                  <h3 className="text-sm font-semibold">Tambah WAHA Instance (Nomor WA)</h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    <GlassInput
                      value={wahaCode}
                      onChange={(e) => setWahaCode(e.target.value)}
                      placeholder="Kode (cth: main)"
                      className="font-mono text-xs"
                    />
                    <GlassInput
                      value={wahaName}
                      onChange={(e) => setWahaName(e.target.value)}
                      placeholder="Nama (cth: WA Bot Utama)"
                      className="text-xs"
                    />
                    <GlassInput
                      value={wahaBaseUrl}
                      onChange={(e) => setWahaBaseUrl(e.target.value)}
                      placeholder="http://waha-money-tracking:3000"
                      className="font-mono text-xs"
                    />
                    <GlassInput
                      type="password"
                      value={wahaApiKey}
                      onChange={(e) => setWahaApiKey(e.target.value)}
                      placeholder="WAHA_API_KEY"
                      className="text-xs"
                    />
                  </div>
                  <GlassButton
                    variant="primary"
                    size="sm"
                    disabled={!wahaCode.trim() || !wahaName.trim() || !wahaBaseUrl.trim() || createWahaMut.isPending}
                    onClick={() => createWahaMut.mutate()}
                  >
                    <Plus className="h-4 w-4" />
                    Tambah WAHA Instance
                  </GlassButton>
                </GlassCard>
              )}

              {/* WAHA Instances list */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {(ov?.waha_instances || []).map((w) => {
                  const hookUrl = `${statusQuery.data?.url || 'http://api-ai-hub:9090'}/api/v1/wa/webhook/${w.code}${w.webhook_secret ? `?secret=${w.webhook_secret}` : ''}`
                  return (
                    <GlassCard key={w.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold">{w.name}</h4>
                          <p className="font-mono text-[11px] text-[var(--muted-foreground)] break-all">
                            {w.code} · {w.base_url} (sesi: {w.default_session})
                          </p>
                        </div>
                        <GlassBadge tone={w.is_active ? 'success' : 'neutral'} showIcon={false}>
                          {w.is_active ? 'Aktif' : 'Nonaktif'}
                        </GlassBadge>
                      </div>
                      <div className="flex items-center gap-2">
                        <GlassInput value={hookUrl} readOnly className="font-mono text-[11px]" />
                        <GlassButton variant="glass" size="sm" onClick={() => copyText(hookUrl, 'Webhook URL')}>
                          <Copy className="h-3.5 w-3.5" />
                        </GlassButton>
                      </div>
                      <div className="flex items-center gap-2">
                        <GlassButton variant="glass" size="sm" onClick={() => checkWahaMut.mutate(w.code)}>
                          <Play className="h-3.5 w-3.5" />
                          Cek Sesi
                        </GlassButton>
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => deleteWahaMut.mutate(w.id)}
                            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </GlassCard>
                  )
                })}
              </div>

              {/* Quick WA Test Send */}
              {canWrite && (ov?.waha_instances?.length ?? 0) > 0 && (
                <GlassCard className="p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold">Tes Kirim WA Lewat AI Hub</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={testWaInstance}
                      onChange={(e) => setTestWaInstance(e.target.value)}
                      className="glass-input h-10 rounded-xl px-3 text-xs text-[var(--foreground)]"
                    >
                      <option value="">Instance Default</option>
                      {(ov?.waha_instances || []).map((w) => (
                        <option key={w.id} value={w.code}>{w.name} ({w.code})</option>
                      ))}
                    </select>
                    <GlassInput
                      value={testWaTo}
                      onChange={(e) => setTestWaTo(e.target.value)}
                      placeholder="Nomor WA (08xxx) atau ID Grup (@g.us)"
                      className="flex-1 min-w-[200px] text-xs"
                    />
                    <GlassButton
                      variant="primary"
                      size="sm"
                      disabled={!testWaTo.trim() || testWaSendMut.isPending}
                      onClick={() => testWaSendMut.mutate()}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Kirim Tes
                    </GlassButton>
                  </div>
                </GlassCard>
              )}

              {/* Routing Rules */}
              <GlassCard className="p-4 space-y-3">
                <h3 className="text-sm font-semibold">Aturan Routing Webhook WA → Project</h3>
                {canWrite && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
                    <GlassInput
                      value={ruleName}
                      onChange={(e) => setRuleName(e.target.value)}
                      placeholder="Nama rule"
                      className="text-xs"
                    />
                    <select
                      value={ruleWahaId}
                      onChange={(e) => setRuleWahaId(e.target.value)}
                      className="glass-input h-10 rounded-xl px-3 text-xs text-[var(--foreground)]"
                    >
                      <option value="">-- WAHA --</option>
                      {(ov?.waha_instances || []).map((w) => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                    <select
                      value={ruleAppId}
                      onChange={(e) => setRuleAppId(e.target.value)}
                      className="glass-input h-10 rounded-xl px-3 text-xs text-[var(--foreground)]"
                    >
                      <option value="">-- Project Tujuan --</option>
                      {(ov?.apps || []).map((a) => (
                        <option key={a.id} value={a.id}>{a.name} ({a.code})</option>
                      ))}
                    </select>
                    <select
                      value={ruleMatchType}
                      onChange={(e) => setRuleMatchType(e.target.value as 'all' | 'group' | 'phone' | 'prefix')}
                      className="glass-input h-10 rounded-xl px-3 text-xs text-[var(--foreground)]"
                    >
                      <option value="all">Semua Pesan</option>
                      <option value="group">Grup Tertentu (@g.us)</option>
                      <option value="phone">Nomor HP Tertentu</option>
                      <option value="prefix">Prefix (cth: /server)</option>
                    </select>
                    <GlassInput
                      value={ruleMatchValue}
                      onChange={(e) => setRuleMatchValue(e.target.value)}
                      placeholder={ruleMatchType === 'all' ? '(otomatis semua)' : 'Nilai match...'}
                      disabled={ruleMatchType === 'all'}
                      className="text-xs"
                    />
                    <GlassButton
                      variant="primary"
                      size="sm"
                      disabled={!ruleName.trim() || !ruleWahaId || !ruleAppId || createRuleMut.isPending}
                      onClick={() => createRuleMut.mutate()}
                      className="h-10"
                    >
                      <Plus className="h-4 w-4" />
                      Tambah
                    </GlassButton>
                  </div>
                )}
                {canWrite && (
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--muted-foreground)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ruleAutoVn}
                      onChange={(e) => setRuleAutoVn(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--accent)]"
                    />
                    Otomatis transkrip Voice Note (VN) di AI Hub sebelum diteruskan ke project
                  </label>
                )}

                <div className="divide-y divide-[var(--border-subtle)]/70 text-xs">
                  {(rulesQuery.data || []).length === 0 ? (
                    <p className="py-4 text-[var(--muted-foreground)]">Belum ada routing rule.</p>
                  ) : (
                    (rulesQuery.data || []).map((r) => (
                      <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="font-semibold">
                            {r.name} · <span className="font-mono text-[var(--primary)]">{r.waha_instance_code} → {r.app_code}</span>
                          </p>
                          <p className="text-[11px] text-[var(--muted-foreground)]">
                            Match: <strong>{r.match_type}</strong> {r.match_value ? `(${r.match_value})` : ''}
                            {r.auto_transcribe_vn ? ' · Auto-VN' : ''} · Prioritas #{r.priority}
                          </p>
                        </div>
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => deleteRuleMut.mutate(r.id)}
                            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </GlassCard>
            </div>
          )}

          {/* TAB 4: LOGS */}
          {tab === 'logs' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <GlassCard className="p-4 space-y-3">
                <h3 className="text-sm font-semibold">Log Pemakaian AI Terbaru</h3>
                <div className="max-h-[420px] overflow-y-auto divide-y divide-[var(--border-subtle)]/60 text-xs">
                  {(aiLogsQuery.data || []).length === 0 ? (
                    <p className="py-6 text-center text-[var(--muted-foreground)]">Belum ada panggilan AI.</p>
                  ) : (
                    (aiLogsQuery.data || []).map((l) => (
                      <div key={l.id} className="py-2 space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <GlassBadge tone={l.status === 'success' ? 'success' : 'destructive'} showIcon={false}>
                              {l.status}
                            </GlassBadge>
                            <span className="font-mono font-semibold">{l.app_code}</span>
                            <span className="text-[var(--muted-foreground)]">{l.operation}</span>
                          </div>
                          <span className="text-[11px] text-[var(--muted-foreground)]">{l.latency_ms}ms</span>
                        </div>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {l.provider_code || '-'} / {l.model || '-'} · {l.total_tokens ?? 0} tok · {formatWib(l.created_at)}
                        </p>
                        {l.error_message && <p className="text-[11px] text-rose-500 break-words">{l.error_message}</p>}
                      </div>
                    ))
                  )}
                </div>
              </GlassCard>

              <GlassCard className="p-4 space-y-3">
                <h3 className="text-sm font-semibold">Log Pesan WA Terbaru</h3>
                <div className="max-h-[420px] overflow-y-auto divide-y divide-[var(--border-subtle)]/60 text-xs">
                  {(waLogsQuery.data || []).length === 0 ? (
                    <p className="py-6 text-center text-[var(--muted-foreground)]">Belum ada log WA.</p>
                  ) : (
                    (waLogsQuery.data || []).map((l) => (
                      <div key={l.id} className="py-2 space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <GlassBadge tone={l.status === 'failed' ? 'destructive' : l.direction === 'in' ? 'info' : 'success'} showIcon={false}>
                              {l.direction === 'in' ? 'MASUK' : 'KELUAR'} · {l.status}
                            </GlassBadge>
                            <span className="font-mono font-semibold">{l.app_code || '-'}</span>
                          </div>
                          <span className="text-[11px] text-[var(--muted-foreground)]">{formatWib(l.created_at)}</span>
                        </div>
                        <p className="text-[11px] text-[var(--muted-foreground)] break-words">
                          [{l.waha_instance_code}] {l.chat_id}: {l.body_preview || '-'}
                        </p>
                        {l.error_message && <p className="text-[11px] text-rose-500 break-words">{l.error_message}</p>}
                      </div>
                    ))
                  )}
                </div>
              </GlassCard>
            </div>
          )}
        </>
      )}
    </div>
  )
}
