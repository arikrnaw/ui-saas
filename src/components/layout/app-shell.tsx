import { Outlet, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { GlassSidebar } from './glass-sidebar'
import { GlassHeader } from './glass-header'
import { TahoeBackdrop } from './tahoe-backdrop'
import { GlassCommandMenu } from '@/components/glass/glass-command-menu'
import { LiveDeployBanner } from '@/components/shared/live-deploy-banner'

export function AppShell() {
  const location = useLocation()
  const prefersReduced = useReducedMotion()

  return (
    <div className="liquid-canvas relative min-h-[100dvh] w-full overflow-x-clip text-[var(--foreground)]">
      <TahoeBackdrop />
      <div className="relative z-10 flex min-h-[100dvh] w-full min-w-0">
        <GlassSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <GlassHeader />
          <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3.5 pb-[calc(env(safe-area-inset-bottom)+2.5rem)] pt-4 sm:px-6 sm:pt-5 lg:px-7">
            <LiveDeployBanner />
            <motion.div
              key={location.pathname}
              className="min-w-0"
              initial={prefersReduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
              }
            >
              <Outlet />
            </motion.div>
          </main>
        </div>
      </div>
      <GlassCommandMenu />
    </div>
  )
}
