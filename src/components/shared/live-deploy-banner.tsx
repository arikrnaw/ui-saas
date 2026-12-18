import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import { ExternalLink, Hammer, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { deploymentsApi, type DeploymentEvent } from '@/services/api'
import { API_BASE_URL } from '@/lib/axios'
import { useAuthStore } from '@/stores/auth.store'
import { GlassBadge } from '@/components/glass/glass-data-display'

function resolveSaasSocketOrigin(): string {
  try {
    if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
      return new URL(API_BASE_URL).origin
    }
  } catch {
    // fallback
  }
  return window.location.origin
}

function upsertDeployment(
  prev: { active_builds: DeploymentEvent[]; items: DeploymentEvent[] } | undefined,
  incoming: DeploymentEvent,
) {
  const prevItems = prev?.items || []
  const filtered = prevItems.filter((item) => item.id !== incoming.id)
  const nextItems = [incoming, ...filtered].slice(0, 30)
  const nextActive = nextItems.filter((item) => item.status === 'building')
  return { active_builds: nextActive, items: nextItems }
}

export function LiveDeployBanner() {
  const qc = useQueryClient()
  const accessToken = useAuthStore((s) => s.accessToken)

  const { data } = useQuery({
    queryKey: ['deployments', 'global'],
    queryFn: () => deploymentsApi.list({ limit: 20 }),
    enabled: Boolean(accessToken),
    refetchInterval: (q) => ((q.state.data?.active_builds?.length ?? 0) > 0 ? 15_000 : 60_000),
    staleTime: 10_000,
  })

  useEffect(() => {
    if (!accessToken) return undefined

    const socket = io(`${resolveSaasSocketOrigin()}/monitor`, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      auth: { token: accessToken },
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
    })

    socket.on('deployment:update', (event: DeploymentEvent) => {
      qc.setQueryData(['deployments', 'global'], (prev: { active_builds: DeploymentEvent[]; items: DeploymentEvent[] } | undefined) =>
        upsertDeployment(prev, event),
      )
      qc.invalidateQueries({ queryKey: ['deployments', 'service'] })

      const firstLine = event.commit_message ? event.commit_message.split('\n')[0].trim() : ''
      if (event.status === 'building') {
        toast.info(`Sedang build ${event.repo}${firstLine ? ` — ${firstLine}` : ''}`)
      } else if (event.status === 'success') {
        const dur = event.duration_ms ? ` (${(event.duration_ms / 1000).toFixed(1)} dtk)` : ''
        toast.success(`Deploy ${event.repo} selesai & live!${dur}`)
      } else if (event.status === 'failed') {
        toast.error(`Deploy ${event.repo} gagal! Cek log GitHub Actions.`)
      }
    })

    return () => {
      socket.disconnect()
    }
  }, [accessToken, qc])

  const activeBuilds = data?.active_builds || []
  if (!activeBuilds.length) return null

  return (
    <div className="mb-4 space-y-2">
      {activeBuilds.map((b) => {
        const shortSha = b.commit_sha ? b.commit_sha.slice(0, 7) : ''
        const firstLine = b.commit_message ? b.commit_message.split('\n')[0].trim() : ''
        return (
          <div
            key={b.id}
            className="glass-panel flex min-w-0 max-w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-500 sm:mt-0">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--foreground)]">
                    <Hammer className="h-3.5 w-3.5 text-amber-500" />
                    Sedang Build &amp; Deploy:
                  </span>
                  <GlassBadge tone="warning" showIcon={false}>
                    {b.repo}
                  </GlassBadge>
                  {shortSha && (
                    <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)]">
                      {shortSha}
                    </code>
                  )}
                </div>
                {firstLine && (
                  <p className="mt-0.5 truncate text-[11px] text-[var(--muted-foreground)]">
                    {firstLine}
                    {b.actor ? ` · oleh ${b.actor}` : ''}
                  </p>
                )}
              </div>
            </div>
            {b.run_url && (
              <a
                href={b.run_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-[11px] font-semibold text-amber-600 hover:bg-amber-500/25 dark:text-amber-300"
              >
                <ExternalLink className="h-3 w-3" />
                Log GitHub
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}
