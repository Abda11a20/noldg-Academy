# Noldg Academy Frontend

Arabic-first (with English support) tutoring platform frontend for the Egypt market, supporting separated **Desktop** (`>= 768px`) and **Mobile / Android APK** (`< 768px` or Capacitor native) editorial interfaces across dual color themes (**Green** and **Sky**).

## Structure

- `apps/portal` — React 19 + React Router 7 + TanStack Query portal covering public auth, **Student**, **Teacher**, **Admin**, and **Super Admin** workflows.
- `packages/ui` — Shared accessible design system, design tokens (`tokens.css` / `editorial.css`), Radix primitives, Lucide icon registry, and responsive mobile/desktop primitives.
- `packages/api` — Strict Zod contract layer, HTTP client, auth/refresh/session handling, realtime SSE client with polling fallback, and live/mock adapters.
- `packages/config` — Shared ESLint, TypeScript, and Vite configurations.
- `mobile` — Capacitor 8 Android APK wrapper (`academy.noldg.app`) with native video protection (`FLAG_SECURE`), fullscreen orientation, status-bar theme sync, and FCM push registration.

## Requirements

- Node.js 24 LTS (`.nvmrc`)
- pnpm 11.28.11 via Corepack

## Install

```sh
corepack pnpm@11.28.11 install --frozen-lockfile
```

If pnpm cannot hard-link from its global store on Windows, `.npmrc` directs it to `.pnpm-store` inside this repository so links remain on the same volume.

## Run

Local development defaults to mock mode (`VITE_API_MODE=mock`):

```sh
pnpm dev
```

To run against the live backend API, set `VITE_API_MODE=live` and `VITE_API_BASE_URL` (for example `http://localhost:3000/api`). See `.env.example` and [env reference](docs/env-reference.md) for all public `VITE_*` variables; never store secrets in Vite variables.

## Verification Gates

```sh
pnpm format:check
pnpm lint
pnpm lint:rules
pnpm typecheck
pnpm test
pnpm build
pnpm build:demo
pnpm test:headers
pnpm test:scripts
pnpm check:bundle-size
pnpm check:no-dev-routes
pnpm knip
pnpm dependency-cruiser
pnpm test:e2e
pnpm test:e2e:demo
```

## Documentation

- Deployment & hosting CSP headers: [docs/deployment.md](docs/deployment.md)
- Public environment variables: [docs/env-reference.md](docs/env-reference.md)
- Security & observability: [docs/security.md](docs/security.md), [docs/observability.md](docs/observability.md)
- Backend API contracts & handoff: [docs/backend-handoff/README.md](docs/backend-handoff/README.md)
- Architecture Decision Records: `docs/decisions/`
- Android APK build guide: [mobile/README.md](mobile/README.md)
