import { useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Laptop,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Search,
  Settings,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import { toast } from 'sonner'
import { resolveBreadcrumb } from '@/constants/navigation'
import { type ThemeMode } from '@/constants/wallpapers'
import { useUIStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'
import { useI18n } from '@/i18n'
import { authApi } from '@/services/api'
import { GlassButton } from '@/components/glass/glass-surfaces'
import { GlassAvatar } from '@/components/glass/glass-data-display'
import { WallpaperSwitcher } from './wallpaper-switcher'
import { LanguageSwitcher } from './language-switcher'
import {
  GlassDropdown,
  GlassDropdownContent,
  GlassDropdownItem,
  GlassDropdownLabel,
  GlassDropdownSeparator,
  GlassDropdownTrigger,
} from '@/components/glass/glass-overlays'

export function GlassHeader() {
  const location = useLocation()
  const navigate = useNavigate()
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen)
  const setCommandMenuOpen = useUIStore((s) => s.setCommandMenuOpen)
  const theme = useUIStore((s) => s.theme)
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const setTheme = useUIStore((s) => s.setTheme)

  const { user, refreshToken, clearSession } = useAuthStore()
  const { t } = useI18n()

  const crumb = resolveBreadcrumb(location.pathname)

  const handleThemeSelect = (next: ThemeMode) => {
    setTheme(next)
    const label =
      next === 'light' ? t('theme.light') : next === 'dark' ? t('theme.dark') : t('theme.system')
    toast.success(t('theme.switched', { theme: label }))
  }

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken)
    } catch {
      // ignore network error during logout
    } finally {
      clearSession()
      toast.info(t('header.sessionEnded'))
      navigate('/login', { replace: true })
    }
  }

  return (
    <header className="sticky top-0 z-30 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-6 lg:px-7 lg:pt-4">
      <div className="glass-header flex h-14 items-center justify-between gap-3 rounded-full px-3.5 sm:px-5">
        {/* Left: Sidebar Trigger + Breadcrumbs + Live Status */}
        <div className="flex items-center gap-2.5 min-w-0">
          <GlassButton
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden"
          >
            <Menu className="h-4.5 w-4.5" />
          </GlassButton>

          <GlassButton
            variant="ghost"
            size="icon-sm"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar width"
            className="hidden lg:inline-flex"
          >
            <PanelLeft className="h-4 w-4" />
          </GlassButton>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
            <span className="hidden text-[var(--muted-foreground)] sm:inline whitespace-nowrap">
              {t(crumb.groupKey)}
            </span>
            <ChevronRight
              className="hidden h-3.5 w-3.5 shrink-0 text-[var(--subtle-foreground)] sm:inline"
              aria-hidden="true"
            />
            <span className="truncate font-medium text-[var(--foreground)]">
              {t(crumb.labelKey)}
            </span>
          </nav>

          <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[var(--success-border)] bg-[var(--success-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--success)]">
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
            {t('common.live')}
          </span>
        </div>

        {/* Right: Global Search, Wallpaper Switcher, Theme Switcher, Profile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandMenuOpen(true)}
            aria-label="Open global search"
            className="glass-input hidden h-9 w-56 items-center justify-between gap-2 rounded-full px-3.5 text-left text-xs text-[var(--muted-foreground)] transition-colors hover:border-[var(--border-strong)] md:flex xl:w-64 cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t('common.searchMenuActions')}</span>
            </span>
            <kbd className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>

          <GlassButton
            variant="glass"
            size="icon"
            onClick={() => setCommandMenuOpen(true)}
            aria-label="Search workspace"
            className="md:hidden"
          >
            <Search className="h-4 w-4" />
          </GlassButton>

          {/* Language Switcher (ID / EN) */}
          <LanguageSwitcher />

          {/* Live Wallpaper & Crystal Glass Switcher */}
          <WallpaperSwitcher />

          {/* Theme Switcher Dropdown */}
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

          {/* Profile Menu */}
          <GlassDropdown>
            <GlassDropdownTrigger asChild>
              <button
                type="button"
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-full p-0.5 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] cursor-pointer"
              >
                <GlassAvatar name={user?.name || 'Admin'} size="sm" />
              </button>
            </GlassDropdownTrigger>
            <GlassDropdownContent align="end" className="w-60">
              <div className="px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                    {user?.name || 'Administrator'}
                  </p>
                  <span className="rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">
                    {user?.role || 'admin'}
                  </span>
                </div>
                <p className="truncate text-xs text-[var(--muted-foreground)]">
                  {user?.email || '—'}
                </p>
              </div>
              <GlassDropdownSeparator />
              <GlassDropdownItem onClick={() => navigate('/settings')}>
                <Settings className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span className="flex-1">{t('header.accountSettings')}</span>
                {user?.login_otp_enabled && (
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" />
                )}
              </GlassDropdownItem>
              <GlassDropdownSeparator />
              <GlassDropdownItem destructive onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                {t('header.signOut')}
              </GlassDropdownItem>
            </GlassDropdownContent>
          </GlassDropdown>
        </div>
      </div>
    </header>
  )
}
