export type ThemeMode = 'light' | 'dark' | 'system'
export type Locale = 'id' | 'en'
export type GlassIntensity = 'subtle' | 'balanced' | 'frosted'
export type AmbientBackdrop = 'tahoe' | 'alpine' | 'silk' | 'prism' | 'minimal' | 'custom'
export type AccentColor = 'blue' | 'emerald' | 'indigo' | 'violet' | 'amber' | 'rose'
export type DensityMode = 'comfortable' | 'compact'

export interface AccentPreset {
  value: AccentColor
  label: string
  swatch: string
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { value: 'blue', label: 'Apple Blue', swatch: '#0071e3' },
  { value: 'emerald', label: 'Emerald', swatch: '#059669' },
  { value: 'indigo', label: 'Indigo', swatch: '#4f46e5' },
  { value: 'violet', label: 'Violet', swatch: '#7c3aed' },
  { value: 'amber', label: 'Amber', swatch: '#d97706' },
  { value: 'rose', label: 'Rose', swatch: '#e11d48' },
]

export const WALLPAPER_ASSETS = {
  tahoe: '/wallpapers/macos-tahoe.jpg',
  tahoeDark: '/wallpapers/macos-tahoe-dark.jpg',
  alpine: '/wallpapers/macos-radial-blue.jpg',
  silk: '/wallpapers/macos-silver.jpg',
  prism: '/wallpapers/macos-slate-blue.jpg',
} as const

export interface WallpaperPreset {
  value: Exclude<AmbientBackdrop, 'custom'>
  label: string
  desc: string
  image?: string
  swatch?: string
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    value: 'tahoe',
    label: 'macOS Tahoe',
    desc: 'Natural alpine Lake Tahoe HD (Day & Night)',
    image: WALLPAPER_ASSETS.tahoe,
  },
  {
    value: 'alpine',
    label: 'Mac Radial Blue',
    desc: 'Monochrome deep slate & sky-blue blades HD',
    image: WALLPAPER_ASSETS.alpine,
  },
  {
    value: 'silk',
    label: 'macOS Silver',
    desc: 'Minimalist Apple monochrome pearl silver HD',
    image: WALLPAPER_ASSETS.silk,
  },
  {
    value: 'prism',
    label: 'macOS Slate Blue',
    desc: 'Calm Apple monochrome cool blue studio HD',
    image: WALLPAPER_ASSETS.prism,
  },
  {
    value: 'minimal',
    label: 'Minimal Frost',
    desc: 'Clean neutral enterprise canvas',
    swatch: 'bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400',
  },
]
