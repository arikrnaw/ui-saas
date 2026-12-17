import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  Boxes,
  Building2,
  Database,
  PlugZap,
  Plus,
  Server,
} from 'lucide-react'
import { toast } from 'sonner'
import { clientsApi, clustersApi, provisioningApi, servicesApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
import {
  GlassEmptyState,
  GlassSkeleton,
  GlassStatCard,
} from '@/components/glass/glass-data-display'
import { formatDate } from '@/lib/utils'

export function DashboardPage() {
  const { tx } = useI18n()
  const [pingingId, setPingingId] = useState<string | null>(null)
  const servicesQ = useQuery({ queryKey: ['services'], queryFn: () => servicesApi.list() })
  const clientsQ = useQuery({
    queryKey: ['clients', 'summary'],
    queryFn: () => clientsApi.list({ page: 1, limit: 10 }),
  })
  const clustersQ = useQuery({ queryKey: ['clusters'], queryFn: () => clustersApi.list({}) })
  const jobsQ = useQuery({
    queryKey: ['jobs', 'recent'],
    queryFn: () => provisioningApi.list({ page: 1, limit: 6 }),
    refetchInterval: 8000,
  })

  const services = servicesQ.data?.data || []
  const clientsTotal = clientsQ.data?.meta?.total ?? clientsQ.data?.data?.length ?? 0
  const clusters = clustersQ.data?.data || []
  const jobs = jobsQ.data?.data || []
  const totalTenantDbs = services.reduce((acc, s) => acc + (s.tenant_count || 0), 0)
  const activeJobs = jobs.filter((j) =>
    ['queued', 'running', 'rolling_back'].includes(j.status),
  ).length

  const handleQuickPing = async (id: string, code: string) => {
    setPingingId(id)
    try {
      const res = await servicesApi.testConnection(id)
      if (res.ok) toast.success(`${code} online (${res.latency_ms}ms)`)
      else toast.error(`${code}: ${res.error?.message || 'tidak terjangkau'}`)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPingingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Orkestrator Multi-Service & Multi-DB', 'Multi-Service & Multi-DB Orchestrator')}
        title={tx('Ringkasan Control Plane', 'Control Plane Overview')}
        description={tx(
          'Pantau layanan api-kind-saas, distribusi database tenant PostgreSQL, dan antrean provisioning secara live.',
          'Monitor api-kind-saas services, PostgreSQL tenant database distribution, and live provisioning queues.',
        )}
        actions={
          <>
            <GlassButton variant="glass" size="sm" asChild>
              <Link to="/services">
                <Boxes className="h-3.5 w-3.5" />
                {tx('Kelola Layanan', 'Manage Services')}
              </Link>
            </GlassButton>
            <GlassButton variant="primary" size="sm" asChild>
              <Link to="/clients">
                <Plus className="h-3.5 w-3.5" />
                {tx('Klien Baru', 'New Client')}
              </Link>
            </GlassButton>
          </>
        }
      />

      {/* Row 1: 4 Vitra Liquid Glass KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassStatCard
          title={tx('Layanan Terdaftar', 'Registered Services')}
          value={services.length}
          subtitle={tx('Instance api-kind-saas aktif', 'Active api-kind-saas instances')}
          badge={<StatusBadge status="active" label={tx('Aktif', 'Active')} />}
          icon={<Boxes className="h-5 w-5" />}
          sparkline={[2, 3, 3, 4, 5, Math.max(services.length, 1)]}
          sparklineId="services"
          accent="emerald"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/services"
                className="font-medium text-[var(--primary)] hover:underline inline-flex items-center gap-1"
              >
                {tx('Lihat Layanan', 'View Services')} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/migrations"
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                {tx('Migrasi', 'Migrations')}
              </Link>
            </div>
          }
        />

        <GlassStatCard
          title={tx('Total Klien', 'Total Clients')}
          value={clientsTotal}
          subtitle={tx('Organisasi multi-tenant', 'Multi-tenant organizations')}
          badge={<StatusBadge status="active" label="Multi-Tenant" />}
          icon={<Building2 className="h-5 w-5" />}
          sparkline={[4, 6, 8, 9, 11, Math.max(clientsTotal, 1)]}
          sparklineId="clients"
          accent="blue"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/clients"
                className="font-medium text-[var(--primary)] hover:underline inline-flex items-center gap-1"
              >
                {tx('Kelola Klien', 'Manage Clients')} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/plans"
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                {tx('Paket', 'Plans')}
              </Link>
            </div>
          }
        />

        <GlassStatCard
          title={tx('Database Tenant', 'Tenant Databases')}
          value={totalTenantDbs}
          subtitle={tx(
            `Tersebar di ${clusters.length} cluster PostgreSQL`,
            `Distributed across ${clusters.length} PostgreSQL cluster${clusters.length === 1 ? '' : 's'}`,
          )}
          badge={
            <StatusBadge
              status="info"
              label={`${clusters.length} Cluster${clusters.length === 1 ? '' : 's'}`}
            />
          }
          icon={<Database className="h-5 w-5" />}
          sparkline={[5, 7, 8, 12, 14, Math.max(totalTenantDbs, 1)]}
          sparklineId="dbs"
          accent="indigo"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/clusters"
                className="font-medium text-[var(--primary)] hover:underline inline-flex items-center gap-1"
              >
                PG Clusters <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/migrations"
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                Rollout
              </Link>
            </div>
          }
        />

        <GlassStatCard
          title="Provisioning Queue"
          value={activeJobs}
          subtitle="Auto-refresh setiap 8 detik"
          badge={
            <StatusBadge
              status={activeJobs > 0 ? 'running' : 'active'}
              label={activeJobs > 0 ? 'Running' : 'Idle'}
            />
          }
          icon={<Activity className="h-5 w-5" />}
          sparkline={[3, 2, 4, 1, 2, Math.max(activeJobs, 1)]}
          sparklineId="jobs"
          accent="amber"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/provisioning-jobs"
                className="font-medium text-[var(--primary)] hover:underline inline-flex items-center gap-1"
              >
                Live Log <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
                {jobs.length} terbaru
              </span>
            </div>
          }
        />
      </div>

      {/* Row 2: Bento Grid — Services Topology (7 cols) + Live Timeline (5 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <GlassCard padding="lg" className="space-y-4 xl:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--foreground)]">
                Registered Services (api-kind-saas)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Kelola &amp; uji konektivitas setiap service lintas server
              </p>
            </div>
            <Link
              to="/services"
              className="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0"
            >
              Kelola semua &rarr;
            </Link>
          </div>

          <div className="space-y-2.5">
            {servicesQ.isLoading && (
              <>
                <GlassSkeleton className="h-18 w-full" />
                <GlassSkeleton className="h-18 w-full" />
              </>
            )}

            {!servicesQ.isLoading && services.length === 0 && (
              <GlassEmptyState
                title="Belum ada service terdaftar"
                description="Daftarkan instance api-kind-saas pertama untuk mulai memprovision database tenant."
                icon={<Server className="h-5 w-5" />}
                action={
                  <GlassButton size="sm" variant="primary" asChild>
                    <Link to="/services">Register Service</Link>
                  </GlassButton>
                }
              />
            )}

            {services.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] sm:flex-nowrap"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                    <Server className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
                      <span className="truncate">{svc.name}</span>
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-solid)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)]">
                        {svc.code}
                      </span>
                      <span className="hidden font-mono text-[10px] text-[var(--subtle-foreground)] sm:inline">
                        prefix: {svc.db_prefix}_
                      </span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-xs text-[var(--muted-foreground)]">
                      {svc.internal_url}
                    </div>
                  </div>
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-solid)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--foreground)] tabular-nums">
                    {svc.tenant_count ?? 0} DB
                  </span>
                  <StatusBadge status={svc.status} />
                  <GlassButton
                    size="sm"
                    variant="glass"
                    disabled={pingingId === svc.id}
                    onClick={() => handleQuickPing(svc.id, svc.code)}
                    title="Test koneksi ke /internal/migrations/status"
                  >
                    <PlugZap className="h-3.5 w-3.5 text-[var(--primary)]" />
                    <span className="hidden md:inline">
                      {pingingId === svc.id ? '...' : 'Ping'}
                    </span>
                  </GlassButton>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard padding="lg" className="space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--foreground)]">
                Live Provisioning Timeline
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Auto-refresh tiap 8 detik
              </p>
            </div>
            <Link
              to="/provisioning-jobs"
              className="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0"
            >
              Semua job &rarr;
            </Link>
          </div>

          <div className="space-y-2.5">
            {jobsQ.isLoading && (
              <>
                <GlassSkeleton className="h-16 w-full" />
                <GlassSkeleton className="h-16 w-full" />
              </>
            )}

            {!jobsQ.isLoading && jobs.length === 0 && (
              <GlassEmptyState
                title="Antrean bersih"
                description="Belum ada job provisioning atau maintenance yang berjalan."
                icon={<Activity className="h-5 w-5" />}
              />
            )}

            {jobs.map((job) => (
              <Link
                key={job.id}
                to={`/provisioning-jobs?job=${job.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                    <span className="uppercase tracking-wide">{job.type}</span>
                    <span className="text-[var(--subtle-foreground)]">&bull;</span>
                    <span className="truncate font-mono text-[var(--primary)]">
                      {job.service_code}:{job.client_code}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                    {formatDate(job.queued_at)}
                  </div>
                </div>
                <StatusBadge status={job.status} />
              </Link>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Row 3: PostgreSQL Cluster Infrastructure */}
      <GlassCard padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold tracking-tight text-[var(--foreground)]">
              PostgreSQL Cluster Capacity
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Distribusi database tenant lintas server cluster
            </p>
          </div>
          <Link
            to="/clusters"
            className="text-xs font-semibold text-[var(--primary)] hover:underline shrink-0"
          >
            Kelola cluster &rarr;
          </Link>
        </div>

        {clustersQ.isLoading && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <GlassSkeleton className="h-28 w-full" />
            <GlassSkeleton className="h-28 w-full" />
            <GlassSkeleton className="h-28 w-full" />
          </div>
        )}

        {!clustersQ.isLoading && clusters.length === 0 && (
          <GlassEmptyState
            title="Belum ada PostgreSQL cluster"
            description="Tambahkan minimal satu server PostgreSQL untuk menampung database tenant."
            icon={<Database className="h-5 w-5" />}
            action={
              <GlassButton size="sm" variant="primary" asChild>
                <Link to="/clusters">Tambah Cluster</Link>
              </GlassButton>
            }
          />
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {clusters.map((c) => {
            const pct =
              c.max_tenants > 0 ? Math.min(100, Math.round((c.tenant_count / c.max_tenants) * 100)) : 0
            return (
              <div
                key={c.id}
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="glass-medallion flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                      <Database className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {c.name}
                      </div>
                      <div className="truncate font-mono text-[11px] text-[var(--muted-foreground)]">
                        {c.host}:{c.port}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-[var(--muted-foreground)] tabular-nums">
                    <span>
                      {c.tenant_count} / {c.max_tenants} tenants
                    </span>
                    <span className="font-mono text-[var(--foreground)]">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, 2)}%` }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-[#0071e3] via-[#38bdf8] to-[#10b981]"
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </GlassCard>
    </div>
  )
}
