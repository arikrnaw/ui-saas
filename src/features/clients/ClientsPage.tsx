import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, Building2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { clientsApi, servicesApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassInput, GlassPanel } from '@/components/glass/glass-surfaces'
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
import {
  GlassAvatar,
  GlassEmptyState,
  GlassSearch,
  GlassSkeleton,
} from '@/components/glass/glass-data-display'
import { Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'

const DEFAULT_SERVICE_VALUE = '__default__'

export function ClientsPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [showCustomDb, setShowCustomDb] = useState(false)
  const [form, setForm] = useState({
    client_code: '',
    name: '',
    email: '',
    service_code: '',
    provision_default_service: true,
    db_name: '',
    db_owner_username: '',
    db_owner_password: '',
    db_app_username: '',
    db_app_password: '',
    system_user_username: '',
    system_user_password: '',
  })

  const clientsQ = useQuery({
    queryKey: ['clients', search],
    queryFn: () => clientsApi.list({ page: 1, limit: 50, search: search || undefined }),
  })
  const servicesQ = useQuery({ queryKey: ['services'], queryFn: () => servicesApi.list() })
  const clients = clientsQ.data?.data || []
  const services = servicesQ.data?.data || []

  const createMut = useMutation({
    mutationFn: () =>
      clientsApi.create({
        client_code: form.client_code.toLowerCase(),
        name: form.name,
        email: form.email || null,
        service_code: form.service_code || undefined,
        provision_default_service: form.provision_default_service,
        ...(form.db_name ? { db_name: form.db_name.toLowerCase() } : {}),
        ...(form.db_owner_username ? { db_owner_username: form.db_owner_username.toLowerCase() } : {}),
        ...(form.db_owner_password ? { db_owner_password: form.db_owner_password } : {}),
        ...(form.db_app_username ? { db_app_username: form.db_app_username.toLowerCase() } : {}),
        ...(form.db_app_password ? { db_app_password: form.db_app_password } : {}),
        ...(form.system_user_username ? { system_user_username: form.system_user_username } : {}),
        ...(form.system_user_password ? { system_user_password: form.system_user_password } : {}),
      }),
    onSuccess: () => {
      toast.success('Client dibuat & job provisioning masuk antrean')
      qc.invalidateQueries({ queryKey: ['clients'] })
      setOpen(false)
      setShowCustomDb(false)
      setForm({
        client_code: '',
        name: '',
        email: '',
        service_code: '',
        provision_default_service: true,
        db_name: '',
        db_owner_username: '',
        db_owner_password: '',
        db_app_username: '',
        db_app_password: '',
        system_user_username: '',
        system_user_password: '',
      })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Organisasi Multi-Tenant', 'Multi-Tenant Organizations')}
        title={tx('Klien & Tenant Multi-DB', 'Clients & Multi-DB Tenants')}
        description={tx(
          'Kelola organisasi klien dan database multi-service milik masing-masing klien.',
          'Manage client organizations and their isolated multi-service tenant databases.',
        )}
        actions={
          <GlassButton variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> {tx('Klien Baru', 'New Client')}
          </GlassButton>
        }
      />

      <GlassPanel className="overflow-hidden">
        {/* Table Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <GlassSearch
            placeholder={tx('Cari kode atau nama klien...', 'Search client code or name...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            className="w-full sm:w-72"
          />
          <span className="text-xs font-medium text-[var(--muted-foreground)] tabular-nums">
            {tx(`${clients.length} klien ditampilkan`, `${clients.length} clients shown`)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="px-5 py-3.5">Client</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Services / DBs</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Dibuat</th>
                <th className="px-5 py-3.5 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {clientsQ.isLoading && (
                <tr>
                  <td colSpan={6} className="p-5">
                    <div className="space-y-2.5">
                      <GlassSkeleton className="h-12 w-full" />
                      <GlassSkeleton className="h-12 w-full" />
                    </div>
                  </td>
                </tr>
              )}

              {!clientsQ.isLoading && clients.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6">
                    <GlassEmptyState
                      title="Belum ada client"
                      description={
                        search
                          ? `Tidak ditemukan client yang cocok dengan "${search}".`
                          : 'Buat organisasi client baru untuk memulai provisioning database tenant.'
                      }
                      icon={<Building2 className="h-5 w-5" />}
                      action={
                        !search ? (
                          <GlassButton size="sm" variant="primary" onClick={() => setOpen(true)}>
                            <Plus className="h-4 w-4" /> Client Baru
                          </GlassButton>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              )}

              {clients.map((c) => (
                <tr
                  key={c.id}
                  className="transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <td className="density-cell px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <GlassAvatar name={c.name} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--foreground)]">{c.name}</div>
                        <div className="font-mono text-xs text-[var(--muted-foreground)]">
                          {c.client_code}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)]">
                    {c.email || '—'}
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--foreground)] tabular-nums">
                      {c.service_count ?? 0} service DB
                    </span>
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatDate(c.created_at)}
                  </td>
                  <td className="density-cell px-5 py-3.5 text-right">
                    <GlassButton size="sm" variant="glass" asChild>
                      <Link to={`/clients/${c.id}`}>
                        Kelola <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </GlassButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent className="max-w-xl">
          <GlassDialogHeader>
            <GlassDialogTitle>Buat Client Baru</GlassDialogTitle>
            <GlassDialogDescription>
              Buat organisasi client dan langsung provision database untuk service pilihan.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              createMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cli-code">Client Code (slug)</Label>
                <GlassInput
                  id="cli-code"
                  required
                  placeholder="acme"
                  value={form.client_code}
                  onChange={(e) => setForm({ ...form, client_code: e.target.value.toLowerCase() })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cli-name">Nama Organisasi</Label>
                <GlassInput
                  id="cli-name"
                  required
                  placeholder="PT Acme Nusantara"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cli-email">Email</Label>
              <GlassInput
                id="cli-email"
                type="email"
                placeholder="ops@acme.co.id"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cli-service">Provision Service Awal</Label>
              <GlassSelect
                value={form.service_code || DEFAULT_SERVICE_VALUE}
                onValueChange={(val) =>
                  setForm({ ...form, service_code: val === DEFAULT_SERVICE_VALUE ? '' : val })
                }
              >
                <GlassSelectTrigger id="cli-service">
                  <GlassSelectValue placeholder="Default Service" />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  <GlassSelectItem value={DEFAULT_SERVICE_VALUE}>Default Service</GlassSelectItem>
                  {services.map((s) => (
                    <GlassSelectItem key={s.id} value={s.code}>
                      {s.name} ({s.code})
                    </GlassSelectItem>
                  ))}
                </GlassSelectContent>
              </GlassSelect>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowCustomDb((v) => !v)}
                className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
              >
                {showCustomDb
                  ? '− Sembunyikan Custom DB & Kredensial'
                  : '+ Custom Nama DB, User & Password (opsional)'}
              </button>
            </div>

            {showCustomDb && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
                <p className="text-xs text-[var(--muted-foreground)]">
                  Kosongkan field apa pun untuk auto-generate aman.
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="cli-db">Custom DB Name</Label>
                  <GlassInput
                    id="cli-db"
                    placeholder="mis. starter_acme"
                    value={form.db_name}
                    onChange={(e) => setForm({ ...form, db_name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cli-app-u">DB App User</Label>
                    <GlassInput
                      id="cli-app-u"
                      placeholder="starter_acme_app"
                      value={form.db_app_username}
                      onChange={(e) => setForm({ ...form, db_app_username: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cli-app-p">DB App Password</Label>
                    <GlassInput
                      id="cli-app-p"
                      type="password"
                      placeholder="min 8 char"
                      value={form.db_app_password}
                      onChange={(e) => setForm({ ...form, db_app_password: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cli-own-u">DB Owner User</Label>
                    <GlassInput
                      id="cli-own-u"
                      placeholder="starter_acme_owner"
                      value={form.db_owner_username}
                      onChange={(e) => setForm({ ...form, db_owner_username: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cli-own-p">DB Owner Password</Label>
                    <GlassInput
                      id="cli-own-p"
                      type="password"
                      placeholder="min 8 char"
                      value={form.db_owner_password}
                      onChange={(e) => setForm({ ...form, db_owner_password: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cli-sys-u">System User (Login App)</Label>
                    <GlassInput
                      id="cli-sys-u"
                      placeholder="saas.support"
                      value={form.system_user_username}
                      onChange={(e) => setForm({ ...form, system_user_username: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cli-sys-p">System User Password</Label>
                    <GlassInput
                      id="cli-sys-p"
                      type="password"
                      placeholder="min 8 char"
                      value={form.system_user_password}
                      onChange={(e) => setForm({ ...form, system_user_password: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={createMut.isPending}>
                {createMut.isPending ? 'Memproses...' : 'Buat & Provision'}
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}
