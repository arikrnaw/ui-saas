import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Check,
  CheckCircle2,
  KeyRound,
  Laptop,
  Mail,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Terminal,
  Upload,
  UserCog,
} from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { useI18n } from '@/i18n'
import {
  ACCENT_PRESETS,
  WALLPAPER_PRESETS,
  type DensityMode,
  type GlassIntensity,
  type Locale,
  type ThemeMode,
} from '@/constants/wallpapers'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassAvatar, GlassBadge } from '@/components/glass/glass-data-display'
import {
  GlassTabs,
  GlassTabsContent,
  GlassTabsList,
  GlassTabsTrigger,
} from '@/components/glass/glass-overlays'
import { Label, Switch } from '@/components/ui/primitives'
import { cn, formatDate } from '@/lib/utils'

export function SettingsPage() {
  const { user, setUser } = useAuthStore()
  const theme = useUIStore((s) => s.theme)
  const setTheme = useUIStore((s) => s.setTheme)
  const ambientBackdrop = useUIStore((s) => s.ambientBackdrop)
  const backdropDimLight = useUIStore((s) => s.backdropDimLight)
  const backdropDimDark = useUIStore((s) => s.backdropDimDark)
  const accentColor = useUIStore((s) => s.accentColor)
  const customBackdropUrl = useUIStore((s) => s.customBackdropUrl)
  const glassIntensity = useUIStore((s) => s.glassIntensity)
  const density = useUIStore((s) => s.density)
  const updateAppearance = useUIStore((s) => s.updateAppearance)
  const { locale, setLocale, t, tx } = useI18n()

  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: authApi.me,
  })

  const profile = meQuery.data ?? user

  const [profileForm, setProfileForm] = useState({ name: '', email: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [togglingOtp, setTogglingOtp] = useState(false)
  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [savingPw, setSavingPw] = useState(false)

  useEffect(() => {
    if (meQuery.data) {
      setUser(meQuery.data)
      setProfileForm({ name: meQuery.data.name || '', email: meQuery.data.email || '' })
    } else if (user && !profileForm.name && !profileForm.email) {
      setProfileForm({ name: user.name || '', email: user.email || '' })
    }
  }, [meQuery.data])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const updated = await authApi.updateMe({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
      })
      setUser(updated)
      meQuery.refetch()
      toast.success('Profil akun berhasil diperbarui')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleToggleOtp = async (nextValue: boolean) => {
    setTogglingOtp(true)
    try {
      const updated = await authApi.updateMe({ login_otp_enabled: nextValue })
      setUser(updated)
      meQuery.refetch()
      toast.success(
        nextValue
          ? 'Verifikasi OTP email saat login diaktifkan'
          : 'Verifikasi OTP email saat login dinonaktifkan',
      )
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setTogglingOtp(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast.error('Konfirmasi password baru tidak cocok')
      return
    }
    setSavingPw(true)
    try {
      await authApi.changePassword({
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      })
      setPwForm({ current_password: '', new_password: '', confirm_password: '' })
      toast.success('Password berhasil diubah')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSavingPw(false)
    }
  }

  const handleCustomWallpaper = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Pilih gambar JPG, PNG, atau WebP.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      if (result) {
        updateAppearance({
          ambientBackdrop: 'custom',
          customBackdropUrl: result,
        })
        toast.success('Wallpaper kustom diterapkan')
      }
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const otpEnabled = Boolean(profile?.login_otp_enabled)
  const smtpConfigured = Boolean(profile?.smtp_configured)

  const themeOptions: { value: ThemeMode; label: string; description: string; icon: typeof Sun }[] =
    [
      { value: 'light', label: t('theme.light'), description: t('theme.lightDesc'), icon: Sun },
      { value: 'dark', label: t('theme.dark'), description: t('theme.darkDesc'), icon: Moon },
      {
        value: 'system',
        label: t('theme.system'),
        description: t('theme.systemDesc'),
        icon: Laptop,
      },
    ]

  const glassOptions: { value: GlassIntensity; label: string; desc: string }[] = [
    {
      value: 'subtle',
      label: 'Clear Crystal',
      desc: tx(
        'Ultra-jernih dengan refraksi latar yang tajam',
        'Ultra-clear optical glass with crisp backdrop refraction',
      ),
    },
    {
      value: 'balanced',
      label: 'Liquid Glass',
      desc: tx(
        'Refraksi optik & kedalaman khas macOS Tahoe',
        'Authentic macOS Tahoe optical refraction & depth',
      ),
    },
    {
      value: 'frosted',
      label: 'Deep Frosted',
      desc: tx(
        'Difusi lebih pekat untuk keterbacaan tabel padat',
        'Stronger diffusion for dense table legibility',
      ),
    },
  ]

  const densityOptions: { value: DensityMode; label: string; desc: string }[] = [
    {
      value: 'comfortable',
      label: t('wallpaper.densityComfortable'),
      desc: t('wallpaper.densityComfortableDesc'),
    },
    {
      value: 'compact',
      label: t('wallpaper.densityCompact'),
      desc: t('wallpaper.densityCompactDesc'),
    },
  ]

  const languageOptions: { value: Locale; code: string; label: string; desc: string }[] = [
    {
      value: 'id',
      code: 'ID',
      label: 'Bahasa Indonesia',
      desc: tx('Tampilkan seluruh antarmuka dalam Bahasa Indonesia', 'Display interface in Bahasa Indonesia'),
    },
    {
      value: 'en',
      code: 'EN',
      label: 'English',
      desc: tx('Tampilkan seluruh antarmuka dalam bahasa Inggris', 'Display interface in English (US)'),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Workspace & Keamanan', 'Workspace & Security')}
        title={t('nav.settings')}
        description={tx(
          'Kelola profil admin, verifikasi OTP email saat login, reset password, bahasa, dan preferensi tampilan Vitra Liquid Glass.',
          'Manage admin profile, login email OTP verification, password reset, interface language, and Vitra Liquid Glass appearance.',
        )}
      />

      <GlassTabs defaultValue="account" className="w-full">
        <GlassTabsList aria-label={tx('Bagian pengaturan', 'Settings sections')}>
          <GlassTabsTrigger value="account">
            <UserCog className="h-4 w-4" />
            {tx('Akun & Keamanan', 'Account & Security')}
          </GlassTabsTrigger>
          <GlassTabsTrigger value="appearance">
            <Palette className="h-4 w-4" />
            {tx('Tampilan & Bahasa', 'Appearance & Language')}
          </GlassTabsTrigger>
        </GlassTabsList>

        {/* Account & Security Tab */}
        <GlassTabsContent value="account">
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
            {/* Left Column: Profile + Email OTP */}
            <div className="space-y-5 xl:col-span-7">
              <GlassCard padding="lg" className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex items-center gap-3.5">
                    <GlassAvatar name={profile?.name || 'Admin'} size="md" />
                    <div>
                      <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                        Profil Akun
                      </h2>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Informasi identitas dan email penerima kode verifikasi.
                      </p>
                    </div>
                  </div>
                  <GlassBadge tone="info" showIcon={false} className="font-mono uppercase">
                    {profile?.role || 'admin'}
                  </GlassBadge>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="settings-name">Nama Lengkap</Label>
                      <GlassInput
                        id="settings-name"
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        placeholder="Super Admin"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="settings-email">Email Akun</Label>
                      <GlassInput
                        id="settings-email"
                        type="email"
                        required
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        placeholder="admin@example.com"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                    <div className="text-xs text-[var(--muted-foreground)]">
                      Login terakhir:{' '}
                      <span className="font-medium text-[var(--foreground)]">
                        {formatDate(profile?.last_login_at)}
                      </span>
                    </div>
                    <GlassButton type="submit" variant="primary" disabled={savingProfile}>
                      {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
                    </GlassButton>
                  </div>
                </form>
              </GlassCard>

              {/* Email OTP Login Verification */}
              <GlassCard padding="lg" className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--success)]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                        Verifikasi Login via Email (OTP)
                      </h2>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Tambahkan lapisan keamanan 2FA dengan kode 6 digit ke email setiap kali
                        login.
                      </p>
                    </div>
                  </div>

                  <Switch
                    checked={otpEnabled}
                    disabled={togglingOtp}
                    aria-label="Toggle verifikasi OTP email"
                    onCheckedChange={(checked) => handleToggleOtp(checked)}
                  />
                </div>

                <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Status Verifikasi Login</span>
                    <GlassBadge tone={otpEnabled ? 'success' : 'neutral'} showIcon={false}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {otpEnabled ? 'Aktif — Wajib Kode Email' : 'Nonaktif'}
                    </GlassBadge>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Email Tujuan OTP</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[var(--foreground)]">
                      <Mail className="h-3.5 w-3.5 text-[var(--primary)]" />
                      {profile?.email || '—'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted-foreground)]">Pengiriman Email (SMTP)</span>
                    <GlassBadge tone={smtpConfigured ? 'info' : 'warning'} showIcon={false}>
                      {smtpConfigured ? (
                        <Mail className="h-3 w-3" />
                      ) : (
                        <Terminal className="h-3 w-3" />
                      )}
                      {smtpConfigured ? 'SMTP Terkonfigurasi' : 'Mode Dev (Console)'}
                    </GlassBadge>
                  </div>

                  {!smtpConfigured && (
                    <div className="border-t border-[var(--border-subtle)] pt-2.5 leading-relaxed text-[var(--muted-foreground)]">
                      SMTP belum diisi di{' '}
                      <code className="font-mono text-[var(--foreground)]">api-saas/.env</code>.
                      Selama mode development, kode OTP akan ditampilkan di log server &amp; layar
                      login untuk pengujian. Isi{' '}
                      <code className="font-mono text-[var(--foreground)]">SMTP_HOST</code>,{' '}
                      <code className="font-mono text-[var(--foreground)]">SMTP_PORT</code>,{' '}
                      <code className="font-mono text-[var(--foreground)]">SMTP_USER</code>,{' '}
                      <code className="font-mono text-[var(--foreground)]">SMTP_PASS</code>, dan{' '}
                      <code className="font-mono text-[var(--foreground)]">SMTP_FROM</code> untuk
                      mengirim email sungguhan.
                    </div>
                  )}
                </div>
              </GlassCard>
            </div>

            {/* Right Column: Change Password */}
            <GlassCard padding="lg" className="space-y-5 xl:col-span-5">
              <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--warning)]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                    Ganti / Reset Password
                  </h2>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Ubah password akun yang sedang login (minimal 8 karakter).
                  </p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pw-current">Password Saat Ini</Label>
                  <GlassInput
                    id="pw-current"
                    type="password"
                    required
                    value={pwForm.current_password}
                    onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                    placeholder="••••••••"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pw-new">Password Baru</Label>
                  <GlassInput
                    id="pw-new"
                    type="password"
                    required
                    minLength={8}
                    value={pwForm.new_password}
                    onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                    placeholder="Minimal 8 karakter"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pw-confirm">Konfirmasi Password Baru</Label>
                  <GlassInput
                    id="pw-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={pwForm.confirm_password}
                    onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                    placeholder="Ulangi password baru"
                  />
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--muted-foreground)]">
                  Demi keamanan, setelah password diubah semua refresh token sesi lain akan otomatis
                  dicabut.
                </div>

                <GlassButton type="submit" variant="primary" className="w-full" disabled={savingPw}>
                  {savingPw ? 'Memproses...' : 'Perbarui Password'}
                </GlassButton>
              </form>
            </GlassCard>
          </div>
        </GlassTabsContent>

        {/* Appearance Tab — Full Vitra Liquid Glass Customization */}
        <GlassTabsContent value="appearance">
          <div className="max-w-3xl space-y-5">
            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {tx('Bahasa Antarmuka', 'Interface Language')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {tx(
                    'Ganti antara Bahasa Indonesia dan English secara instan di seluruh halaman.',
                    'Switch between Bahasa Indonesia and English instantaneously across all views.',
                  )}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {languageOptions.map((opt) => {
                  const active = locale === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setLocale(opt.value)
                        toast.success(
                          opt.value === 'id'
                            ? 'Bahasa diubah ke Bahasa Indonesia'
                            : 'Language switched to English',
                        )
                      }}
                      aria-pressed={active}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <span className="mt-0.5 inline-flex h-7 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-solid)] font-mono text-xs font-semibold text-[var(--foreground)] shadow-sm">
                        {opt.code}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </GlassCard>

            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {t('theme.preference')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {t('theme.preferenceDesc')}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon
                  const active = theme === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setTheme(opt.value)
                        toast.success(t('theme.switched', { theme: opt.label }))
                      }}
                      className={cn(
                        'flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <Icon className="h-4.5 w-4.5" />
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      {t('wallpaper.brandAccent')}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {t('wallpaper.brandAccentDesc')}
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)]">
                    {ACCENT_PRESETS.find((a) => a.value === accentColor)?.label}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {ACCENT_PRESETS.map((accent) => {
                    const active = accentColor === accent.value
                    return (
                      <button
                        key={accent.value}
                        type="button"
                        onClick={() => {
                          updateAppearance({ accentColor: accent.value })
                          toast.success(t('wallpaper.accentSetTo', { name: accent.label }))
                        }}
                        aria-pressed={active}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer',
                          active
                            ? 'glass-nav-active'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                        )}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-sm"
                          style={{ backgroundColor: accent.swatch }}
                        >
                          {active && <Check className="h-3.5 w-3.5 text-white" />}
                        </span>
                        <span className="truncate text-xs font-semibold text-[var(--foreground)]">
                          {accent.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </GlassCard>

            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {t('wallpaper.sectionTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {t('wallpaper.sectionDesc')}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {WALLPAPER_PRESETS.map((opt) => {
                  const active = ambientBackdrop === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        updateAppearance({ ambientBackdrop: opt.value })
                        toast.success(`Wallpaper diubah ke ${opt.label}`)
                      }}
                      className={cn(
                        'flex flex-col gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <div className="h-14 w-full overflow-hidden rounded-xl border border-white/40 shadow-inner">
                        {opt.image ? (
                          <img
                            src={opt.image}
                            alt={opt.label}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className={cn('h-full w-full', opt.swatch)} aria-hidden="true" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                      </div>
                    </button>
                  )
                })}

                <label
                  className={cn(
                    'flex flex-col gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer',
                    ambientBackdrop === 'custom'
                      ? 'glass-nav-active'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                  )}
                >
                  <div className="flex h-14 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]">
                    {customBackdropUrl ? (
                      <img
                        src={customBackdropUrl}
                        alt="Custom wallpaper"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Upload className="h-4.5 w-4.5 text-[var(--muted-foreground)]" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {t('wallpaper.customPhoto')}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                      {t('wallpaper.customPhotoDesc')}
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomWallpaper}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                {/* Light Mode Darkness */}
                <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="settings-backdrop-dim-light"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Sun className="h-3.5 w-3.5 text-[var(--warning)]" />
                      {t('wallpaper.lightDarkness')}
                    </Label>
                    <span className="rounded-full bg-[var(--surface-solid)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--foreground)] tabular-nums">
                      {backdropDimLight}%
                    </span>
                  </div>
                  <input
                    id="settings-backdrop-dim-light"
                    type="range"
                    min={0}
                    max={85}
                    step={1}
                    value={backdropDimLight}
                    onChange={(e) => updateAppearance({ backdropDimLight: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--border-strong)] accent-[var(--primary)]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 10, 25, 45].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => updateAppearance({ backdropDimLight: level })}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer tabular-nums',
                          backdropDimLight === level
                            ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                            : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {level === 0 ? t('wallpaper.bright') : `${level}%`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dark Mode Darkness */}
                <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="settings-backdrop-dim-dark"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Moon className="h-3.5 w-3.5 text-[var(--primary)]" />
                      {t('wallpaper.darkDarkness')}
                    </Label>
                    <span className="rounded-full bg-[var(--surface-solid)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--foreground)] tabular-nums">
                      {backdropDimDark}%
                    </span>
                  </div>
                  <input
                    id="settings-backdrop-dim-dark"
                    type="range"
                    min={0}
                    max={85}
                    step={1}
                    value={backdropDimDark}
                    onChange={(e) => updateAppearance({ backdropDimDark: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--border-strong)] accent-[var(--primary)]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[15, 35, 55, 75].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => updateAppearance({ backdropDimDark: level })}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer tabular-nums',
                          backdropDimDark === level
                            ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                            : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {level}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </GlassCard>

            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {t('wallpaper.glassTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {t('wallpaper.glassDesc')}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {glassOptions.map((opt) => {
                  const active = glassIntensity === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        updateAppearance({ glassIntensity: opt.value })
                        toast.success(t('wallpaper.glassSetTo', { name: opt.label }))
                      }}
                      className={cn(
                        'rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <p className="text-sm font-semibold text-[var(--foreground)]">{opt.label}</p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                    </button>
                  )
                })}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {t('wallpaper.densityTitle')}
                </p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  {densityOptions.map((opt) => {
                    const active = density === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          updateAppearance({ density: opt.value })
                          toast.success(t('wallpaper.densitySetTo', { name: opt.label }))
                        }}
                        className={cn(
                          'rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                          active
                            ? 'glass-nav-active'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                        )}
                      >
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            </GlassCard>
          </div>
        </GlassTabsContent>
      </GlassTabs>
    </div>
  )
}
