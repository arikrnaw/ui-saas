import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { plansApi, servicesApi } from '@/services/api'
import { useI18n } from '@/i18n'
import type { Plan } from '@/types/api'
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
import { formatIDR } from '@/lib/utils'

const EMPTY_FORM = {
  service_code: '',
  code: '',
  name: '',
  max_users: '' as string | number,
  price_monthly: 0,
  is_active: true,
  is_default: false,
}

export function PlansPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Plan | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const servicesQ = useQuery({ queryKey: ['services'], queryFn: () => servicesApi.list() })
  const plansQ = useQuery({ queryKey: ['plans'], queryFn: () => plansApi.list({}) })
  const services = servicesQ.data?.data || []
  const plans = plansQ.data?.data || []

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, service_code: services[0]?.code || '' })
    setOpen(true)
  }

  const openEdit = (p: Plan) => {
    setEditing(p)
    setForm({
      service_code: p.service_code || '',
      code: p.code,
      name: p.name,
      max_users: p.max_users ?? '',
      price_monthly: Number(p.price_monthly) || 0,
      is_active: Boolean(p.is_active),
      is_default: Boolean(p.is_default),
    })
    setOpen(true)
  }

  const saveMut = useMutation({
    mutationFn: () => {
      const maxUsers = form.max_users === '' ? null : Number(form.max_users)
      if (editing) {
        return plansApi.update(editing.id, {
          name: form.name,
          max_users: maxUsers,
          price_monthly: Number(form.price_monthly) || 0,
          is_active: form.is_active,
          is_default: form.is_default,
        })
      }
      return plansApi.create({
        service_code: form.service_code || services[0]?.code,
        code: form.code,
        name: form.name,
        max_users: maxUsers,
        price_monthly: Number(form.price_monthly) || 0,
        is_active: form.is_active,
        is_default: form.is_default,
        limits: {},
        features: { api_access: true },
      })
    },
    onSuccess: () => {
      toast.success(editing ? 'Plan diperbarui' : 'Plan berhasil dibuat')
      qc.invalidateQueries({ queryKey: ['plans'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => plansApi.remove(id),
    onSuccess: () => {
      toast.success('Plan dihapus')
      qc.invalidateQueries({ queryKey: ['plans'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Langganan & Kuota', 'Subscriptions & Entitlements')}
        title={tx('Paket per Layanan', 'Plans per Service')}
        description={tx(
          'Paket langganan, kuota generik (limits), dan feature flag (features) untuk setiap layanan.',
          'Subscription plans, generic usage limits, and feature flags for each service.',
        )}
        actions={
          <GlassButton variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> {tx('Buat Paket', 'Create Plan')}
          </GlassButton>
        }
      />

      {plansQ.isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
        </div>
      )}

      {!plansQ.isLoading && plans.length === 0 && (
        <GlassCard padding="lg">
          <GlassEmptyState
            title="Belum ada plan"
            description="Buat paket langganan untuk mengatur batas user dan fitur aktif pada tiap service."
            icon={<Package className="h-5 w-5" />}
            action={
              <GlassButton size="sm" variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Buat Plan
              </GlassButton>
            }
          />
        </GlassCard>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((p) => (
          <GlassCard key={p.id} interactive className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[var(--primary)]">
                    {p.service_code}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 font-display text-base font-semibold text-[var(--foreground)]">
                    <span>{p.name}</span>
                    {p.is_default && (
                      <GlassBadge tone="info" showIcon={false}>
                        default
                      </GlassBadge>
                    )}
                  </div>
                  <div className="font-mono text-xs text-[var(--muted-foreground)]">{p.code}</div>
                </div>
                <StatusBadge status={p.is_active ? 'active' : 'disabled'} />
              </div>

              <div className="font-display text-xl font-semibold tracking-tight text-[var(--foreground)] tabular-nums">
                {formatIDR(p.price_monthly)}
                {Number(p.price_monthly) > 0 && (
                  <span className="text-xs font-normal text-[var(--muted-foreground)]"> /bln</span>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--muted-foreground)]">
                <div className="flex justify-between gap-2">
                  <span>Max Users</span>
                  <strong className="font-semibold text-[var(--foreground)] tabular-nums">
                    {p.max_users ?? 'Unlimited'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Features</span>
                  <span className="truncate font-mono text-[var(--foreground)]">
                    {Object.keys(p.features || {}).join(', ') || '—'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <GlassButton size="sm" variant="glass" onClick={() => openEdit(p)}>
                <Pencil className="h-3.5 w-3.5" /> Edit
              </GlassButton>
              <GlassButton
                size="icon-sm"
                variant="destructive"
                aria-label={`Hapus plan ${p.code}`}
                onClick={() => setDeleteTarget(p)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </GlassButton>
            </div>
          </GlassCard>
        ))}
      </div>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>
              {editing ? `Edit Plan (${editing.code})` : 'Buat Plan Baru'}
            </GlassDialogTitle>
            <GlassDialogDescription>
              Atur nama paket, batas pengguna, harga bulanan, dan status default per service.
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
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="pl-service">Service</Label>
                  <GlassSelect
                    value={form.service_code || services[0]?.code || ''}
                    onValueChange={(val) => setForm({ ...form, service_code: val })}
                  >
                    <GlassSelectTrigger id="pl-service">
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
                <div className="space-y-1.5">
                  <Label htmlFor="pl-code">Plan Code</Label>
                  <GlassInput
                    id="pl-code"
                    required
                    placeholder="pro"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase() })}
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="pl-name">Nama Plan</Label>
              <GlassInput
                id="pl-name"
                required
                placeholder="Pro"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pl-max">Max Users (kosong = unlimited)</Label>
                <GlassInput
                  id="pl-max"
                  type="number"
                  value={form.max_users}
                  onChange={(e) => setForm({ ...form, max_users: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pl-price">Harga Bulanan</Label>
                <GlassInput
                  id="pl-price"
                  type="number"
                  value={form.price_monthly}
                  onChange={(e) => setForm({ ...form, price_monthly: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-sm text-[var(--muted-foreground)]">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.is_active}
                  onCheckedChange={(checked) => setForm({ ...form, is_active: checked === true })}
                />
                <span>Aktif</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.is_default}
                  onCheckedChange={(checked) => setForm({ ...form, is_default: checked === true })}
                />
                <span>Default plan service ini</span>
              </label>
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={saveMut.isPending}>
                {editing ? 'Simpan Perubahan' : 'Simpan Plan'}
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
        title={`Hapus plan ${deleteTarget?.code || ''}?`}
        description={`Paket "${deleteTarget?.name || ''}" akan dihapus dari daftar paket langganan.`}
        confirmLabel="Hapus Plan"
        loading={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMut.mutate(deleteTarget.id)
        }}
      />
    </div>
  )
}
