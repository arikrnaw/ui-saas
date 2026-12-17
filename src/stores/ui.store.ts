import { create } from 'zustand'
import type {
  AccentColor,
  AmbientBackdrop,
  DensityMode,
  GlassIntensity,
  Locale,
  ThemeMode,
} from '@/constants/wallpapers'

const THEME_KEY = 'ui-saas-theme'
const LOCALE_KEY = 'ui-saas-locale'
const SIDEBAR_KEY = 'ui-saas-sidebar-collapsed'
const GLASS_KEY = 'ui-saas-glass-intensity'
const BACKDROP_KEY = 'ui-saas-backdrop'
const ACCENT_KEY = 'ui-saas-accent'
const BACKDROP_DIM_LIGHT_KEY = 'ui-saas-backdrop-dim-light'
const BACKDROP_DIM_DARK_KEY = 'ui-saas-backdrop-dim-dark'
const CUSTOM_BACKDROP_KEY = 'ui-saas-custom-backdrop'
const DENSITY_KEY = 'ui-saas-density'

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore quota / privacy mode errors
  }
}

function getInitialTheme(): ThemeMode {
  const val = readStorage(THEME_KEY)
  if (val === 'light' || val === 'dark' || val === 'system') return val
  return 'dark'
}

function getInitialLocale(): Locale {
  const val = readStorage(LOCALE_KEY)
  if (val === 'id' || val === 'en') return val
  return 'id'
}

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'dark'
  if (mode === 'dark') return 'dark'
  if (mode === 'light') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function getInitialBackdrop(): AmbientBackdrop {
  const val = readStorage(BACKDROP_KEY)
  if (
    val === 'tahoe' ||
    val === 'alpine' ||
    val === 'silk' ||
    val === 'prism' ||
    val === 'minimal' ||
    val === 'custom'
  ) {
    return val
  }
  return 'alpine'
}

function getInitialAccent(): AccentColor {
  const val = readStorage(ACCENT_KEY)
  if (
    val === 'blue' ||
    val === 'emerald' ||
    val === 'indigo' ||
    val === 'violet' ||
    val === 'amber' ||
    val === 'rose'
  ) {
    return val
  }
  return 'blue'
}

function getInitialDim(key: string, fallback: number): number {
  const raw = readStorage(key)
  if (raw !== null) {
    const parsed = Number(raw)
    if (Number.isFinite(parsed)) return Math.min(85, Math.max(0, Math.round(parsed)))
  }
  return fallback
}

function getInitialGlass(): GlassIntensity {
  const val = readStorage(GLASS_KEY)
  if (val === 'subtle' || val === 'balanced' || val === 'frosted') return val
  return 'subtle'
}

function getInitialDensity(): DensityMode {
  const val = readStorage(DENSITY_KEY)
  if (val === 'comfortable' || val === 'compact') return val
  return 'comfortable'
}

function applyDomTheme(mode: ThemeMode): 'light' | 'dark' {
  const resolved = resolveTheme(mode)
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
  }
  return resolved
}

function applyDomLocale(locale: Locale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale
  }
}

function applyDomAppearance(
  glass: GlassIntensity,
  backdrop: AmbientBackdrop,
  accent: AccentColor,
  density: DensityMode,
) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-glass', glass)
    document.documentElement.setAttribute('data-backdrop', backdrop)
    document.documentElement.setAttribute('data-accent', accent)
    document.documentElement.setAttribute('data-density', density)
  }
}

export interface UIState {
  theme: ThemeMode
  resolvedTheme: 'light' | 'dark'
  locale: Locale
  glassIntensity: GlassIntensity
  ambientBackdrop: AmbientBackdrop
  accentColor: AccentColor
  backdropDimLight: number
  backdropDimDark: number
  customBackdropUrl?: string
  density: DensityMode
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  commandMenuOpen: boolean

  setTheme: (theme: ThemeMode) => void
  syncSystemTheme: () => void
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  updateAppearance: (patch: {
    glassIntensity?: GlassIntensity
    ambientBackdrop?: AmbientBackdrop
    accentColor?: AccentColor
    backdropDimLight?: number
    backdropDimDark?: number
    customBackdropUrl?: string
    density?: DensityMode
  }) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void
  setCommandMenuOpen: (open: boolean) => void
}

