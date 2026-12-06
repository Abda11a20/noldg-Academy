# Noldg Academy Frontend

Arabic-first (with English support) tutoring platform frontend for the Egypt market, supporting separated **Desktop** (`>= 768px`) and **Mobile / Android APK** (`< 768px` or Capacitor native) editorial interfaces across dual color themes (**Green** and **Sky**).

## Structure

- `apps/portal` — React 19 + React Router 7 + TanStack Query portal covering public auth, **Student**, **Teacher**, **Admin**, and **Super Admin** workflows.
- `packages/ui` — Shared accessible design system, design tokens, Radix primitives, Lucide icon registry, and separated mobile/desktop primitives.
- `packages/api` — Strict Zod contract layer, HTTP client, auth/refresh/session handling, realtime SSE client with polling fallback, and live/mock adapters.
- `packages/config` — Shared ESLint, TypeScript, and Vite configurations.
- `mobile` — Capacitor 8 Android APK wrapper (`academy.noldg.app`) with native video protection (`FLAG_SECURE`), fullscreen orientation, status-bar theme sync, and FCM push registration.

## Requirements

- Node.js 24 LTS (`.nvmrc`)
- pnpm 11.28.11 via Corepack

## Install & Run

```sh
corepack pnpm@11.28.11 install --frozen-lockfile
pnpm dev
```

Local development defaults to `VITE_API_MODE=mock`. To run against the live backend API, set `VITE_API_MODE=live` and `VITE_API_BASE_URL` (for example `http://localhost:3000/api`).

### Production Build Environment Variables

Public `VITE_*` variables required by `pnpm build` (never put secrets in `VITE_*` variables; see `.env.example`):

- `VITE_API_MODE=live`
- `VITE_API_ORIGIN` — HTTPS API origin without path (e.g. `https://api.noldg.academy`)
- `VITE_API_BASE_URL` — Full API base URL (e.g. `https://api.noldg.academy/api`)
- `VITE_UPLOAD_ORIGINS` — Comma-separated HTTPS upload origins (e.g. `https://api.cloudinary.com`)
- `VITE_IMAGE_ORIGINS` — Comma-separated HTTPS image origins (e.g. `https://res.cloudinary.com`)
- `VITE_MEDIA_ORIGINS` (optional) — Comma-separated HTTPS video playback origins

## Verification Checks

```sh
pnpm format:check
pnpm lint
pnpm lint:rules
pnpm typecheck
pnpm test
pnpm build
pnpm check:no-dev-routes
pnpm check:bundle-size
pnpm test:headers
pnpm test:scripts
pnpm knip
pnpm dependency-cruiser
```

For Android APK build instructions, see [mobile/README.md](mobile/README.md).
