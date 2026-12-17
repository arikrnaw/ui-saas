import * as React from 'react'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
import { translate } from '@/i18n'
import type { Locale } from '@/constants/wallpapers'

function getCurrentLocale(): Locale {
  try {
    return localStorage.getItem('vitra-locale') === 'en' ? 'en' : 'id'
  } catch {
    return 'id'
  }
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class GlassErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('GlassErrorBoundary caught an error:', error, info.componentStack)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
    this.props.onReset?.()
  }

  override render() {
    if (!this.state.hasError) return this.props.children

    const locale = getCurrentLocale()

    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center p-6">
        <GlassCard padding="lg" className="w-full max-w-lg space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--destructive-border)] bg-[var(--destructive-surface)] text-[var(--destructive)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-semibold tracking-tight text-[var(--foreground)]">
              {translate(locale, 'error.boundaryTitle')}
            </h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              {translate(locale, 'error.boundaryDesc')}
            </p>
          </div>
          {this.state.error?.message ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-left font-mono text-xs text-[var(--destructive)] break-words">
              {this.state.error.message}
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <GlassButton variant="primary" onClick={this.handleReset}>
              <RotateCcw className="h-4 w-4" /> {translate(locale, 'common.tryAgain')}
            </GlassButton>
            <GlassButton variant="glass" onClick={() => window.location.assign('/')}>
              <Home className="h-4 w-4" /> {translate(locale, 'common.backToDashboard')}
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    )
  }
}
