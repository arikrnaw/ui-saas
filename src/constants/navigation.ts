import {
  Activity,
  Bot,
  Boxes,
  Building2,
  CloudUpload,
  Database,
  GitBranch,
  HeartPulse,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { TranslationKey } from '@/i18n'

export interface NavItem {
  label: string
  labelKey: TranslationKey
  path: string
  icon: LucideIcon
  description: string
  descriptionKey: TranslationKey
  superadminOnly?: boolean
}

export interface NavGroup {
  title: string
  titleKey: TranslationKey
  items: NavItem[]
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    titleKey: 'nav.group.overview',
    items: [
      {
        label: 'Dashboard',
        labelKey: 'nav.dashboard',
        path: '/',
        icon: LayoutDashboard,
        description: 'Ringkasan layanan, tenant, cluster, dan antrean provisioning',
        descriptionKey: 'nav.dashboard.desc',
      },
    ],
  },
  {
    title: 'Control Plane',
    titleKey: 'nav.group.controlPlane',
    items: [
      {
        label: 'Services',
        labelKey: 'nav.services',
        path: '/services',
        icon: Boxes,
        description: 'Registrasi dan uji koneksi instance api-kind-saas',
        descriptionKey: 'nav.services.desc',
      },
      {
        label: 'Clients & DBs',
        labelKey: 'nav.clients',
        path: '/clients',
        icon: Building2,
        description: 'Organisasi client dan database tenant multi-service',
        descriptionKey: 'nav.clients.desc',
      },
      {
        label: 'PG Clusters',
        labelKey: 'nav.clusters',
        path: '/clusters',
        icon: Database,
        description: 'Server PostgreSQL cluster dan kapasitas tenant',
        descriptionKey: 'nav.clusters.desc',
      },
      {
        label: 'Plans',
        labelKey: 'nav.plans',
        path: '/plans',
        icon: Package,
        description: 'Paket langganan, limit, dan feature flag per service',
        descriptionKey: 'nav.plans.desc',
      },
    ],
  },
  {
    title: 'Operations',
    titleKey: 'nav.group.operations',
    items: [
      {
        label: 'Provisioning',
        labelKey: 'nav.provisioning',
        path: '/provisioning-jobs',
        icon: Activity,
        description: 'Monitor job provisioning & maintenance secara live',
        descriptionKey: 'nav.provisioning.desc',
      },
      {
        label: 'Migrations',
        labelKey: 'nav.migrations',
        path: '/migrations',
        icon: GitBranch,
        description: 'Status versi schema dan rollout migrasi database',
        descriptionKey: 'nav.migrations.desc',
      },
      {
        label: 'Backup & Drive',
        labelKey: 'nav.backups',
        path: '/backups',
        icon: CloudUpload,
        description: 'Backup mingguan otomatis PostgreSQL ke Google Drive',
        descriptionKey: 'nav.backups.desc',
      },
      {
        label: 'Uptime & Alert',
        labelKey: 'nav.uptime',
        path: '/uptime',
        icon: HeartPulse,
        description: 'Monitor kesehatan server, WAHA, SSL, Disk & alert WA otomatis',
        descriptionKey: 'nav.uptime.desc',
      },
      {
        label: 'AI & WA Hub',
        labelKey: 'nav.aiHub',
        path: '/ai-hub',
        icon: Bot,
        description: 'Pusat AI Gateway (Gemini/OpenAI/Groq) & routing Bot WA lintas project',
        descriptionKey: 'nav.aiHub.desc',
      },
    ],
  },
  {
    title: 'Administration',
    titleKey: 'nav.group.administration',
    items: [
      {
        label: 'Admin Users',
        labelKey: 'nav.adminUsers',
        path: '/admin-users',
        icon: ShieldCheck,
        description: 'Manajemen superadmin, operator, dan viewer',
        descriptionKey: 'nav.adminUsers.desc',
        superadminOnly: true,
      },
      {
        label: 'Settings',
        labelKey: 'nav.settings',
        path: '/settings',
        icon: Settings,
        description: 'Profil akun, verifikasi OTP, password, dan tampilan Liquid Glass',
        descriptionKey: 'nav.settings.desc',
      },
    ],
  },
]

export const ALL_NAV_ITEMS: NavItem[] = NAVIGATION_GROUPS.flatMap((group) => group.items)

export const ROUTE_BREADCRUMBS: Record<
  string,
  { groupKey: TranslationKey; labelKey: TranslationKey }
> = {
  '/': { groupKey: 'nav.group.overview', labelKey: 'nav.dashboard' },
  '/services': { groupKey: 'nav.group.controlPlane', labelKey: 'nav.services' },
  '/clients': { groupKey: 'nav.group.controlPlane', labelKey: 'nav.clients' },
  '/clusters': { groupKey: 'nav.group.controlPlane', labelKey: 'nav.clusters' },
  '/plans': { groupKey: 'nav.group.controlPlane', labelKey: 'nav.plans' },
  '/provisioning-jobs': { groupKey: 'nav.group.operations', labelKey: 'nav.provisioning' },
  '/migrations': { groupKey: 'nav.group.operations', labelKey: 'nav.migrations' },
  '/backups': { groupKey: 'nav.group.operations', labelKey: 'nav.backups' },
  '/uptime': { groupKey: 'nav.group.operations', labelKey: 'nav.uptime' },
  '/ai-hub': { groupKey: 'nav.group.operations', labelKey: 'nav.aiHub' },
  '/admin-users': { groupKey: 'nav.group.administration', labelKey: 'nav.adminUsers' },
  '/settings': { groupKey: 'nav.group.administration', labelKey: 'nav.settings' },
}

export function resolveBreadcrumb(
  pathname: string,
): { groupKey: TranslationKey; labelKey: TranslationKey } {
  if (ROUTE_BREADCRUMBS[pathname]) return ROUTE_BREADCRUMBS[pathname]
  if (pathname.startsWith('/clients/')) {
    return { groupKey: 'nav.group.controlPlane', labelKey: 'nav.clientDetail' }
  }
  return { groupKey: 'nav.group.overview', labelKey: 'nav.dashboard' }
}
