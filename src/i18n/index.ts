import { useCallback } from 'react'
import { useUIStore } from '@/stores/ui.store'
import type { Locale } from '@/constants/wallpapers'

const ID_MESSAGES = {
  // Language
  'lang.label': 'Bahasa',
  'lang.switchTo': 'Ubah bahasa ke {lang}',
  'lang.switched': 'Bahasa diubah ke {lang}',
  'lang.id': 'Bahasa Indonesia',
  'lang.en': 'English',

  // Common
  'common.search': 'Cari menu...',
  'common.searchQuick': 'Cari cepat',
  'common.searchMenuActions': 'Cari menu & aksi...',
  'common.save': 'Simpan',
  'common.saveChanges': 'Simpan Perubahan',
  'common.cancel': 'Batal',
  'common.confirm': 'Konfirmasi',
  'common.delete': 'Hapus',
  'common.edit': 'Ubah',
  'common.close': 'Tutup',
  'common.add': 'Tambah',
  'common.create': 'Buat',
  'common.processing': 'Memproses...',
  'common.saving': 'Menyimpan...',
  'common.active': 'Aktif',
  'common.live': 'Aktif',
  'common.navigate': 'Navigasi',
  'common.open': 'Buka',
  'common.results': '{count} hasil',
  'common.tryAgain': 'Coba Lagi',
  'common.backToDashboard': 'Kembali ke Dashboard',
  'common.copied': 'Disalin ke clipboard',
  'common.copyFailed': 'Gagal menyalin ke clipboard',

  // Theme & Appearance
  'theme.appearance': 'Tampilan',
  'theme.preference': 'Preferensi Tema',
  'theme.preferenceDesc': 'Tersimpan otomatis di localStorage browser Anda.',
  'theme.light': 'Terang',
  'theme.dark': 'Gelap',
  'theme.system': 'Sistem',
  'theme.lightDesc': 'Kaca frosted terang dan jernih',
  'theme.darkDesc': 'Kaca obsidian gelap transparan',
  'theme.systemDesc': 'Mengikuti pengaturan tema OS',
  'theme.switched': 'Tema diubah ke {theme}',
  'theme.switchAction': 'Ganti ke tampilan {theme}',

  // Wallpaper & Glass
  'wallpaper.title': 'Wallpaper & Liquid Glass',
  'wallpaper.subtitle': 'Latar, aksen warna & refraksi kaca secara langsung',
  'wallpaper.sectionTitle': 'Latar Belakang Wallpaper',
  'wallpaper.sectionDesc': 'Pilih latar belakang HD yang direfraksikan di balik permukaan Liquid Glass.',
  'wallpaper.uploadPhoto': 'Unggah Foto',
  'wallpaper.customPhoto': 'Foto Kustom',
  'wallpaper.customPhotoDesc': 'Unggah gambar dari perangkat Anda',
  'wallpaper.customApplied': 'Wallpaper kustom diterapkan',
  'wallpaper.invalidFile': 'Pilih file gambar (JPG, PNG, atau WebP).',
  'wallpaper.setTo': 'Wallpaper diubah ke {name}',
  'wallpaper.accentColor': 'Warna Aksen',
  'wallpaper.brandAccent': 'Warna Aksen Brand',
  'wallpaper.brandAccentDesc': 'Diterapkan pada tombol utama, ring fokus, switch, dan grafik.',
  'wallpaper.accentSetTo': 'Warna aksen diubah ke {name}',
  'wallpaper.lightDarkness': 'Kegelapan Mode Terang',
  'wallpaper.darkDarkness': 'Kegelapan Mode Gelap',
  'wallpaper.bright': 'Cerah',
  'wallpaper.glassClarity': 'Kejernihan & Refraksi Kaca',
  'wallpaper.glassTitle': 'Refraksi Liquid Glass',
  'wallpaper.glassDesc': 'Atur tingkat transparansi dan kedalaman blur di seluruh panel.',
  'wallpaper.glassSetTo': 'Refraksi kaca diatur ke {name}',
  'wallpaper.densityTitle': 'Kepadatan Tabel',
  'wallpaper.densityComfortable': 'Nyaman',
  'wallpaper.densityComfortableDesc': 'Padding tabel lega dan nyaman dilihat',
  'wallpaper.densityCompact': 'Padat',
  'wallpaper.densityCompactDesc': 'Kepadatan data lebih tinggi untuk daftar besar',
  'wallpaper.densitySetTo': 'Kepadatan tabel diatur ke {name}',

  // Navigation Groups
  'nav.group.overview': 'Ringkasan',
  'nav.group.controlPlane': 'Control Plane',
  'nav.group.operations': 'Operasional',
  'nav.group.administration': 'Administrasi',

  // Navigation Items
  'nav.dashboard': 'Dashboard',
  'nav.dashboard.desc': 'Ringkasan layanan, tenant, cluster, dan antrean provisioning',
  'nav.dashboard.saasDesc': 'Ringkasan kesehatan sistem, tenant logistik, cluster, dan antrean provisioning',
  'nav.services': 'Layanan',
  'nav.services.desc': 'Registrasi dan uji koneksi instance api-kind-saas',
  'nav.clients': 'Klien & DB',
  'nav.clients.desc': 'Organisasi klien dan database tenant multi-service',
  'nav.clients.saasDesc': 'Organisasi klien, langganan, dan database tenant PostgreSQL',
  'nav.clientDetail': 'Detail Klien',
  'nav.clusters': 'Cluster PG',
  'nav.clusters.desc': 'Server cluster PostgreSQL dan kapasitas tenant',
  'nav.plans': 'Paket',
  'nav.plans.desc': 'Paket langganan, limit, dan feature flag per layanan',
  'nav.plans.saasDesc': 'Paket langganan, limit user/shipment, dan feature flag',
  'nav.provisioning': 'Provisioning',
  'nav.provisioning.desc': 'Monitor job provisioning & maintenance secara live',
  'nav.migrations': 'Migrasi',
  'nav.migrations.desc': 'Status versi schema dan rollout migrasi database',
  'nav.backups': 'Backup & Drive',
  'nav.backups.desc': 'Backup mingguan otomatis PostgreSQL ke Google Drive',
  'nav.uptime': 'Uptime & Alert',
  'nav.uptime.desc': 'Monitor kesehatan server, WAHA, SSL, Disk & alert WA otomatis',
  'nav.aiHub': 'AI & WA Hub',
  'nav.aiHub.desc': 'Pusat AI Gateway (Gemini/OpenAI/Groq) & routing Bot WA lintas project',
  'nav.adminUsers': 'Admin Users',
  'nav.adminUsers.desc': 'Manajemen superadmin, operator, dan viewer control plane',
  'nav.settings': 'Pengaturan',
  'nav.settings.desc': 'Profil akun, keamanan, bahasa, dan tampilan Liquid Glass',

  // Header & Sidebar
  'header.accountSettings': 'Pengaturan Akun & Tampilan',
  'header.signOut': 'Keluar',
  'header.sessionEnded': 'Sesi berakhir',
  'sidebar.expand': 'Perluas sidebar',
  'sidebar.collapse': 'Ciutkan sidebar',

  // Command Menu
  'cmd.placeholder': 'Cari halaman control plane, klien, cluster, migrasi...',
  'cmd.navigation': 'Navigasi',
  'cmd.quickActions': 'Aksi Cepat',

  // Confirm Dialog & Error Boundary
  'confirm.typeToConfirmPrefix': 'Ketik',
  'confirm.typeToConfirmSuffix': 'untuk konfirmasi',
  'error.boundaryTitle': 'Terjadi kesalahan tampilan',
  'error.boundaryDesc':
    'Halaman mengalami gangguan tak terduga. Coba muat ulang bagian ini atau kembali ke Dashboard.',
} as const