const initialTheme = getInitialTheme()
const initialLocale = getInitialLocale()
const initialGlass = getInitialGlass()
const initialBackdrop = getInitialBackdrop()
const initialAccent = getInitialAccent()
const initialDensity = getInitialDensity()

const initialResolved = applyDomTheme(initialTheme)
applyDomLocale(initialLocale)
applyDomAppearance(initialGlass, initialBackdrop, initialAccent, initialDensity)

export const useUIStore = create<UIState>((set, get) => ({
  theme: initialTheme,
  resolvedTheme: initialResolved,
  locale: initialLocale,
  glassIntensity: initialGlass,
  ambientBackdrop: initialBackdrop,
  accentColor: initialAccent,
  backdropDimLight: getInitialDim(BACKDROP_DIM_LIGHT_KEY, 85),
  backdropDimDark: getInitialDim(BACKDROP_DIM_DARK_KEY, 85),
  customBackdropUrl: readStorage(CUSTOM_BACKDROP_KEY) ?? undefined,
  density: initialDensity,
  sidebarCollapsed: readStorage(SIDEBAR_KEY) === 'true',
  mobileNavOpen: false,
  commandMenuOpen: false,

  setTheme: (theme) => {
    writeStorage(THEME_KEY, theme)
    const resolvedTheme = applyDomTheme(theme)
    set({ theme, resolvedTheme })
  },

  syncSystemTheme: () => {
    const resolvedTheme = applyDomTheme(get().theme)
    set({ resolvedTheme })
  },

  setLocale: (locale) => {
    writeStorage(LOCALE_KEY, locale)
    applyDomLocale(locale)
    set({ locale })
  },

  toggleLocale: () => {
    const next: Locale = get().locale === 'id' ? 'en' : 'id'
    writeStorage(LOCALE_KEY, next)
    applyDomLocale(next)
    set({ locale: next })
  },

  updateAppearance: (patch) => {
    const current = get()
    const nextGlass = patch.glassIntensity ?? current.glassIntensity
    const nextBackdrop = patch.ambientBackdrop ?? current.ambientBackdrop
    const nextAccent = patch.accentColor ?? current.accentColor
    const nextDimLight =
      patch.backdropDimLight !== undefined
        ? Math.min(85, Math.max(0, Math.round(patch.backdropDimLight)))
        : current.backdropDimLight
    const nextDimDark =
      patch.backdropDimDark !== undefined
        ? Math.min(85, Math.max(0, Math.round(patch.backdropDimDark)))
        : current.backdropDimDark
    const nextCustomUrl =
      patch.customBackdropUrl !== undefined ? patch.customBackdropUrl : current.customBackdropUrl
    const nextDensity = patch.density ?? current.density

    applyDomAppearance(nextGlass, nextBackdrop, nextAccent, nextDensity)
    writeStorage(GLASS_KEY, nextGlass)
    writeStorage(BACKDROP_KEY, nextBackdrop)
    writeStorage(ACCENT_KEY, nextAccent)
    writeStorage(BACKDROP_DIM_LIGHT_KEY, String(nextDimLight))
    writeStorage(BACKDROP_DIM_DARK_KEY, String(nextDimDark))
    writeStorage(DENSITY_KEY, nextDensity)
    if (nextCustomUrl) {
      writeStorage(CUSTOM_BACKDROP_KEY, nextCustomUrl)
    }

    set({
      glassIntensity: nextGlass,
      ambientBackdrop: nextBackdrop,
      accentColor: nextAccent,
      backdropDimLight: nextDimLight,
      backdropDimDark: nextDimDark,
      customBackdropUrl: nextCustomUrl,
      density: nextDensity,
    })
  },

  setSidebarCollapsed: (collapsed) => {
    writeStorage(SIDEBAR_KEY, String(collapsed))
    set({ sidebarCollapsed: collapsed })
  },

  toggleSidebar: () => {
    const next = !get().sidebarCollapsed
    writeStorage(SIDEBAR_KEY, String(next))
    set({ sidebarCollapsed: next })
  },

  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  setCommandMenuOpen: (open) => set({ commandMenuOpen: open }),
}))
