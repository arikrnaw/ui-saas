import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Laptop,
  Layers,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
} from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { useI18n } from '@/i18n'
import { type ThemeMode } from '@/constants/wallpapers'
import { getErrorMessage } from '@/lib/axios'
import { TahoeBackdrop } from '@/components/layout/tahoe-backdrop'
import { WallpaperSwitcher } from '@/components/layout/wallpaper-switcher'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge } from '@/components/glass/glass-data-display'
import {
  GlassDropdown,
  GlassDropdownContent,
  GlassDropdownItem,
  GlassDropdownLabel,
  GlassDropdownTrigger,
} from '@/components/glass/glass-overlays'
import { Label } from '@/components/ui/primitives'
import type { LoginOtpChallengeResponse } from '@/types/api'

export function LoginPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)
  const theme = useUIStore((s) => s.theme)
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const setTheme = useUIStore((s) => s.setTheme)
  const { t, tx } = useI18n()

  const [email, setEmail] = useState('admin@example.com')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const [otpChallenge, setOtpChallenge] = useState<LoginOtpChallengeResponse | null>(null)
  const [otpCode, setOtpCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const handleThemeSelect = (next: ThemeMode) => {
    setTheme(next)
    const label =
      next === 'light' ? t('theme.light') : next === 'dark' ? t('theme.dark') : t('theme.system')
    toast.success(t('theme.switched', { theme: label }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await authApi.login({ email, password })
      if (data.requires_otp) {
        setOtpChallenge(data)
        setOtpCode('')
        setCooldown(data.resend_cooldown || 60)
        toast.info(`Kode verifikasi telah dikirim ke ${data.email_masked}`)
        return
      }
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: data.admin,
      })
      toast.success(`Selamat datang, ${data.admin.name}`)
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err, 'Login gagal. Periksa email & password.'))
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otpChallenge) return
    const cleaned = otpCode.replace(/\D/g, '')
    if (cleaned.length !== 6) {
      toast.error('Masukkan 6 digit kode verifikasi')
      return
    }
    setVerifying(true)
    try {
      const data = await authApi.verifyOtp({
        challenge_token: otpChallenge.challenge_token,
        code: cleaned,
      })
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: data.admin,
      })
      toast.success(`Verifikasi berhasil. Selamat datang, ${data.admin.name}`)
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err, 'Kode verifikasi tidak valid'))
    } finally {
      setVerifying(false)
    }
  }

  const handleResendOtp = async () => {
    if (!otpChallenge || cooldown > 0) return
    setResending(true)
    try {
      const res = await authApi.resendOtp({ challenge_token: otpChallenge.challenge_token })
      setOtpChallenge((prev) =>
        prev
          ? {
              ...prev,
              delivery_mode: res.delivery_mode,
              dev_otp_code: res.dev_otp_code,
              expires_in: res.expires_in,
            }
          : prev,
      )
      setCooldown(res.resend_cooldown || 60)
      toast.success(`Kode baru telah dikirim ke ${res.email_masked}`)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengirim ulang kode'))
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="liquid-canvas relative flex min-h-screen flex-col items-center justify-center p-4 text-[var(--foreground)]">
      <TahoeBackdrop />

      {/* Top-Right Appearance Controls */}
      <div className="fixed right-4 top-4 z-20 flex items-center gap-2">
        <LanguageSwitcher />
        <WallpaperSwitcher />
        <GlassDropdown>
          <GlassDropdownTrigger asChild>
            <GlassButton variant="glass" size="icon" aria-label={t('theme.appearance')}>
              {resolvedTheme === 'dark' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </GlassButton>
          </GlassDropdownTrigger>
          <GlassDropdownContent align="end">
            <GlassDropdownLabel>{t('theme.appearance')}</GlassDropdownLabel>
            <GlassDropdownItem onClick={() => handleThemeSelect('light')}>
              <Sun className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span className="flex-1">{t('theme.light')}</span>
              {theme === 'light' && (
                <span className="text-xs font-medium text-[var(--primary)]">
                  {t('common.active')}
                </span>
              )}
            </GlassDropdownItem>
            <GlassDropdownItem onClick={() => handleThemeSelect('dark')}>
              <Moon className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span className="flex-1">{t('theme.dark')}</span>
              {theme === 'dark' && (
                <span className="text-xs font-medium text-[var(--primary)]">
                  {t('common.active')}
                </span>
              )}
            </GlassDropdownItem>
            <GlassDropdownItem onClick={() => handleThemeSelect('system')}>
              <Laptop className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span className="flex-1">{t('theme.system')}</span>
              {theme === 'system' && (
                <span className="text-xs font-medium text-[var(--primary)]">
                  {t('common.active')}
                </span>
              )}
            </GlassDropdownItem>
          </GlassDropdownContent>
        </GlassDropdown>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <GlassCard padding="lg" className="space-y-6 rounded-[28px]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2a93ff] to-[#005ecb] text-white shadow-[0_8px_22px_rgba(0,113,227,0.38),inset_0_1px_0_rgba(255,255,255,0.45)]">
              {otpChallenge ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <Layers className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-semibold tracking-tight text-[var(--foreground)]">
                  {otpChallenge ? tx('Verifikasi Email', 'Email Verification') : 'api-saas'}
                </h1>
                {!otpChallenge && (
                  <GlassBadge tone="info" showIcon={false}>
                    Control Plane
                  </GlassBadge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                {otpChallenge
                  ? tx(
                      `Masukkan kode 6 digit yang dikirim ke ${otpChallenge.email_masked}`,
                      `Enter the 6-digit code sent to ${otpChallenge.email_masked}`,
                    )
                  : tx('Orkestrator Multi-Service & Multi-DB', 'Multi-Service & Multi-DB Orchestrator')}
              </p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {!otpChallenge ? (
              <motion.form
                key="credentials"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Admin</Label>
                  <GlassInput
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    leadingIcon={<Mail className="h-4 w-4" />}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <GlassInput
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    leadingIcon={<Lock className="h-4 w-4" />}
                  />
                </div>

                <GlassButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="mt-2 w-full"
                  disabled={loading}
                >
                  {loading ? 'Memverifikasi...' : 'Masuk ke Control Plane'}
                  <ArrowRight className="h-4 w-4" />
                </GlassButton>
              </motion.form>
            ) : (
              <motion.form
                key="otp"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleVerifyOtp}
                className="space-y-4"
              >
                {otpChallenge.delivery_mode === 'console' && otpChallenge.dev_otp_code && (
                  <div className="space-y-1 rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-surface)] px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--warning)]">
                      <Terminal className="h-3.5 w-3.5" /> Mode Development (SMTP belum diatur)
                    </div>
                    <div className="text-[var(--foreground)]">
                      Kode OTP pengujian:{' '}
                      <span className="rounded-md bg-[var(--surface-solid)] px-2 py-0.5 font-mono font-bold tracking-widest">
                        {otpChallenge.dev_otp_code}
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="otp-code">Kode Verifikasi (6 Digit)</Label>
                  <GlassInput
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    leadingIcon={<KeyRound className="h-4 w-4" />}
                    className="text-center font-mono text-lg tracking-[0.45em]"
                  />
                </div>

                <GlassButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={verifying || otpCode.length !== 6}
                >
                  {verifying ? 'Memverifikasi Kode...' : 'Verifikasi & Masuk'}
                  <ArrowRight className="h-4 w-4" />
                </GlassButton>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpChallenge(null)
                      setOtpCode('')
                    }}
                    className="inline-flex items-center gap-1 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali
                  </button>

                  <button
                    type="button"
                    disabled={cooldown > 0 || resending}
                    onClick={handleResendOtp}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--primary)] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                    {cooldown > 0 ? `Kirim ulang (${cooldown}d)` : 'Kirim Ulang Kode'}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--muted-foreground)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" /> Vitra Liquid Glass
            </span>
            <span className="font-mono text-[11px] truncate max-w-[200px]">
              {import.meta.env.VITE_API_BASE_URL || 'localhost:9061'}
            </span>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}
