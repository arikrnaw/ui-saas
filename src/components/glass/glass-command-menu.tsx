import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CornerDownLeft, Languages, Moon, Search, Sun } from 'lucide-react'
import { ALL_NAV_ITEMS } from '@/constants/navigation'
import { useUIStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'
import { useI18n } from '@/i18n'
import { GlassDialog, GlassDialogContent, GlassDialogTitle } from './glass-overlays'
import { cn } from '@/lib/utils'

interface CommandEntry {
  id: string
  group: string
  label: string
  description?: string
  icon: React.ComponentType<{ className?: string }>
  onSelect: () => void
}

export function GlassCommandMenu() {
  const navigate = useNavigate()
  const { commandMenuOpen, setCommandMenuOpen, resolvedTheme, setTheme } = useUIStore()
  const user = useAuthStore((s) => s.user)
  const { locale, toggleLocale, t } = useI18n()

  const [query, setQuery] = React.useState('')
  const [activeIndex, setActiveIndex] = React.useState(0)
  const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([])

  React.useEffect(() => {
    if (!commandMenuOpen) {
      setQuery('')
      setActiveIndex(0)
    }
  }, [commandMenuOpen])

  const go = React.useCallback(
    (path: string) => {
      navigate(path)
      setCommandMenuOpen(false)
    },
    [navigate, setCommandMenuOpen],
  )

  const normalized = query.trim().toLowerCase()

  const entries = React.useMemo<CommandEntry[]>(() => {
    const list: CommandEntry[] = []

    const visibleItems = ALL_NAV_ITEMS.filter(
      (item) => !item.superadminOnly || user?.role === 'superadmin',
    )

    const matchedPages = visibleItems.filter((item) => {
      const label = t(item.labelKey)
      const desc = t(item.descriptionKey)
      return (
        !normalized ||
        label.toLowerCase().includes(normalized) ||
        desc.toLowerCase().includes(normalized) ||
        item.label.toLowerCase().includes(normalized)
      )
    })

    for (const item of matchedPages) {
      list.push({
        id: `nav:${item.path}`,
        group: t('cmd.navigation'),
        label: t(item.labelKey),
        description: t(item.descriptionKey),
        icon: item.icon,
        onSelect: () => go(item.path),
      })
    }

    list.push({
      id: 'action:toggle-theme',
      group: t('cmd.quickActions'),
      label: t('theme.switchAction', {
        theme: resolvedTheme === 'dark' ? t('theme.light') : t('theme.dark'),
      }),
      icon: resolvedTheme === 'dark' ? Sun : Moon,
      onSelect: () => {
        setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
        setCommandMenuOpen(false)
      },
    })

    list.push({
      id: 'action:toggle-locale',
      group: t('cmd.quickActions'),
      label: t('lang.switchTo', {
        lang: locale === 'id' ? t('lang.en') : t('lang.id'),
      }),
      icon: Languages,
      onSelect: () => {
        toggleLocale()
        setCommandMenuOpen(false)
      },
    })

    return list
  }, [go, locale, normalized, resolvedTheme, setCommandMenuOpen, setTheme, t, toggleLocale, user?.role])

  React.useEffect(() => {
    setActiveIndex(0)
  }, [normalized])

  React.useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (entries.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % entries.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (prev - 1 + entries.length) % entries.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      entries[activeIndex]?.onSelect()
    }
  }

  const grouped = React.useMemo(() => {
    const map = new Map<string, Array<{ entry: CommandEntry; flatIndex: number }>>()
    entries.forEach((entry, flatIndex) => {
      const bucket = map.get(entry.group) ?? []
      bucket.push({ entry, flatIndex })
      map.set(entry.group, bucket)
    })
    return Array.from(map.entries())
  }, [entries])

  return (
    <GlassDialog open={commandMenuOpen} onOpenChange={setCommandMenuOpen}>
      <GlassDialogContent hideClose className="max-w-xl p-0 overflow-hidden gap-0">
        <GlassDialogTitle className="sr-only">Global Command Search</GlassDialogTitle>
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-4.5 w-4.5 shrink-0 text-[var(--muted-foreground)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('cmd.placeholder')}
            aria-label={t('common.searchQuick')}
            className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] focus:outline-none"
          />
          <kbd className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--muted-foreground)] sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2.5 space-y-4" role="listbox">
          {grouped.map(([groupTitle, groupItems]) => (
            <div key={groupTitle}>
              <p className="px-2.5 pb-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                {groupTitle}
              </p>
              <div className="space-y-0.5">
                {groupItems.map(({ entry, flatIndex }) => {
                  const Icon = entry.icon
                  const isActive = flatIndex === activeIndex
                  return (
                    <button
                      key={entry.id}
                      ref={(el) => {
                        itemRefs.current[flatIndex] = el
                      }}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={entry.onSelect}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition-colors cursor-pointer',
                        isActive
                          ? 'bg-[var(--surface-hover)] text-[var(--foreground)]'
                          : 'text-[var(--foreground)] hover:bg-[var(--surface-hover)]',
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            isActive ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]',
                          )}
                        />
                        <span className="min-w-0">
                          <span className="block font-medium truncate">{entry.label}</span>
                          {entry.description ? (
                            <span className="block text-xs text-[var(--muted-foreground)] truncate">
                              {entry.description}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      {isActive ? (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--subtle-foreground)]" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2 text-[11px] text-[var(--muted-foreground)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-solid)] px-1 font-mono text-[10px]">
                ↑↓
              </kbd>
              {t('common.navigate')}
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-solid)] px-1 font-mono text-[10px]">
                ↵
              </kbd>
              {t('common.open')}
            </span>
          </div>
          <span className="tabular-nums">{t('common.results', { count: entries.length })}</span>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  )
}
