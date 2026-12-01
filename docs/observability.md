# Frontend Observability & Error Reporting

## Overview

The portal reports unexpected client crashes to Sentry using `@sentry/browser` (`11.17.0`, MIT license) loaded **lazily after the first render** through a dynamic import (`apps/portal/src/shared/observability/sentry-client.ts`). Neither `@sentry/browser` nor the PII scrubber is ever bundled into the initial `/login` route chunk (`apps/portal/scripts/check-bundle-size.mjs` fails the build if `sentry-client` or `@sentry` enters `/login`).

## Enablement & Configuration

Error reporting is active **only** when all of the following hold:

1. `VITE_SENTRY_DSN` is set to a valid public DSN URL.
2. `VITE_DEMO_MODE` is not `"true"` (always disabled in `pnpm build:demo`).
3. `VITE_E2E_MOCKS` is not `"true"` (always disabled in Playwright mock runs).
4. The runtime is not a Vitest/test environment (`MODE !== "test"` and `!VITEST`).

When disabled, `scheduleErrorReportingInit()` and `reportUnexpectedError()` return immediately without fetching or evaluating the lazy Sentry chunk.

### SDK Settings (`sentry-client.ts`)

| Setting                                                 | Value                                                                                                                              | Rationale                                                                                   |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `dsn`                                                   | `VITE_SENTRY_DSN`                                                                                                                  | Public ingest DSN; empty disables reporting                                                 |
| `release`                                               | `VITE_APP_RELEASE` (optional)                                                                                                      | Build/commit tag correlating events to deployments                                          |
| `environment`                                           | `VITE_APP_ENV` (fallback `MODE`)                                                                                                   | Separates `production`, `staging`, etc.                                                     |
| `sampleRate`                                            | `ERROR_REPORTING_SAMPLE_RATE` (`1.0`)                                                                                              | Explicit constant in `error-reporting.ts`                                                   |
| `dataCollection`                                        | `userInfo: false`, `cookies: false`, `httpHeaders: false`, `httpBodies: []`, `urlQueryParams: false`, `stackFrameVariables: false` | Sentry v11 replacement for `sendDefaultPii: false`, opting out of all automatic PII capture |
| `tracesSampleRate`                                      | `0`                                                                                                                                | Performance tracing disabled; no tracing integration installed                              |
| `replaysSessionSampleRate` / `replaysOnErrorSampleRate` | `0` / `0`                                                                                                                          | Session replay disabled; no replay integration installed                                    |
| User context (`setUser`)                                | Never called; `event.user` deleted in `beforeSend`                                                                                 | Zero user ID, role, email, phone, or IP sent                                                |

## What Is Reported vs. Ignored

| Reported (Unexpected Failures)                            | Never Reported (Expected Outcomes)                                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Unhandled JS runtime exceptions and unhandled rejections  | Normalized `AppError` with HTTP `4xx` status (validation, auth/permission `401`/`403`, `404`, `409`, rate limit `429`, business conflicts) |
| React render crashes caught by `ErrorBoundary`            | Aborted requests (`AbortError` or `AppError` with `code: "ABORTED"`)                                                                       |
| Unexpected route errors caught by `RouteErrorPage`        | React Router `4xx` route error responses                                                                                                   |
| Unexpected `5xx` or transport crashes reaching boundaries | Any event in demo builds, E2E mock runs, or unit tests                                                                                     |

Filtering is enforced both in `reportUnexpectedError()` before invoking Sentry and as defense-in-depth inside `beforeSend` (`hint.originalException`).

## Mandatory PII Scrubbing (`beforeSend` & `beforeBreadcrumb`)

All outgoing events pass through `scrubEvent()` and all breadcrumbs pass through `scrubBreadcrumb()` in `apps/portal/src/shared/observability/scrub.ts` (covered by hostile and realistic payloads in `scrub.test.ts`):

- **Removed unconditionally:** `event.user`, `request.data` (request bodies), `request.cookies`, `request.query_string`, `stacktrace.frames[].vars`, and all `ui.input` breadcrumbs.
- **Headers stripped:** `Authorization`, `Cookie`, `Set-Cookie`, `Referer`, `X-Auth-*`, `X-CSRF-*`, `X-API-Key`, and any key matching token/secret patterns.
- **Keys stripped across `extra`, `contexts`, `tags`, and breadcrumb `data`:** passwords, tokens, JWTs, OTPs/codes, emails, phone/parent-phone/WhatsApp numbers, student/teacher/actor/admin names, `userId`, `role`, `ip_address`, `orderNumber`, sender/transfer references, bios, and request/response payloads.
- **Text redaction:** Bearer tokens, JWTs, email addresses, international and Arabic-digit phone numbers, order numbers (`ORD-YYYY-NNNNN`), inline `password=` / `token=` / `otp=` pairs, and labeled person names are replaced with `[REDACTED]`.
- **URL normalization:** Query strings and fragments are removed everywhere (`request.url`, `transaction`, stack frame filenames, and breadcrumb URLs), and dynamic segments (UUIDs, 24-hex IDs, numeric IDs, opaque IDs, order numbers, emails) are replaced with route patterns (`:id`, `:orderNumber`, `:redacted`).

## Content Security Policy Integration

When `VITE_SENTRY_DSN` is set during a production build, `apps/portal/scripts/generate-headers.mjs` parses the DSN, requires `https:`, and appends only the clean ingest origin (for example `https://o456.ingest.us.sentry.io`, never the public key or project path) to `connect-src` in `apps/portal/dist/_headers`. When `VITE_SENTRY_DSN` is unset — and always in `pnpm build:demo` — no Sentry origin is added to CSP.

## How to Disable Reporting

Unset `VITE_SENTRY_DSN` (or leave it empty) in the hosting environment variables and trigger a fresh build. Both runtime loading and the CSP Sentry ingest origin are automatically removed.

## Future CI Source-Map Upload (Not Yet Implemented)

Source maps are **not** uploaded in Step F12 and no secret tokens exist in this repository. When production CI is later configured to upload source maps:

1. Build with hidden source maps (`build.sourcemap = "hidden"`) so `//# sourceMappingURL=` comments are not exposed to browsers and `.map` files are never deployed publicly.
2. Set `VITE_APP_RELEASE` to the exact Git SHA or release tag (for example `noldg-portal@${GITHUB_SHA}`) so runtime events match uploaded artifacts.
3. In the CI deployment job only, provide CI secrets `SENTRY_AUTH_TOKEN` (scoped to `project:releases` and `org:read`), `SENTRY_ORG`, and `SENTRY_PROJECT` (never prefixed with `VITE_`).
4. Upload source maps for `apps/portal/dist/assets` with `sentry-cli sourcemaps inject` + `sentry-cli sourcemaps upload --release "$VITE_APP_RELEASE"` (or `@sentry/vite-plugin`), then delete all `*.map` files from `apps/portal/dist` before publishing to Cloudflare Pages.
