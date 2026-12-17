# ui-saas — Glassmorphism Control Plane UI

Frontend React + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui + Framer Motion dengan tema **Liquid Glass (Glassmorphism)** untuk mengendalikan **`api-saas`** (Multi-Service & Multi-DB Control Plane).

## Fitur & Desain
- **3 Preset Glassmorphism Live Switcher**: Aurora Dark Glass (default), Frost Light Glass, Ocean Obsidian Glass.
- **Sistem Animasi Framer Motion**: Ambient GPU glass orbs, sliding `layoutId` nav pill, page transitions, staggered KPI cards, spring modals, dan animated cluster capacity bars.
- **Lengkap untuk semua modul `api-saas`**:
  - Login + auto-refresh JWT interceptor
  - Dashboard Overview
  - Services Registry (`api-kind-saas` + Test Connection)
  - Clients & Multi-DB Management (Attach Service, Rotate DB Password, Repair Permissions, Move Cluster, Reveal/Reset System User, Deprovision)
  - PostgreSQL Clusters + Test Connection
  - Plans per Service
  - Provisioning Jobs (Live Step-by-Step Inspector + Retry)
  - Schema Migrations & Rollouts
  - Admin Users (`superadmin`)

## Menjalankan Secara Lokal

```bash
cp .env.example .env
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:5175` dan terhubung ke `api-saas` di `VITE_API_BASE_URL` (default `http://localhost:9061/api/v1`).
