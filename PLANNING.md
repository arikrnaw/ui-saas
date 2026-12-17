# ui-saas — Planning & Architecture

UI Control Plane untuk **api-saas** (Multi-Service & Multi-DB SaaS Control Plane) menggunakan **React + TypeScript + Vite + Tailwind CSS + shadcn/ui** dengan tema **Glassmorphism ("Glasses")**.

## Tech Stack
- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4 + shadcn/ui (Radix UI)** — komponen mudah dikustomisasi dengan efek frosted glass (`backdrop-blur`, specular border, translucent surface)
- **Framer Motion** + **Lucide React**
- **TanStack Query v5** + **Axios** (JWT + auto-refresh interceptor)
- **React Hook Form + Zod** + **Zustand**

## Tema Glassmorphism (3 Preset)
1. **Aurora Dark Glass** (default)
2. **Frost Light Glass**
3. **Ocean Obsidian Glass**

## Sistem Animasi (Framer Motion — `src/lib/motion.ts`)
- **Ambient Orbs**: cahaya gradien bergerak pelan di belakang lapisan kaca (GPU `transform` only).
- **Sliding Pill (`layoutId`)**: highlight aktif di Sidebar & Tabs bergeser mulus.
- **Page Transition & Stagger**: fade + slide halus antar route, stagger pada KPI & service cards.
- **Micro-Interactions**: hover lift + specular glow pada `GlassCard`, tactile press pada button, spring modal/drawer.
- **Live Operational**: animated Provisioning Stepper, Cluster Capacity bar, Migration Rollout bar, dan Glass Skeleton shimmer.
- **Aksesibilitas**: `<MotionConfig reducedMotion="user">`.

## Modul Halaman
1. Auth (Login + Auto Refresh)
2. Dashboard Overview
3. Services Registry (`api-kind-saas` multi-server + Test Connection)
4. Clients & Multi-DB Management (Attach Service, Move Cluster, Rotate Password, Repair Permissions, Reveal/Reset System User, Deprovision)
5. PostgreSQL Clusters
6. Plans & Subscriptions (per service)
7. Provisioning Jobs (Live Stepper + Retry / Cleanup)
8. Migration Rollouts (per service)
9. Admin Users (`superadmin`)
