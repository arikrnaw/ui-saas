import { useUIStore } from '@/stores/ui.store'
import { WALLPAPER_ASSETS } from '@/constants/wallpapers'

export function TahoeBackdrop() {
  const ambientBackdrop = useUIStore((s) => s.ambientBackdrop)
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const backdropDimLight = useUIStore((s) => s.backdropDimLight)
  const backdropDimDark = useUIStore((s) => s.backdropDimDark)
  const customBackdropUrl = useUIStore((s) => s.customBackdropUrl)

  const activeDim = resolvedTheme === 'dark' ? backdropDimDark : backdropDimLight
  const dimOpacity = Math.min(85, Math.max(0, activeDim)) / 100

  const isDualToneMac = ambientBackdrop === 'tahoe'

  const singlePhotoSrc =
    ambientBackdrop === 'alpine'
      ? WALLPAPER_ASSETS.alpine
      : ambientBackdrop === 'silk'
        ? WALLPAPER_ASSETS.silk
        : ambientBackdrop === 'prism'
          ? WALLPAPER_ASSETS.prism
          : ambientBackdrop === 'custom'
            ? customBackdropUrl || WALLPAPER_ASSETS.tahoe
            : null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {isDualToneMac && (
        <>
          <img
            src={WALLPAPER_ASSETS.tahoe}
            alt=""
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover object-center transition-opacity duration-300 dark:hidden"
          />
          <img
            src={WALLPAPER_ASSETS.tahoeDark}
            alt=""
            decoding="async"
            fetchPriority="high"
            className="hidden h-full w-full object-cover object-center transition-opacity duration-300 dark:block"
          />
        </>
      )}

      {singlePhotoSrc && (
        <img
          src={singlePhotoSrc}
          alt=""
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-cover object-center transition-opacity duration-300"
        />
      )}

      {/* Soft daylight frost wash in Light Mode so dark wallpaper regions stay luminous */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/45 via-sky-50/28 to-white/32 dark:hidden" />

      <div
        className="absolute inset-0 bg-slate-950 transition-opacity duration-150"
        style={{ opacity: dimOpacity }}
      />
    </div>
  )
}
