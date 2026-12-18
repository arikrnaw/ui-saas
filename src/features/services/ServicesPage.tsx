import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, Boxes, Loader2, Pencil, PlugZap, Plus, Server, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deploymentsApi, servicesApi } from '@/services/api'
import { useI18n } from '@/i18n'
import type { ServiceItem } from '@/types/api'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  GlassButton,
  GlassCard,
  GlassInput,
  GlassTextarea,
} from '@/components/glass/glass-surfaces'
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
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { Checkbox, Label } from '@/components/ui/primitives'

const EMPTY_FORM = {
  code: '',
  name: '',
  internal_url: 'http://localhost:9071/internal',
  provisioning_key: '',
  db_prefix: '',
  description: '',
  default_system_username: 'saas.support',
  default_pool_max: 5,
  status: 'active' as 'active' | 'maintenance' | 'disabled',
  is_default: false,
}

export function ServicesPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { t, tx } = useI18n()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ServiceItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const { data, isLoading } = useQuery({ queryKey: ['services'], queryFn: () => servicesApi.list() })
  const services = data?.data || []

  const { data: globalDeploys } = useQuery({
    queryKey: ['deployments', 'global'],
    queryFn: () => deploymentsApi.list({ limit: 20 }),
    staleTime: 10_000,
  })
  const activeBuilds = globalDeploys?.active_builds || []

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setOpen(true)
  }

  const openEdit = (svc: ServiceItem) => {
    setEditing(svc)
    setForm({
      code: svc.code,
      name: svc.name,
      internal_url: svc.internal_url,
      provisioning_key: '',
      db_prefix: svc.db_prefix,
      description: svc.description || '',
      default_system_username: svc.default_system_username || 'saas.support',
      default_pool_max: svc.default_pool_max || 5,
      status: svc.status,
      is_default: Boolean(svc.is_default),
    })
    setOpen(true)
  }

  const saveMut = useMutation({
    mutationFn: () => {
      if (editing) {
        return servicesApi.update(editing.id, {
          name: form.name,
          internal_url: form.internal_url,
          ...(form.provisioning_key.trim() ? { provisioning_key: form.provisioning_key.trim() } : {}),
          description: form.description || null,
          default_system_username: form.default_system_username,
          default_pool_max: form.default_pool_max,
          status: form.status,
          is_default: form.is_default,
        })
      }
      return servicesApi.create({
        ...form,
        provisioning_key: form.provisioning_key.trim() || undefined,
        db_prefix: form.db_prefix || form.code.replace(/[^a-z0-9_]/g, '_'),
      })
    },
    onSuccess: () => {
      toast.success(
        editing ? 'Service berhasil diperbarui' : 'Service api-kind-saas berhasil didaftarkan',
      )
      qc.invalidateQueries({ queryKey: ['services'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => servicesApi.remove(id),
    onSuccess: () => {
      toast.success('Service dihapus')
      qc.invalidateQueries({ queryKey: ['services'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleTest = async (id: string, code: string) => {
    setTestingId(id)
    try {
      const res = await servicesApi.testConnection(id)
      if (res.ok) {
        toast.success(
          `${code} terhubung (${res.latency_ms}ms) • latest: ${res.migrations?.latest_version || '-'}`,
        )
      } else {
        toast.error(`${code} gagal: ${res.error?.message || 'Tidak terjangkau'}`)
      }
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setTestingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Registry api-kind-saas', 'api-kind-saas Registry')}
        title={t('nav.services')}
        description={tx(
          'Daftarkan dan kelola berbagai instance aplikasi api-kind-saas lintas server beserta konfigurasi prefix DB dan connection pool.',
          'Register and manage api-kind-saas application instances across servers with DB prefixes and connection pool limits.',
        )}
        actions={
          <GlassButton variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> {tx('Daftarkan Layanan', 'Register Service')}
          </GlassButton>
        }
      />

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
        </div>
      )}

      {!isLoading && services.length === 0 && (
        <GlassCard padding="lg">
          <GlassEmptyState
            title="Belum ada service terdaftar"
            description="Tambahkan instance api-kind-saas pertama untuk menghubungkan aplikasi dengan control plane."
            icon={<Boxes className="h-5 w-5" />}
            action={
              <GlassButton variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Register Service
              </GlassButton>
            }
          />
        </GlassCard>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {services.map((svc) => {
          const svcBuilds = activeBuilds.filter((b) => b.service_code === svc.code)
          return (
          <GlassCard key={svc.id} interactive className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                    <Server className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-display text-base font-semibold text-[var(--foreground)]">
                      <span className="truncate">{svc.name}</span>
                      {svc.is_default && (
                        <GlassBadge tone="info" showIcon={false}>
                          default
                        </GlassBadge>
                      )}
                      {svcBuilds.length > 0 && (
                        <GlassBadge tone="warning" showIcon={false}>
                          <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                          Build: {svcBuilds.map((b) => b.component.toUpperCase()).join('+')}
                        </GlassBadge>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-[var(--muted-foreground)]">
                      code:{' '}
                      <span className="font-semibold text-[var(--foreground)]">{svc.code}</span>{' '}
                      &bull; db_prefix:{' '}
                      <span className="font-semibold text-[var(--foreground)]">
                        {svc.db_prefix}_
                      </span>
                    </div>
                  </div>
                </div>
                <StatusBadge status={svc.status} />
              </div>

              <div className="truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-xs text-[var(--foreground)]">
                {svc.internal_url}
              </div>

              {svc.description && (
                <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
                  {svc.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
              <div className="text-[var(--muted-foreground)] tabular-nums">
                <strong className="font-semibold text-[var(--foreground)]">
                  {svc.tenant_count ?? 0}
                </strong>{' '}
                tenant DB &bull; pool max{' '}
                <strong className="font-semibold text-[var(--foreground)]">
                  {svc.default_pool_max}
                </strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <GlassButton
                  size="sm"
                  variant="primary"
                  onClick={() => navigate(`/services/${svc.id}/monitor`)}
                >
                  <Activity className="h-3.5 w-3.5" /> Live Monitor
                </GlassButton>
                <GlassButton size="sm" variant="glass" onClick={() => openEdit(svc)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="glass"
                  disabled={testingId === svc.id}
                  onClick={() => handleTest(svc.id, svc.code)}
                >
                  <PlugZap className="h-3.5 w-3.5 text-[var(--primary)]" />
                  {testingId === svc.id ? '...' : 'Test'}
                </GlassButton>
                <GlassButton
                  size="icon-sm"
                  variant="destructive"
                  aria-label={`Hapus service ${svc.code}`}
                  onClick={() => setDeleteTarget(svc)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </GlassButton>
              </div>
            </div>
          </GlassCard>
          )
        })}
      </div>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>
              {editing ? `Edit Service (${editing.code})` : 'Register Service Baru'}
            </GlassDialogTitle>
            <GlassDialogDescription>
              {editing
                ? 'Perbarui URL, status, pool max, atau deskripsi service.'
                : 'Hubungkan instance api-kind-saas baru ke control plane ini.'}
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveMut.mutate()
            }}
            className="space-y-4"
          >
            {!editing && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="svc-code">Service Code</Label>
                  <GlassInput
                    id="svc-code"
                    required
                    placeholder="hris"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase() })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="svc-prefix">DB Prefix</Label>
                  <GlassInput
                    id="svc-prefix"
                    placeholder="hris (opsional)"
                    value={form.db_prefix}
                    onChange={(e) => setForm({ ...form, db_prefix: e.target.value.toLowerCase() })}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="svc-name">Nama Service</Label>
              <GlassInput
                id="svc-name"
                required
                placeholder="HRIS Service"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-url">Internal URL (/internal)</Label>
              <GlassInput
                id="svc-url"
                required
                placeholder="http://money-tracking:9081/internal"
                value={form.internal_url}
                onChange={(e) => setForm({ ...form, internal_url: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-key">Internal Control / Provisioning Key (Opsional)</Label>
              <GlassInput
                id="svc-key"
                type="password"
                placeholder={editing ? 'Kosongkan jika tidak ingin mengubah key' : 'Samakan dengan INTERNAL_CONTROL_KEY service'}
                value={form.provisioning_key}
                onChange={(e) => setForm({ ...form, provisioning_key: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="svc-status">Status</Label>
                <GlassSelect
                  value={form.status}
                  onValueChange={(val) =>
                    setForm({ ...form, status: val as ServiceItem['status'] })
                  }
                >
                  <GlassSelectTrigger id="svc-status">
                    <GlassSelectValue />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    <GlassSelectItem value="active">Active</GlassSelectItem>
                    <GlassSelectItem value="maintenance">Maintenance</GlassSelectItem>
                    <GlassSelectItem value="disabled">Disabled</GlassSelectItem>
                  </GlassSelectContent>
                </GlassSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="svc-pool">Default Pool Max</Label>
                <GlassInput
                  id="svc-pool"
                  type="number"
                  min={1}
                  max={100}
                  value={form.default_pool_max}
                  onChange={(e) =>
                    setForm({ ...form, default_pool_max: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-desc">Deskripsi</Label>
              <GlassTextarea
                id="svc-desc"
                placeholder="Deskripsi singkat service..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[var(--muted-foreground)] cursor-pointer">
              <Checkbox
                checked={form.is_default}
                onCheckedChange={(checked) => setForm({ ...form, is_default: checked === true })}
              />
              <span>Jadikan default service</span>
            </label>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={saveMut.isPending}>
                {saveMut.isPending
                  ? 'Menyimpan...'
                  : editing
                    ? 'Simpan Perubahan'
                    : 'Simpan Service'}
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      <GlassConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => {
          if (!v && !deleteMut.isPending) setDeleteTarget(null)
        }}
        variant="destructive"
        title={`Hapus service ${deleteTarget?.code || ''}?`}
        description={`Service "${deleteTarget?.name || ''}" akan dihapus dari registry control plane.`}
        confirmLabel="Hapus Service"
        loading={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMut.mutate(deleteTarget.id)
        }}
      />
    </div>
  )
}
