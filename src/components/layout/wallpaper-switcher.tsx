import * as React from 'react'
import { Check, Image as ImageIcon, Moon, Sparkles, Sun, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { useUIStore } from '@/stores/ui.store'
import { useI18n } from '@/i18n'
import { ACCENT_PRESETS, WALLPAPER_PRESETS, type GlassIntensity } from '@/constants/wallpapers'
import { GlassButton } from '@/components/glass/glass-surfaces'
import {
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTrigger,
} from '@/components/glass/glass-overlays'
import { cn } from '@/lib/utils'

const GLASS_MODES: { value: GlassIntensity; label: string }[] = [
  { value: 'subtle', label: 'Clear Crystal' },
  { value: 'balanced', label: 'Liquid Glass' },
  { value: 'frosted', label: 'Deep Frosted' },
]

const DIM_PRESETS = [0, 30, 60, 85] as const

export function WallpaperSwitcher() {
  const ambientBackdrop = useUIStore((s) => s.ambientBackdrop)
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const accentColor = useUIStore((s) => s.accentColor)
  const backdropDimLight = useUIStore((s) => s.backdropDimLight)
  const backdropDimDark = useUIStore((s) => s.backdropDimDark)
  const customBackdropUrl = useUIStore((s) => s.customBackdropUrl)
  const glassIntensity = useUIStore((s) => s.glassIntensity)
  const updateAppearance = useUIStore((s) => s.updateAppearance)
  const { t } = useI18n()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const isDark = resolvedTheme === 'dark'
  const activeDim = isDark ? backdropDimDark : backdropDimLight
  const setActiveDim = (value: number) => {
    updateAppearance(isDark ? { backdropDimDark: value } : { backdropDimLight: value })
  }

  const handleUploadChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error(t('wallpaper.invalidFile'))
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
        toast.success(t('wallpaper.customApplied'))
      }
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  return (
    <GlassPopover>
      <GlassPopoverTrigger asChild>
        <GlassButton
          variant="glass"
          size="icon"
          aria-label="Ubah wallpaper, aksen warna, dan kejernihan kaca"
          title="Wallpaper, Accent & Glass"
        >
          <ImageIcon className="h-4 w-4" />
        </GlassButton>
      </GlassPopoverTrigger>

      <GlassPopoverContent align="end" className="w-[340px] space-y-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-display text-sm font-semibold text-[var(--foreground)]">
              {t('wallpaper.title')}
            </p>
            <p className="text-[11px] text-[var(--muted-foreground)]">
              {t('wallpaper.subtitle')}
            </p>
          </div>
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
        </div>

        {/* Wallpaper Thumbnails Grid */}
        <div className="grid grid-cols-3 gap-2">
          {WALLPAPER_PRESETS.map((preset) => {
            const active = ambientBackdrop === preset.value
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  updateAppearance({ ambientBackdrop: preset.value })
                  toast.success(t('wallpaper.setTo', { name: preset.label }))
                }}
                aria-pressed={active}
                className={cn(
                  'group relative flex flex-col gap-1.5 rounded-xl p-1 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                  active
                    ? 'bg-[var(--surface-hover)] ring-2 ring-[var(--primary)]'
                    : 'hover:bg-[var(--surface-subtle)]',
                )}
              >
                <div className="relative h-14 w-full overflow-hidden rounded-lg border border-white/40 shadow-sm">
                  {preset.image ? (
                    <img
                      src={preset.image}
                      alt={preset.label}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className={cn('h-full w-full', preset.swatch)} />
                  )}
                  {active && (
                    <span className="absolute right-1 top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <span className="truncate px-0.5 text-[11px] font-medium text-[var(--foreground)]">
                  {preset.label}
                </span>
              </button>
            )
          })}

          {/* Upload Custom Wallpaper Tile */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-pressed={ambientBackdrop === 'custom'}
            className={cn(
              'group relative flex flex-col gap-1.5 rounded-xl p-1 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
              ambientBackdrop === 'custom'
                ? 'bg-[var(--surface-hover)] ring-2 ring-[var(--primary)]'
                : 'hover:bg-[var(--surface-subtle)]',
            )}
          >
            <div className="relative flex h-14 w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]">
              {customBackdropUrl ? (
                <img
                  src={customBackdropUrl}
                  alt="Custom wallpaper"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Upload className="h-4 w-4 text-[var(--muted-foreground)] transition-transform group-hover:-translate-y-0.5" />
              )}
              {ambientBackdrop === 'custom' && (
                <span className="absolute right-1 top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow">
                  <Check className="h-2.5 w-2.5" />
                </span>
              )}
            </div>
            <span className="truncate px-0.5 text-[11px] font-medium text-[var(--foreground)]">
              {t('wallpaper.uploadPhoto')}
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadChange}
            className="sr-only"
            aria-label="Upload custom wallpaper image"
          />
        </div>

        {/* Brand Accent Color Swatches */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
              {t('wallpaper.accentColor')}
            </p>
            <span className="text-[11px] font-medium text-[var(--foreground)]">
              {ACCENT_PRESETS.find((a) => a.value === accentColor)?.label}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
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
                  aria-label={`Aksen ${accent.label}`}
                  aria-pressed={active}
                  title={accent.label}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:scale-110 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                    active && 'ring-2 ring-[var(--foreground)] ring-offset-2 ring-offset-transparent',
                  )}
                  style={{ backgroundColor: accent.swatch }}
                >
                  {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                </button>
              )
            })}
          </div>
        </div>

        {/* Live Background Darkness Control (Per Active Mode) */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="popover-backdrop-dim"
              className="text-[11px] font-medium text-[var(--muted-foreground)]"
            >
              {isDark ? t('wallpaper.darkDarkness') : t('wallpaper.lightDarkness')}
            </label>
            <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--foreground)] tabular-nums">
              {activeDim}%
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Sun className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
            <input
              id="popover-backdrop-dim"
              type="range"
              min={0}
              max={85}
              step={1}
              value={activeDim}
              onChange={(e) => setActiveDim(Number(e.target.value))}
              aria-label="Atur tingkat gelap wallpaper"
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--border-strong)] accent-[var(--primary)]"
            />
            <Moon className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-4 gap-1">
            {DIM_PRESETS.map((level) => {
              const active = activeDim === level
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setActiveDim(level)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-full py-1 text-[10px] font-medium transition-all cursor-pointer tabular-nums',
                    active
                      ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                      : 'bg-[var(--surface-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                  )}
                >
                  {level === 0 ? t('wallpaper.bright') : `${level}%`}
                </button>
              )
            })}
          </div>
        </div>

        {/* Live Glass Clarity Control */}
        <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
          <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
            {t('wallpaper.glassClarity')}
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1">
            {GLASS_MODES.map((mode) => {
              const active = glassIntensity === mode.value
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => {
                    updateAppearance({ glassIntensity: mode.value })
                    toast.success(t('wallpaper.glassSetTo', { name: mode.label }))
                  }}
                  aria-pressed={active}
                  className={cn(
                    'rounded-full px-2 py-1 text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                      : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                  )}
                >
                  {mode.label}
                </button>
              )
            })}
          </div>
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  )
}
