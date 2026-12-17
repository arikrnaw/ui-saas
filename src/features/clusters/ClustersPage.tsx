import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Database, KeyRound, Pencil, PlugZap, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { clustersApi } from '@/services/api'
import { useI18n } from '@/i18n'
import type { DbCluster } from '@/types/api'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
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
import { cn } from '@/lib/utils'

const EMPTY_FORM = {
  name: '',
  host: 'localhost',
  port: 5432,
  admin_username: 'postgres',
  admin_password: '',
  admin_database: 'postgres',
  admin_secret_ref: 'CLUSTER_DEFAULT',
  use_ssl: false,
  max_tenants: 100,
  status: 'active' as DbCluster['status'],
  is_default: false,
}

export function ClustersPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DbCluster | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DbCluster | null>(null)
  const [authMode, setAuthMode] = useState<'direct' | 'env'>('direct')
  const [testingId, setTestingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const { data, isLoading } = useQuery({
    queryKey: ['clusters'],
    queryFn: () => clustersApi.list({}),
  })
  const clusters = data?.data || []

  const openCreate = () => {
    setEditing(null)
    setAuthMode('direct')
    setForm(EMPTY_FORM)
    setOpen(true)
  }

  const openEdit = (c: DbCluster) => {
    setEditing(c)
    setAuthMode(c.has_stored_credentials || c.admin_username ? 'direct' : 'env')
    setForm({
      name: c.name,
      host: c.host,
      port: c.port,
      admin_username: c.admin_username || 'postgres',
      admin_password: '',
      admin_database: c.admin_database || 'postgres',
      admin_secret_ref: c.admin_secret_ref || '',
      use_ssl: Boolean(c.use_ssl),
      max_tenants: c.max_tenants,
      status: c.status,
      is_default: Boolean(c.is_default),
    })
    setOpen(true)
  }

  const saveMut = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        name: form.name,
        host: form.host,
        port: form.port,
        admin_database: form.admin_database || 'postgres',
        use_ssl: form.use_ssl,
        max_tenants: form.max_tenants,
        status: form.status,
        is_default: form.is_default,
      }
      if (authMode === 'direct') {
        payload.admin_username = form.admin_username
        if (form.admin_password) payload.admin_password = form.admin_password
      } else {
        payload.admin_secret_ref = form.admin_secret_ref
      }
      return editing ? clustersApi.update(editing.id, payload) : clustersApi.create(payload)
    },
    onSuccess: () => {
      toast.success(
        editing ? 'Cluster berhasil diperbarui' : 'Cluster PostgreSQL berhasil ditambahkan',
      )
      qc.invalidateQueries({ queryKey: ['clusters'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => clustersApi.remove(id),
    onSuccess: () => {
      toast.success('Cluster dihapus')
      qc.invalidateQueries({ queryKey: ['clusters'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleTest = async (id: string, name: string) => {
    setTestingId(id)
    try {
      const res = await clustersApi.testConnection(id)
      if (res.ok) toast.success(`Cluster ${name} terhubung`)
      else toast.error(`Cluster ${name} gagal: ${res.error || res.message}`)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setTestingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Infrastruktur Database', 'Database Infrastructure')}
        title={tx('Cluster PostgreSQL', 'PostgreSQL Clusters')}
        description={tx(
          'Server database PostgreSQL tempat database tenant dibuat, dikelola, dan dipindahkan lintas node.',
          'PostgreSQL database servers where tenant databases are created, managed, and migrated across nodes.',
        )}
        actions={
          <GlassButton variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> {tx('Tambah Cluster', 'Add Cluster')}
          </GlassButton>
        }
      />

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
        </div>
      )}

      {!isLoading && clusters.length === 0 && (
        <GlassCard padding="lg">
          <GlassEmptyState
            title="Belum ada cluster PostgreSQL"
            description="Tambahkan server PostgreSQL pertama untuk menampung database tenant multi-service."
            icon={<Database className="h-5 w-5" />}
            action={
              <GlassButton size="sm" variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Tambah Cluster
              </GlassButton>
            }
          />
        </GlassCard>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clusters.map((c) => {
          const pct =
            c.max_tenants > 0 ? Math.min(100, Math.round((c.tenant_count / c.max_tenants) * 100)) : 0
          return (
            <GlassCard key={c.id} interactive className="flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                      <Database className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-display text-sm font-semibold text-[var(--foreground)]">
                        <span className="truncate">{c.name}</span>
                        {c.is_default && (
                          <GlassBadge tone="info" showIcon={false}>
                            default
                          </GlassBadge>
                        )}
                      </div>
                      <div className="mt-0.5 truncate font-mono text-xs text-[var(--muted-foreground)]">
                        {c.host}:{c.port}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-xs text-[var(--muted-foreground)]">
                  <KeyRound className="h-3.5 w-3.5 shrink-0 text-[var(--subtle-foreground)]" />
                  {c.has_stored_credentials ? (
                    <span className="truncate">
                      db user:{' '}
                      <strong className="text-[var(--foreground)]">{c.admin_username}</strong>{' '}
                      (encrypted)
                    </span>
                  ) : (
                    <span className="truncate">
                      env ref:{' '}
                      <strong className="text-[var(--foreground)]">
                        {c.admin_secret_ref || '—'}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[var(--muted-foreground)] tabular-nums">
                    <span>
                      {c.tenant_count} / {c.max_tenants} tenants
                    </span>
                    <span className="font-mono font-semibold text-[var(--foreground)]">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, 2)}%` }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-[#0071e3] via-[#38bdf8] to-[#10b981]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                <GlassButton size="sm" variant="glass" onClick={() => openEdit(c)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="glass"
                  disabled={testingId === c.id}
                  onClick={() => handleTest(c.id, c.name)}
                >
                  <PlugZap className="h-3.5 w-3.5 text-[var(--success)]" />
                  {testingId === c.id ? '...' : 'Test'}
                </GlassButton>
                <GlassButton
                  size="icon-sm"
                  variant="destructive"
                  aria-label={`Hapus cluster ${c.name}`}
                  onClick={() => setDeleteTarget(c)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </GlassButton>
              </div>
            </GlassCard>
          )
        })}
      </div>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>
              {editing ? `Edit Cluster (${editing.name})` : 'Tambah Cluster PostgreSQL'}
            </GlassDialogTitle>
            <GlassDialogDescription>
              Isi kredensial admin Postgres langsung (dienkripsi AES-256-GCM) atau pakai env ref
              worker.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="cl-name">Nama Cluster</Label>
              <GlassInput
                id="cl-name"
                required
                placeholder="pg-prod-02"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="cl-host">Host</Label>
                <GlassInput
                  id="cl-host"
                  required
                  value={form.host}
                  onChange={(e) => setForm({ ...form, host: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cl-port">Port</Label>
                <GlassInput
                  id="cl-port"
                  type="number"
                  required
                  value={form.port}
                  onChange={(e) => setForm({ ...form, port: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 text-xs">
              <button
                type="button"
                onClick={() => setAuthMode('direct')}
                className={cn(
                  'rounded-lg py-1.5 font-medium transition-all cursor-pointer',
                  authMode === 'direct'
                    ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                )}
              >
                User &amp; Password Langsung
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('env')}
                className={cn(
                  'rounded-lg py-1.5 font-medium transition-all cursor-pointer',
                  authMode === 'env'
                    ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                )}
              >
                Env Secret Ref (.env)
              </button>
            </div>

            {authMode === 'direct' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cl-user">Admin DB User</Label>
                  <GlassInput
                    id="cl-user"
                    required
                    placeholder="postgres"
                    value={form.admin_username}
                    onChange={(e) => setForm({ ...form, admin_username: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cl-pass">Admin DB Password</Label>
                  <GlassInput
                    id="cl-pass"
                    type="password"
                    required={!editing}
                    placeholder={editing ? 'Kosongkan jika tetap' : '••••••••'}
                    value={form.admin_password}
                    onChange={(e) => setForm({ ...form, admin_password: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="cl-ref">Admin Secret Ref (prefix di .env worker)</Label>
                <GlassInput
                  id="cl-ref"
                  required
                  value={form.admin_secret_ref}
                  onChange={(e) => setForm({ ...form, admin_secret_ref: e.target.value })}
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cl-db">Maintenance DB</Label>
                <GlassInput
                  id="cl-db"
                  value={form.admin_database}
                  onChange={(e) => setForm({ ...form, admin_database: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cl-max">Max Tenants</Label>
                <GlassInput
                  id="cl-max"
                  type="number"
                  required
                  value={form.max_tenants}
                  onChange={(e) => setForm({ ...form, max_tenants: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cl-status">Status</Label>
                <GlassSelect
                  value={form.status}
                  onValueChange={(val) => setForm({ ...form, status: val as DbCluster['status'] })}
                >
                  <GlassSelectTrigger id="cl-status">
                    <GlassSelectValue />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    <GlassSelectItem value="active">Active</GlassSelectItem>
                    <GlassSelectItem value="maintenance">Maintenance</GlassSelectItem>
                    <GlassSelectItem value="disabled">Disabled</GlassSelectItem>
                  </GlassSelectContent>
                </GlassSelect>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-sm text-[var(--muted-foreground)]">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.use_ssl}
                  onCheckedChange={(checked) => setForm({ ...form, use_ssl: checked === true })}
                />
                <span>Gunakan SSL</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.is_default}
                  onCheckedChange={(checked) => setForm({ ...form, is_default: checked === true })}
                />
                <span>Default cluster</span>
              </label>
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={saveMut.isPending}>
                {saveMut.isPending
                  ? 'Menyimpan...'
                  : editing
                    ? 'Simpan Perubahan'
                    : 'Simpan Cluster'}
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
        title={`Hapus cluster ${deleteTarget?.name || ''}?`}
        description={`Cluster ${deleteTarget?.host || ''}:${deleteTarget?.port || ''} akan dihapus dari daftar server PostgreSQL.`}
        confirmLabel="Hapus Cluster"
        loading={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMut.mutate(deleteTarget.id)
        }}
      />
    </div>
  )
}
