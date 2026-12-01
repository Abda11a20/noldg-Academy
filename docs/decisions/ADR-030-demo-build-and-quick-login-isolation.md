# ADR-030: Isolated Demo Build & Production Exclusion of Quick-Login Controls

## Status

Accepted (Step F12)

## Context

The project owner and backend developer need a hosted preview build of the frontend portal to review all four roles (Student, Teacher, Admin, Super Admin) with realistic Arabic/English fake data before the target backend endpoints are complete. At the same time, demo controls (instant role quick-login buttons, fake-data banner, MSW mock worker, and demo translations) must never leak into the production build (`apps/portal/dist`), and the demo deployment must never be indexed by search engines or connect to real API, upload, image, or Sentry origins.

## Decision

1. **Separate build mode (`pnpm build:demo` -> `apps/portal/dist-demo`):** `apps/portal/scripts/build-demo.mjs` runs Vite into `dist-demo` with `VITE_DEMO_MODE=true`, `VITE_API_MODE=mock`, `VITE_E2E_MOCKS=true`, and `VITE_API_BASE_URL=/api`, explicitly deleting all production origin and Sentry environment variables from the build environment. `packages/api/src/constants/http.ts` expands relative `/api` paths against `window.location.origin` so MSW intercepts same-origin requests on any preview domain.
2. **Compile-time dead-code elimination:** `DemoBanner` (mounted in `Providers.tsx`), `DemoQuickLogin` (mounted in `LoginPage.tsx`), `demo-markers.ts`, and `locales/{ar,en}/demo.json` are gated behind static `import.meta.env.VITE_DEMO_MODE === "true"` branches. In production builds, Vite folds the branch to `false` and omits 100% of demo code, copy, and MSW assets from `apps/portal/dist`.
3. **Demo-only `noindex` and strict self-only CSP:** `vite.config.ts` injects `<meta name="robots" content="noindex, nofollow" />` only when `VITE_DEMO_MODE === "true"`. `apps/portal/scripts/generate-headers.mjs --demo` writes `dist-demo/_headers` with `X-Robots-Tag: noindex, nofollow`, zero external API/upload/image/Sentry origins (`connect-src 'self'`), immutable `/assets/*` caching, non-cached `/index.html` and `/`, plus `dist-demo/_redirects` (`/* /index.html 200`). Production builds generate the same SPA `_redirects` and cache rules without `noindex`.
4. **Automated leak guard with negative proof:** `tools/check-no-dev-routes.mjs` scans `apps/portal/dist` for all demo markers (`noldg-academy-demo-banner-only`, `noldg-academy-demo-quick-login-only`) and Arabic/English demo strings alongside dev UI gallery and E2E markers. `tools/check-no-dev-routes.test.mjs` proves the checker exits non-zero when any demo marker is injected, and `pnpm test:e2e:demo` (`apps/portal/e2e-demo/demo-build.spec.ts`) verifies all four quick-login flows, banner visibility, `noindex`, headers/redirects, and clean production output in Chromium.

## Consequences

- Reviewers can inspect every role dashboard in Arabic and English with one click on a separate Cloudflare Pages demo project using zero real credentials or backend infrastructure.
- Production `apps/portal/dist` adds `0` demo bytes and is verified free of demo markers on every CI run.
- Any accidental unconditional import of demo components fails `pnpm check:no-dev-routes` immediately.
