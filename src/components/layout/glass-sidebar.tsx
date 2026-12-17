import { NavLink, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Layers, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import { NAVIGATION_GROUPS } from '@/constants/navigation'
import { useUIStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { GlassAvatar } from '@/components/glass/glass-data-display'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogTitle,
  GlassTooltip,
  GlassTooltipContent,
  GlassTooltipTrigger,
} from '@/components/glass/glass-overlays'

function BrandMark() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2a93ff] to-[#005ecb] text-white shadow-[0_4px_14px_rgba(0,113,227,0.38),inset_0_1px_0_rgba(255,255,255,0.4)]">
      <Layers className="h-4 w-4" aria-hidden="true" />
    </div>
  )
}

interface SidebarContentProps {
  collapsed: boolean
  onNavigate?: () => void
  showCollapseToggle?: boolean
  isMobile?: boolean
}

function SidebarContent({
  collapsed,
  onNavigate,
  showCollapseToggle = true,
  isMobile = false,
}: SidebarContentProps) {
  const location = useLocation()
  const prefersReduced = useReducedMotion()
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const setCommandMenuOpen = useUIStore((s) => s.setCommandMenuOpen)
  const user = useAuthStore((s) => s.user)
  const { t } = useI18n()

  const visibleGroups = NAVIGATION_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.superadminOnly || user?.role === 'superadmin',
    ),
  })).filter((group) => group.items.length > 0)

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand Row */}
      <div
        className={cn(
          'flex h-16 items-center px-4',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none"
        >
          <BrandMark />
          {!collapsed && (
            <div className="min-w-0">
              <span className="block font-display text-sm font-semibold tracking-tight text-[var(--foreground)] whitespace-nowrap">
                api-saas
              </span>
              <span className="block text-[11px] text-[var(--muted-foreground)] whitespace-nowrap">
                Control Plane
              </span>
            </div>
          )}
        </NavLink>

        {showCollapseToggle && !collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Inline Frosted Search Pill (macOS Tahoe Sidebar Motif) */}
      <div className={cn('px-3 pb-2', collapsed && 'flex justify-center')}>
        {collapsed ? (
          <GlassTooltip delayDuration={120}>
            <GlassTooltipTrigger asChild>
              <button
                type="button"
                onClick={() => {
                  onNavigate?.()
                  setCommandMenuOpen(true)
                }}
                aria-label="Cari cepat"
                className="glass-input flex h-9.5 w-9.5 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
              >
                <Search className="h-4 w-4" />
              </button>
            </GlassTooltipTrigger>
            <GlassTooltipContent side="right">{t('common.searchQuick')} (⌘K)</GlassTooltipContent>
          </GlassTooltip>
        ) : (
          <button
            type="button"
            onClick={() => {
              onNavigate?.()
              setCommandMenuOpen(true)
            }}
            aria-label={t('common.searchQuick')}
            className="glass-input flex h-9.5 w-full items-center justify-between gap-2 rounded-full px-3.5 text-left text-xs text-[var(--muted-foreground)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t('common.search')}</span>
            </span>
            <kbd className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Primary Sidebar Navigation"
        className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-3"
      >
        {visibleGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed ? (
              <p className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-[var(--subtle-foreground)]">
                {t(group.titleKey)}
              </p>
            ) : (
              <div className="mx-auto my-2 h-px w-6 bg-[var(--border-subtle)]" />
            )}

            {group.items.map((item) => {
              const Icon = item.icon
              const itemLabel = t(item.labelKey)
              const isActive =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.path)

              const link = (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'group relative flex items-center gap-3 rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-150',
                    collapsed && 'justify-center px-0',
                    isActive
                      ? 'text-[var(--primary)] dark:text-white'
                      : 'text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId={isMobile ? 'mobile-active-nav' : 'desktop-active-nav'}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 380, damping: 32 }
                      }
                      className="glass-nav-active pointer-events-none absolute inset-0 rounded-full"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      'relative z-10 h-4.5 w-4.5 shrink-0 transition-colors',
                      isActive
                        ? 'text-[var(--primary)] dark:text-white'
                        : 'text-[var(--muted-foreground)] group-hover:text-[var(--foreground)]',
                    )}
                  />
                  {!collapsed && (
                    <span className="relative z-10 flex-1 truncate">{itemLabel}</span>
                  )}
                </NavLink>
              )

              if (collapsed) {
                return (
                  <GlassTooltip key={item.path} delayDuration={120}>
                    <GlassTooltipTrigger asChild>{link}</GlassTooltipTrigger>
                    <GlassTooltipContent side="right">{itemLabel}</GlassTooltipContent>
                  </GlassTooltip>
                )
              }

              return link
            })}
          </div>
        ))}
      </nav>

      {/* Expand Toggle when collapsed */}
      {showCollapseToggle && collapsed && (
        <div className="flex justify-center pb-2">
          <GlassTooltip delayDuration={120}>
            <GlassTooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Expand sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </GlassTooltipTrigger>
            <GlassTooltipContent side="right">{t('sidebar.expand')}</GlassTooltipContent>
          </GlassTooltip>
        </div>
      )}

      {/* Profile Footer */}
      <div className="border-t border-[var(--border-subtle)] p-2.5">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={cn(
            'flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-[var(--surface-hover)]',
            collapsed && 'justify-center',
          )}
        >
          <GlassAvatar name={user?.name || 'Admin'} size="sm" />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[var(--foreground)]">
                {user?.name || 'Administrator'}
              </p>
              <p className="truncate text-xs capitalize text-[var(--muted-foreground)]">
                {user?.role || 'operator'}
              </p>
            </div>
          )}
        </NavLink>
      </div>
    </div>
  )
}

export function GlassSidebar() {
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed)
  const mobileNavOpen = useUIStore((s) => s.mobileNavOpen)
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen)

  return (
    <>
      {/* Desktop Floating Detached Liquid Glass Sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 p-3 pr-0 lg:block lg:p-4 lg:pr-0">
        <aside
          className={cn(
            'glass-sidebar h-full rounded-[28px] transition-[width] duration-250 ease-out overflow-hidden',
            sidebarCollapsed ? 'w-[76px]' : 'w-[256px]',
          )}
        >
          <SidebarContent collapsed={sidebarCollapsed} />
        </aside>
      </div>

      {/* Mobile Drawer Navigation */}
      <GlassDialog open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <GlassDialogContent
          hideClose
          className="fixed left-3 top-[calc(env(safe-area-inset-top)+0.75rem)] h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] w-[280px] max-w-[calc(100vw-1.5rem)] translate-x-0 translate-y-0 rounded-[26px] p-0 max-h-none overflow-hidden"
        >
          <GlassDialogTitle className="sr-only">Mobile Navigation</GlassDialogTitle>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="absolute right-3.5 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <SidebarContent
            collapsed={false}
            showCollapseToggle={false}
            isMobile
            onNavigate={() => setMobileNavOpen(false)}
          />
        </GlassDialogContent>
      </GlassDialog>
    </>
  )
}
