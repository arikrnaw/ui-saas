import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowRightLeft,
  Database,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { clientsApi, clustersApi, servicesApi } from '@/services/api'
import { useI18n } from '@/i18n'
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
import { GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { GlassCopyField } from '@/components/glass/glass-advanced-inputs'
import { Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'

const AUTO_CLUSTER_VALUE = '__auto__'

export function ClientDetailPage() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [attachOpen, setAttachOpen] = useState(false)
  const [attachServiceCode, setAttachServiceCode] = useState('')
  const [attachClusterId, setAttachClusterId] = useState('')
  const [showAttachCustom, setShowAttachCustom] = useState(false)
  const [attachCustom, setAttachCustom] = useState({
    db_name: '',
    db_app_username: '',
    db_app_password: '',
    db_owner_username: '',
    db_owner_password: '',
  })

  const [moveTarget, setMoveTarget] = useState<{ serviceId: string; serviceCode: string } | null>(
    null,
  )
  const [targetClusterId, setTargetClusterId] = useState('')
  const [revealed, setRevealed] = useState<{
    username: string
    password: string
    service_code: string
  } | null>(null)
  const [deprovisionTarget, setDeprovisionTarget] = useState<{
    serviceId: string
    serviceCode: string
    dbName: string
  } | null>(null)
  const [deprovisioning, setDeprovisioning] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    legal_name: '',
    email: '',
    phone: '',
    address: '',
    tax_id: '',
  })

  const detailQ = useQuery({
    queryKey: ['client', id],
    queryFn: () => clientsApi.detail(id),
    enabled: Boolean(id),
  })
  const servicesQ = useQuery({ queryKey: ['services'], queryFn: () => servicesApi.list() })
  const clustersQ = useQuery({ queryKey: ['clusters'], queryFn: () => clustersApi.list({}) })

  const client = detailQ.data
  const allServices = servicesQ.data?.data || []
  const clusters = clustersQ.data?.data || []
  const attachedIds = new Set((client?.services || []).map((s) => s.service_id))
  const availableServices = allServices.filter((s) => !attachedIds.has(s.id))

  const attachMut = useMutation({
    mutationFn: () =>
      clientsApi.attachService(id, {
        service_code: attachServiceCode || availableServices[0]?.code,
        cluster_id: attachClusterId || null,
        ...(attachCustom.db_name ? { db_name: attachCustom.db_name.toLowerCase() } : {}),
        ...(attachCustom.db_app_username
          ? { db_app_username: attachCustom.db_app_username.toLowerCase() }
          : {}),
        ...(attachCustom.db_app_password ? { db_app_password: attachCustom.db_app_password } : {}),
        ...(attachCustom.db_owner_username
          ? { db_owner_username: attachCustom.db_owner_username.toLowerCase() }
          : {}),
        ...(attachCustom.db_owner_password
          ? { db_owner_password: attachCustom.db_owner_password }
          : {}),
      }),
    onSuccess: () => {
      toast.success('Service baru dipasang & provisioning dimulai')
      qc.invalidateQueries({ queryKey: ['client', id] })
      setAttachOpen(false)
      setShowAttachCustom(false)
      setAttachCustom({
        db_name: '',
        db_app_username: '',
        db_app_password: '',
        db_owner_username: '',
        db_owner_password: '',
      })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const moveMut = useMutation({
    mutationFn: () =>
      clientsApi.moveTenant(id, moveTarget!.serviceId, {
        target_cluster_id: targetClusterId,
        confirm_client_code: client!.client_code,
      }),
    onSuccess: () => {
      toast.success('Job move_tenant masuk antrean worker')
      qc.invalidateQueries({ queryKey: ['client', id] })
      setMoveTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const updateClientMut = useMutation({
    mutationFn: () =>
      clientsApi.update(id, {
        name: editForm.name,
        legal_name: editForm.legal_name || null,
        email: editForm.email || null,
        phone: editForm.phone || null,
        address: editForm.address || null,
        tax_id: editForm.tax_id || null,
      }),
    onSuccess: () => {
      toast.success('Profil client diperbarui')
      qc.invalidateQueries({ queryKey: ['client', id] })
      qc.invalidateQueries({ queryKey: ['clients'] })
      setEditOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const runAction = async (label: string, fn: () => Promise<unknown>) => {
    try {
      await fn()
      toast.success(`${label} berhasil dijadwalkan`)
      qc.invalidateQueries({ queryKey: ['client', id] })
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  if (detailQ.isLoading) {
    return (
      <div className="space-y-5">
        <GlassSkeleton className="h-24 w-full rounded-[24px]" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <GlassSkeleton className="h-56 w-full rounded-[24px]" />
          <GlassSkeleton className="h-56 w-full rounded-[24px]" />
        </div>
      </div>
    )
  }

  if (!client) {
    return (
      <GlassCard padding="lg">
        <GlassEmptyState
          title="Client tidak ditemukan"
          description="Data client mungkin telah dihapus atau ID tidak valid."
          action={
            <GlassButton variant="glass" size="sm" asChild>
              <Link to="/clients">
                <ArrowLeft className="h-4 w-4" /> Kembali ke Clients
              </Link>
            </GlassButton>
          }
        />
      </GlassCard>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <GlassButton size="sm" variant="glass" asChild>
          <Link to="/clients">
            <ArrowLeft className="h-4 w-4" /> {tx('Kembali ke Daftar Klien', 'Back to Clients')}
          </Link>
        </GlassButton>
      </div>

      <PageHeader
        meta={`${tx('kode', 'code')}: ${client.client_code} • ${tx('dibuat', 'created')} ${formatDate(client.created_at)}`}
        title={client.name}
        badge={<StatusBadge status={client.status} />}
        description={
          client.email
            ? `${tx('Email kontak', 'Contact email')}: ${client.email}`
            : tx('Belum ada email kontak', 'No contact email yet')
        }
        actions={
          <>
            <GlassButton
              variant="glass"
              size="sm"
              onClick={() => {
                setEditForm({
                  name: client.name || '',
                  legal_name: client.legal_name || '',
                  email: client.email || '',
                  phone: client.phone || '',
                  address: client.address || '',
                  tax_id: client.tax_id || '',
                })
                setEditOpen(true)
              }}
            >
              <Pencil className="h-3.5 w-3.5" /> {tx('Edit Profil', 'Edit Profile')}
            </GlassButton>
            <GlassButton
              variant="glass"
              size="sm"
              onClick={() =>
                runAction(
                  client.status === 'active'
                    ? tx('Suspend klien', 'Suspend client')
                    : tx('Aktifkan klien', 'Activate client'),
                  () =>
                    clientsApi.updateStatus(id, {
                      status: client.status === 'active' ? 'suspended' : 'active',
                    }),
                )
              }
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              {client.status === 'active'
                ? tx('Suspend Global', 'Suspend Global')
                : tx('Aktifkan Global', 'Activate Global')}
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              disabled={!availableServices.length}
              onClick={() => setAttachOpen(true)}
            >
              <Plus className="h-4 w-4" /> {tx('Pasang Layanan & DB Baru', 'Attach Service & DB')}
            </GlassButton>
          </>
        }
      />

      {/* Multi-Service & Multi-DB Cards */}
      <div className="space-y-3.5">
        <div className="glass-panel inline-flex items-center rounded-full px-4 py-1.5">
          <h2 className="font-display text-sm font-semibold text-[var(--foreground)]">
            {tx('Layanan & Database Terpasang', 'Attached Services & Databases')} (
            {client.services?.length || 0})
          </h2>
        </div>

        {(client.services || []).length === 0 ? (
          <GlassCard padding="lg">
            <GlassEmptyState
              title="Belum ada service terpasang"
              description="Pasang service api-kind-saas untuk membuat database tenant baru bagi client ini."
              icon={<Database className="h-5 w-5" />}
              action={
                availableServices.length > 0 ? (
                  <GlassButton size="sm" variant="primary" onClick={() => setAttachOpen(true)}>
                    <Plus className="h-4 w-4" /> Pasang Service
                  </GlassButton>
                ) : undefined
              }
            />
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {(client.services || []).map((svc) => (
              <GlassCard key={svc.id} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                      <Database className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-display text-base font-semibold text-[var(--foreground)]">
                        <span>{svc.service_name}</span>
                        <span className="font-mono text-xs font-normal text-[var(--muted-foreground)]">
                          ({svc.service_code})
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-[var(--muted-foreground)]">
                        DB:{' '}
                        <strong className="font-semibold text-[var(--foreground)]">
                          {svc.db_name}
                        </strong>{' '}
                        &bull; Cluster: {svc.cluster_name} ({svc.cluster_host})
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={svc.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs">
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--muted-foreground)]">Plan</div>
                    <div className="mt-0.5 truncate font-medium text-[var(--foreground)]">
                      {svc.plan_code || '—'}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--muted-foreground)]">Schema</div>
                    <div
                      className="mt-0.5 truncate font-mono text-[var(--foreground)]"
                      title={svc.schema_version || ''}
                    >
                      {svc.schema_version || '—'}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--muted-foreground)]">Owner</div>
                    <div
                      className="mt-0.5 truncate font-mono text-[var(--foreground)]"
                      title={svc.db_owner_username}
                    >
                      {svc.db_owner_username}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--muted-foreground)]">System User</div>
                    <div
                      className="mt-0.5 truncate font-mono text-[var(--foreground)]"
                      title={svc.system_user_username}
                    >
                      {svc.system_user_username}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <GlassButton
                    size="sm"
                    variant="glass"
                    onClick={() =>
                      runAction('Rotate DB Password', () =>
                        clientsApi.rotatePassword(id, svc.service_id),
                      )
                    }
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[var(--warning)]" /> Rotate PW
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant="glass"
                    onClick={() =>
                      runAction('Repair Permissions', () =>
                        clientsApi.repairPermissions(id, svc.service_id),
                      )
                    }
                  >
                    <Wrench className="h-3.5 w-3.5 text-[var(--info)]" /> Repair
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant="glass"
                    onClick={() => {
                      setMoveTarget({ serviceId: svc.service_id, serviceCode: svc.service_code })
                      setTargetClusterId(clusters.find((c) => c.id !== svc.cluster_id)?.id || '')
                    }}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5 text-[var(--primary)]" /> Move Cluster
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant="glass"
                    onClick={async () => {
                      try {
                        const res = await clientsApi.revealSystemUser(id, svc.service_id)
                        setRevealed(res)
                      } catch (err) {
                        toast.error(getErrorMessage(err))
                      }
                    }}
                  >
                    <Eye className="h-3.5 w-3.5 text-[var(--success)]" /> Reveal User
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant="glass"
                    onClick={() =>
                      runAction('Reset System User', () =>
                        clientsApi.resetSystemUser(id, svc.service_id),
                      )
                    }
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Reset User
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      setDeprovisionTarget({
                        serviceId: svc.service_id,
                        serviceCode: svc.service_code,
                        dbName: svc.db_name,
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Deprovision
                  </GlassButton>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {/* Attach New Service Modal */}
      <GlassDialog open={attachOpen} onOpenChange={setAttachOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Pasang Service &amp; DB Baru</GlassDialogTitle>
            <GlassDialogDescription>
              Pilih service dan cluster target untuk menambahkan database tenant baru.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              attachMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="att-svc">Pilih Service (api-kind-saas)</Label>
              <GlassSelect
                value={attachServiceCode || availableServices[0]?.code || ''}
                onValueChange={setAttachServiceCode}
              >
                <GlassSelectTrigger id="att-svc">
                  <GlassSelectValue placeholder="Pilih service..." />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  {availableServices.map((s) => (
                    <GlassSelectItem key={s.id} value={s.code}>
                      {s.name} ({s.code})
                    </GlassSelectItem>
                  ))}
                </GlassSelectContent>
              </GlassSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="att-cluster">Cluster PostgreSQL (opsional)</Label>
              <GlassSelect
                value={attachClusterId || AUTO_CLUSTER_VALUE}
                onValueChange={(val) =>
                  setAttachClusterId(val === AUTO_CLUSTER_VALUE ? '' : val)
                }
              >
                <GlassSelectTrigger id="att-cluster">
                  <GlassSelectValue placeholder="Auto / Default Cluster" />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  <GlassSelectItem value={AUTO_CLUSTER_VALUE}>
                    Auto / Default Cluster
                  </GlassSelectItem>
                  {clusters.map((c) => (
                    <GlassSelectItem key={c.id} value={c.id}>
                      {c.name} ({c.host})
                    </GlassSelectItem>
                  ))}
                </GlassSelectContent>
              </GlassSelect>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowAttachCustom((v) => !v)}
                className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
              >
                {showAttachCustom
                  ? '− Sembunyikan Custom DB & Kredensial'
                  : '+ Custom Nama DB, User & Password (opsional)'}
              </button>
            </div>

            {showAttachCustom && (
              <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="att-db">Custom DB Name</Label>
                  <GlassInput
                    id="att-db"
                    placeholder="kosong = auto"
                    value={attachCustom.db_name}
                    onChange={(e) => setAttachCustom({ ...attachCustom, db_name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="att-app-u">DB App User</Label>
                    <GlassInput
                      id="att-app-u"
                      placeholder="kosong = auto"
                      value={attachCustom.db_app_username}
                      onChange={(e) =>
                        setAttachCustom({ ...attachCustom, db_app_username: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="att-app-p">DB App Password</Label>
                    <GlassInput
                      id="att-app-p"
                      type="password"
                      placeholder="min 8 char"
                      value={attachCustom.db_app_password}
                      onChange={(e) =>
                        setAttachCustom({ ...attachCustom, db_app_password: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="att-own-u">DB Owner User</Label>
                    <GlassInput
                      id="att-own-u"
                      placeholder="kosong = auto"
                      value={attachCustom.db_owner_username}
                      onChange={(e) =>
                        setAttachCustom({ ...attachCustom, db_owner_username: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="att-own-p">DB Owner Password</Label>
                    <GlassInput
                      id="att-own-p"
                      type="password"
                      placeholder="min 8 char"
                      value={attachCustom.db_owner_password}
                      onChange={(e) =>
                        setAttachCustom({ ...attachCustom, db_owner_password: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setAttachOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={attachMut.isPending}>
                Pasang &amp; Provision
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Move Cluster Modal */}
      <GlassDialog
        open={Boolean(moveTarget)}
        onOpenChange={(v) => {
          if (!v) setMoveTarget(null)
        }}
      >
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Pindah Cluster ({moveTarget?.serviceCode || ''})</GlassDialogTitle>
            <GlassDialogDescription>
              Pilih PostgreSQL cluster tujuan untuk memindahkan database tenant ini.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!targetClusterId) {
                toast.error('Pilih cluster tujuan terlebih dahulu')
                return
              }
              moveMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="move-cluster">Target Cluster</Label>
              <GlassSelect value={targetClusterId} onValueChange={setTargetClusterId}>
                <GlassSelectTrigger id="move-cluster">
                  <GlassSelectValue placeholder="Pilih cluster tujuan..." />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  {clusters.map((c) => (
                    <GlassSelectItem key={c.id} value={c.id}>
                      {c.name} ({c.host}:{c.port})
                    </GlassSelectItem>
                  ))}
                </GlassSelectContent>
              </GlassSelect>
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setMoveTarget(null)}>
                Batal
              </GlassButton>
              <GlassButton
                type="submit"
                variant="primary"
                disabled={moveMut.isPending || !targetClusterId}
              >
                Mulai Pindah Cluster
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Edit Client Profile Modal */}
      <GlassDialog open={editOpen} onOpenChange={setEditOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Edit Client ({client.client_code})</GlassDialogTitle>
            <GlassDialogDescription>
              Perbarui informasi organisasi dan kontak client.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateClientMut.mutate()
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="ed-name">Nama Organisasi</Label>
              <GlassInput
                id="ed-name"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-legal">Nama Legal (PT/CV)</Label>
              <GlassInput
                id="ed-legal"
                value={editForm.legal_name}
                onChange={(e) => setEditForm({ ...editForm, legal_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ed-email">Email</Label>
                <GlassInput
                  id="ed-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-phone">Telepon</Label>
                <GlassInput
                  id="ed-phone"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-tax">NPWP / Tax ID</Label>
              <GlassInput
                id="ed-tax"
                value={editForm.tax_id}
                onChange={(e) => setEditForm({ ...editForm, tax_id: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-addr">Alamat</Label>
              <GlassInput
                id="ed-addr"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
              />
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setEditOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={updateClientMut.isPending}>
                Simpan Perubahan
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Revealed System User Modal */}
      <GlassDialog
        open={Boolean(revealed)}
        onOpenChange={(v) => {
          if (!v) setRevealed(null)
        }}
      >
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>System User ({revealed?.service_code || ''})</GlassDialogTitle>
            <GlassDialogDescription>Akses ini tercatat di audit_logs.</GlassDialogDescription>
          </GlassDialogHeader>

          {revealed && (
            <div className="space-y-3">
              <GlassCopyField
                label="Username"
                value={revealed.username}
                copyMessage="Username disalin ke clipboard"
              />
              <GlassCopyField
                label="Password"
                value={revealed.password}
                secret
                copyMessage="Password disalin ke clipboard"
              />
            </div>
          )}

          <GlassDialogFooter>
            <GlassButton type="button" variant="primary" onClick={() => setRevealed(null)}>
              Tutup
            </GlassButton>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassConfirmDialog
        open={Boolean(deprovisionTarget)}
        onOpenChange={(v) => {
          if (!v && !deprovisioning) setDeprovisionTarget(null)
        }}
        variant="destructive"
        title={`Deprovision DB ${deprovisionTarget?.dbName || ''}?`}
        description={`Database tenant untuk service ${deprovisionTarget?.serviceCode || ''} akan dibackup lalu dihapus permanen oleh worker.`}
        requireConfirmText={client.client_code}
        confirmLabel="Deprovision & Hapus DB"
        loading={deprovisioning}
        onConfirm={async () => {
          if (!deprovisionTarget) return
          setDeprovisioning(true)
          try {
            await runAction('Deprovision', () =>
              clientsApi.deprovision(id, deprovisionTarget.serviceId, {
                confirm_client_code: client.client_code,
                backup: true,
              }),
            )
            setDeprovisionTarget(null)
          } finally {
            setDeprovisioning(false)
          }
        }}
      />
    </div>
  )
}
