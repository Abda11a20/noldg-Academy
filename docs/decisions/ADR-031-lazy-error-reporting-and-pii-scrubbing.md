# ADR-031: Lazy Frontend Error Reporting with Strict PII Scrubbing

## Status

Accepted (Step F12)

## Context

Production frontend crashes (unhandled exceptions, React render errors, and unexpected route failures) need visibility without inflating the initial `/login` bundle, without reporting expected `4xx` API outcomes, and without ever transmitting student, teacher, or parent PII, credentials, tokens, or order numbers to a third-party service.

## Decision

1. **Single catalog dependency (`@sentry/browser@11.17.0`, MIT):** Chosen over `@sentry/react` because the portal already maintains localized, tested `ErrorBoundary.tsx` and `RouteErrorPage.tsx` components on `@noldg/ui/shell`, tracing and session replay are disabled, and `@sentry/browser` has zero React/React-Router peer-dependency coupling while remaining fully compatible with React `19.3.1`, React Router `8.5.1`, and Vite `8.3.7`. Version `11.17.0` (published `2026-11-23`) satisfies the workspace 7-day `minimumReleaseAge: 10080` policy.
2. **Post-render lazy loading (`error-reporting.ts` + `sentry-client.ts`):** `startPortal.tsx`, `ErrorBoundary.tsx`, and `RouteErrorPage.tsx` import only the tiny zero-Sentry facade `error-reporting.ts`. When `VITE_SENTRY_DSN` is unset — or in demo builds (`VITE_DEMO_MODE=true`), E2E mock runs (`VITE_E2E_MOCKS=true`), or tests (`MODE=test`/`VITEST`) — reporting returns immediately and never loads the lazy `sentry-client` chunk (`33.43 kB gzip`). When configured, initialization is deferred until after the first render (`requestAnimationFrame` -> `requestIdleCallback`/`setTimeout`). `check-bundle-size.mjs` forbids `sentry-client` and `@sentry` from ever entering `/login`.
3. **Privacy-by-default SDK settings & strict PII scrubbing (`scrub.ts`):** Sentry v11 replaced `sendDefaultPii: false` with explicit `dataCollection` flags; `sentry-client.ts` explicitly sets `userInfo: false`, `cookies: false`, `httpHeaders: false`, `httpBodies: []`, `urlQueryParams: false`, `stackFrameVariables: false`, `tracesSampleRate: 0`, `replaysSessionSampleRate: 0`, `replaysOnErrorSampleRate: 0`, and never calls `setUser`. As defense-in-depth, `beforeSend` (`scrubEvent`) and `beforeBreadcrumb` (`scrubBreadcrumb`) remove `event.user`, request bodies, cookies, auth/CSRF/referer headers, stack frame variables, `ui.input` breadcrumbs, sensitive keys, tokens/JWTs, passwords, OTP codes, emails, phone numbers (Latin and Arabic digits), student/teacher names, order numbers, and all URL query strings/dynamic IDs (preserving route patterns only).
4. **Unexpected-only filtering & automatic CSP origin:** Both `reportUnexpectedError` and `beforeSend` drop expected `4xx` `AppError` outcomes, aborted requests, and `4xx` route responses, reporting only unexpected runtime/boundary/5xx failures. `apps/portal/scripts/generate-headers.mjs` automatically derives the HTTPS ingest origin from `VITE_SENTRY_DSN` into `connect-src` for production builds (never leaking the DSN key or project path, and never added to demo builds).

## Consequences

- Initial `/login` JS grew by only `+0.83 kB gzip` (remaining at `191.20 kB`, well under the `200 kB` budget and `+1.00 kB` growth guard), while Sentry's `33.43 kB gzip` chunk loads strictly on demand after first render when configured.
- Hostile and realistic payloads are unit-tested to verify zero PII leakage and zero reporting of expected 4xx errors.
- Source-map upload stays out of frontend code and is documented in `docs/observability.md` for future CI secret configuration.
