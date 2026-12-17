import { Check, Languages } from 'lucide-react'
import { toast } from 'sonner'
import { useI18n } from '@/i18n'
import type { Locale } from '@/constants/wallpapers'
import { GlassButton } from '@/components/glass/glass-surfaces'
import {
  GlassDropdown,
  GlassDropdownContent,
  GlassDropdownItem,
  GlassDropdownLabel,
  GlassDropdownTrigger,
} from '@/components/glass/glass-overlays'

const LOCALES: { value: Locale; code: string; native: string }[] = [
  { value: 'id', code: 'ID', native: 'Bahasa Indonesia' },
  { value: 'en', code: 'EN', native: 'English (US)' },
]

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n()

  const handleSelect = (next: Locale) => {
    if (next === locale) return
    setLocale(next)
    toast.success(
      next === 'id' ? 'Bahasa diubah ke Bahasa Indonesia' : 'Language switched to English',
    )
  }

  return (
    <GlassDropdown>
      <GlassDropdownTrigger asChild>
        <GlassButton
          variant="glass"
          size="sm"
          aria-label={t('lang.label')}
          title={t('lang.label')}
          className="h-9 gap-1.5 rounded-full px-3 font-mono text-xs font-semibold"
        >
          <Languages className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
          <span>{locale.toUpperCase()}</span>
        </GlassButton>
      </GlassDropdownTrigger>
      <GlassDropdownContent align="end" className="w-48">
        <GlassDropdownLabel>{t('lang.label')}</GlassDropdownLabel>
        {LOCALES.map((item) => {
          const active = locale === item.value
          return (
            <GlassDropdownItem key={item.value} onClick={() => handleSelect(item.value)}>
              <span className="inline-flex h-5 w-6 items-center justify-center rounded bg-[var(--surface-subtle)] font-mono text-[10px] font-semibold text-[var(--muted-foreground)]">
                {item.code}
              </span>
              <span className="flex-1">{item.native}</span>
              {active && <Check className="h-3.5 w-3.5 text-[var(--primary)]" />}
            </GlassDropdownItem>
          )
        })}
      </GlassDropdownContent>
    </GlassDropdown>
  )
}