export type TranslationKey = keyof typeof ID_MESSAGES

const EN_MESSAGES: Record<TranslationKey, string> = {
  // Language
  'lang.label': 'Language',
  'lang.switchTo': 'Switch language to {lang}',
  'lang.switched': 'Language switched to {lang}',
  'lang.id': 'Bahasa Indonesia',
  'lang.en': 'English',

  // Common
  'common.search': 'Search menu...',
  'common.searchQuick': 'Quick search',
  'common.searchMenuActions': 'Search menu & actions...',
  'common.save': 'Save',
  'common.saveChanges': 'Save Changes',
  'common.cancel': 'Cancel',
  'common.confirm': 'Confirm',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.close': 'Close',
  'common.add': 'Add',
  'common.create': 'Create',
  'common.processing': 'Processing...',
  'common.saving': 'Saving...',
  'common.active': 'Active',
  'common.live': 'Live',
  'common.navigate': 'Navigate',
  'common.open': 'Open',
  'common.results': '{count} results',
  'common.tryAgain': 'Try Again',
  'common.backToDashboard': 'Back to Dashboard',
  'common.copied': 'Copied to clipboard',
  'common.copyFailed': 'Failed to copy to clipboard',

  // Theme & Appearance
  'theme.appearance': 'Appearance',
  'theme.preference': 'Theme Preference',
  'theme.preferenceDesc': 'Saved automatically to your browser localStorage.',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.system': 'System',
  'theme.lightDesc': 'Crisp frosted daylight glass',
  'theme.darkDesc': 'Deep obsidian translucent glass',
  'theme.systemDesc': 'Follows OS appearance',
  'theme.switched': 'Appearance set to {theme}',
  'theme.switchAction': 'Switch to {theme} Appearance',

  // Wallpaper & Glass
  'wallpaper.title': 'Wallpaper & Liquid Glass',
  'wallpaper.subtitle': 'Live backdrop, brand accent & glass refraction',
  'wallpaper.sectionTitle': 'Ambient Backdrop',
  'wallpaper.sectionDesc': 'Choose the HD backdrop refracted behind Liquid Glass surfaces.',
  'wallpaper.uploadPhoto': 'Upload Photo',
  'wallpaper.customPhoto': 'Custom Photo',
  'wallpaper.customPhotoDesc': 'Upload an image from your device',
  'wallpaper.customApplied': 'Custom wallpaper applied',
  'wallpaper.invalidFile': 'Please select an image file (JPG, PNG, or WebP).',
  'wallpaper.setTo': 'Wallpaper set to {name}',
  'wallpaper.accentColor': 'Accent Color',
  'wallpaper.brandAccent': 'Brand Accent Color',
  'wallpaper.brandAccentDesc': 'Applied across primary buttons, focus rings, switches, and charts.',
  'wallpaper.accentSetTo': 'Accent color set to {name}',
  'wallpaper.lightDarkness': 'Light Mode Darkness',
  'wallpaper.darkDarkness': 'Dark Mode Darkness',
  'wallpaper.bright': 'Bright',
  'wallpaper.glassClarity': 'Glass Clarity & Refraction',
  'wallpaper.glassTitle': 'Liquid Glass Refraction',
  'wallpaper.glassDesc': 'Adjust surface translucency and backdrop blur depth across panels.',
  'wallpaper.glassSetTo': 'Glass refraction set to {name}',
  'wallpaper.densityTitle': 'Table Density',
  'wallpaper.densityComfortable': 'Comfortable',
  'wallpaper.densityComfortableDesc': 'Generous table padding and breathing room',
  'wallpaper.densityCompact': 'Compact',
  'wallpaper.densityCompactDesc': 'Higher data density for large lists',
  'wallpaper.densitySetTo': 'Table density set to {name}',

  // Navigation Groups
  'nav.group.overview': 'Overview',
  'nav.group.controlPlane': 'Control Plane',
  'nav.group.operations': 'Operations',
  'nav.group.administration': 'Administration',

  // Navigation Items
  'nav.dashboard': 'Dashboard',
  'nav.dashboard.desc': 'Overview of services, tenants, clusters, and provisioning queue',
  'nav.dashboard.saasDesc': 'System health overview, logistics tenants, clusters, and provisioning queue',
  'nav.services': 'Services',
  'nav.services.desc': 'Register and test connections for api-kind-saas instances',
  'nav.clients': 'Clients & DBs',
  'nav.clients.desc': 'Client organizations and multi-service tenant databases',
  'nav.clients.saasDesc': 'Client organizations, subscriptions, and PostgreSQL tenant databases',
  'nav.clientDetail': 'Client Detail',
  'nav.clusters': 'PG Clusters',
  'nav.clusters.desc': 'PostgreSQL cluster servers and tenant capacity',
  'nav.plans': 'Plans',
  'nav.plans.desc': 'Subscription plans, limits, and feature flags per service',
  'nav.plans.saasDesc': 'Subscription plans, user/shipment limits, and feature flags',
  'nav.provisioning': 'Provisioning',
  'nav.provisioning.desc': 'Live monitor for provisioning & maintenance jobs',
  'nav.migrations': 'Migrations',
  'nav.migrations.desc': 'Schema version status and database migration rollouts',
  'nav.backups': 'Backup & Drive',
  'nav.backups.desc': 'Automated weekly PostgreSQL backups to Google Drive',
  'nav.uptime': 'Uptime & Alerts',
  'nav.uptime.desc': 'Server health, WAHA, SSL, Disk checks & automated WA alerts',
  'nav.aiHub': 'AI & WA Hub',
  'nav.aiHub.desc': 'Centralized AI Gateway & multi-app WhatsApp Bot routing',
  'nav.adminUsers': 'Admin Users',
  'nav.adminUsers.desc': 'Manage superadmin, operator, and viewer control plane access',
  'nav.settings': 'Settings',
  'nav.settings.desc': 'Account profile, security, language, and Liquid Glass appearance',

  // Header & Sidebar
  'header.accountSettings': 'Account & Appearance Settings',
  'header.signOut': 'Sign Out',
  'header.sessionEnded': 'Session ended',
  'sidebar.expand': 'Expand sidebar',
  'sidebar.collapse': 'Collapse sidebar',

  // Command Menu
  'cmd.placeholder': 'Search control plane pages, clients, clusters, migrations...',
  'cmd.navigation': 'Navigation',
  'cmd.quickActions': 'Quick Actions',

  // Confirm Dialog & Error Boundary
  'confirm.typeToConfirmPrefix': 'Type',
  'confirm.typeToConfirmSuffix': 'to confirm',
  'error.boundaryTitle': 'Something went wrong',
  'error.boundaryDesc':
    'An unexpected error interrupted this view. You can retry or return to the Dashboard.',
}

const DICTIONARIES: Record<Locale, Record<TranslationKey, string>> = {
  id: ID_MESSAGES,
  en: EN_MESSAGES,
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const template = DICTIONARIES[locale][key] ?? ID_MESSAGES[key]
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`,
  )
}

export function useI18n() {
  const locale = useUIStore((s) => s.locale)
  const setLocale = useUIStore((s) => s.setLocale)
  const toggleLocale = useUIStore((s) => s.toggleLocale)

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale],
  )

  const tx = useCallback(
    (idText: string, enText: string) => (locale === 'en' ? enText : idText),
    [locale],
  )

  return { locale, setLocale, toggleLocale, t, tx }
}
