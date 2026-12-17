import * as React from 'react'
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { GlassButton, GlassInput } from './glass-surfaces'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogHeader,
  GlassDialogTitle,
} from './glass-overlays'
import { Label } from '@/components/ui/primitives'
import { useI18n } from '@/i18n'

export type GlassConfirmVariant = 'destructive' | 'warning' | 'primary'

export interface GlassConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: React.ReactNode
  variant?: GlassConfirmVariant
  confirmLabel?: string
  cancelLabel?: string
  requireConfirmText?: string
  confirmPlaceholder?: string
  loading?: boolean
  onConfirm: () => void | Promise<void>
}

const VARIANT_CONFIG: Record<
  GlassConfirmVariant,
  {
    icon: React.ComponentType<{ className?: string }>
    iconBg: string
    buttonVariant: 'destructive' | 'primary'
  }
> = {
  destructive: {
    icon: ShieldAlert,
    iconBg: 'bg-[var(--destructive-surface)] text-[var(--destructive)] border-[var(--destructive-border)]',
    buttonVariant: 'destructive',
  },
  warning: {
    icon: AlertTriangle,
    iconBg: 'bg-[var(--warning-surface)] text-[var(--warning)] border-[var(--warning-border)]',
    buttonVariant: 'primary',
  },
  primary: {
    icon: Info,
    iconBg: 'bg-[var(--info-surface)] text-[var(--info)] border-[var(--info-border)]',
    buttonVariant: 'primary',
  },
}

export function GlassConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  variant = 'destructive',
  confirmLabel,
  cancelLabel,
  requireConfirmText,
  confirmPlaceholder,
  loading = false,
  onConfirm,
}: GlassConfirmDialogProps) {
  const { t } = useI18n()
  const [typed, setTyped] = React.useState('')

  React.useEffect(() => {
    if (!open) setTyped('')
  }, [open])

  const cfg = VARIANT_CONFIG[variant]
  const Icon = cfg.icon
  const canConfirm = !requireConfirmText || typed.trim() === requireConfirmText

  const handleConfirm = async () => {
    if (!canConfirm || loading) return
    await onConfirm()
  }

  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent className="max-w-md">
        <div className="flex items-start gap-3.5">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border',
              cfg.iconBg,
            )}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>
          <GlassDialogHeader className="min-w-0 flex-1 pr-6">
            <GlassDialogTitle>{title}</GlassDialogTitle>
            {description ? <GlassDialogDescription>{description}</GlassDialogDescription> : null}
          </GlassDialogHeader>
        </div>

        {requireConfirmText ? (
          <div className="space-y-1.5 pt-1">
            <Label htmlFor="confirm-guard-input" className="text-xs text-[var(--muted-foreground)]">
              {t('confirm.typeToConfirmPrefix')}{' '}
              <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono font-semibold text-[var(--foreground)]">
                {requireConfirmText}
              </span>{' '}
              {t('confirm.typeToConfirmSuffix')}
            </Label>
            <GlassInput
              id="confirm-guard-input"
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={confirmPlaceholder ?? requireConfirmText}
            />
          </div>
        ) : null}

        <GlassDialogFooter>
          <GlassButton
            type="button"
            variant="glass"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel ?? t('common.cancel')}
          </GlassButton>
          <GlassButton
            type="button"
            variant={cfg.buttonVariant}
            disabled={!canConfirm || loading}
            onClick={handleConfirm}
          >
            {loading ? t('common.processing') : (confirmLabel ?? t('common.confirm'))}
          </GlassButton>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  )
}
