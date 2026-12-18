import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'
import { Toaster } from 'sonner'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { GlassTooltipProvider } from '@/components/glass/glass-overlays'
import { GlassErrorBoundary } from '@/components/shared/error-boundary'
import { AppShell } from '@/components/layout/app-shell'
import { LoginPage } from '@/features/auth/LoginPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { ServicesPage } from '@/features/services/ServicesPage'
import { ServiceMonitorPage } from '@/features/services/ServiceMonitorPage'
import { ClientsPage } from '@/features/clients/ClientsPage'
import { ClientDetailPage } from '@/features/clients/ClientDetailPage'
import { ClustersPage } from '@/features/clusters/ClustersPage'
import { PlansPage } from '@/features/plans/PlansPage'
import { ProvisioningJobsPage } from '@/features/provisioning/ProvisioningJobsPage'
import { MigrationsPage } from '@/features/migrations/MigrationsPage'
import { BackupsPage } from '@/features/backups/BackupsPage'
import { UptimePage } from '@/features/uptime/UptimePage'
import { AiHubPage } from '@/features/ai-hub/AiHubPage'
import { AdminUsersPage } from '@/features/admin-users/AdminUsersPage'
import { SettingsPage } from '@/features/settings/SettingsPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
})

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.accessToken)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export function App() {
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const syncSystemTheme = useUIStore((s) => s.syncSystemTheme)
  const setCommandMenuOpen = useUIStore((s) => s.setCommandMenuOpen)

  // Listen to OS dark mode changes & global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onMediaChange = () => syncSystemTheme()
    media.addEventListener('change', onMediaChange)

    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandMenuOpen(!useUIStore.getState().commandMenuOpen)
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      media.removeEventListener('change', onMediaChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [syncSystemTheme, setCommandMenuOpen])

  return (
    <MotionConfig reducedMotion="user">
      <GlassTooltipProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <GlassErrorBoundary>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/"
                  element={
                    <RequireAuth>
                      <AppShell />
                    </RequireAuth>
                  }
                >
                  <Route index element={<DashboardPage />} />
                  <Route path="services" element={<ServicesPage />} />
                  <Route path="services/:id/monitor" element={<ServiceMonitorPage />} />
                  <Route path="clients" element={<ClientsPage />} />
                  <Route path="clients/:id" element={<ClientDetailPage />} />
                  <Route path="clusters" element={<ClustersPage />} />
                  <Route path="plans" element={<PlansPage />} />
                  <Route path="provisioning-jobs" element={<ProvisioningJobsPage />} />
                  <Route path="migrations" element={<MigrationsPage />} />
                  <Route path="backups" element={<BackupsPage />} />
                  <Route path="uptime" element={<UptimePage />} />
                  <Route path="ai-hub" element={<AiHubPage />} />
                  <Route path="admin-users" element={<AdminUsersPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </GlassErrorBoundary>
          </BrowserRouter>
          <Toaster
            theme={resolvedTheme}
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast:
                  'glass-overlay !rounded-xl !border-[var(--border-subtle)] !text-[var(--foreground)] !shadow-lg',
                description: '!text-[var(--muted-foreground)]',
              },
            }}
          />
        </QueryClientProvider>
      </GlassTooltipProvider>
    </MotionConfig>
  )
}
