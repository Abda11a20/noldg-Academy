# Noldg Academy Frontend Foundation

Arabic-first tutoring platform frontend for the Egypt market. F0 provides the monorepo and API foundation; F1A provides the shared design system; F2 adds authentication screens and session handling; F3 adds the shared application shell and administrative academic and teacher-application modules; F4 adds teacher courses, lessons, uploads, and bundles; F5 adds student teacher discovery and target lesson/product previews; F6 adds student order and purchase screens plus the admin order queue.

## Requirements

- Node.js 24 LTS (`.nvmrc`)
- pnpm 11.28.11 via Corepack

## Install

```sh
corepack pnpm@11.28.11 install --frozen-lockfile
```

If pnpm cannot hard-link from its global store on Windows, `.npmrc` directs it to `.pnpm-store` inside this repository so links remain on the same volume.

The workspace uses a seven-day release age, strict peer dependencies, exact catalog pins, no-downgrade trust policy, and an explicit install-script allowlist. Do not install or run anything in `referencebackend/`; it is read-only reference material and excluded from tooling.

## Run

Mock mode is the default for the local portal:

```sh
pnpm dev
```

The portal uses `VITE_API_MODE=mock` by default during local development. To run against an API, set `VITE_API_MODE=live` and the public `VITE_API_BASE_URL` (and configure the hosting CSP API origin). `.env.example` documents public variables; never put secrets in Vite environment variables.

## Checks

```sh
pnpm lint
pnpm lint:rules
pnpm typecheck
pnpm test
pnpm build
pnpm build:demo
pnpm test:e2e
pnpm test:e2e:demo
pnpm test:headers
pnpm test:scripts
pnpm check:bundle-size
pnpm check:no-dev-routes
pnpm knip
pnpm dependency-cruiser
pnpm audit:prod
pnpm audit:full
```

The UI gallery is available only in development at `/__ui` and is excluded from production builds. Production builds require public `VITE_API_ORIGIN`, comma-separated HTTPS `VITE_UPLOAD_ORIGINS`, and `VITE_IMAGE_ORIGINS` to generate static hosting security headers; `.env.example` shows the public configuration format. `pnpm test:e2e` exercises auth, administration, teacher catalog, student browse, and the gallery. Mock mode supports the target contracts. Live browse currently has only public teacher list/profile routes and single-product pricing; it does not provide student track filtering/profile track, rating and starting-price summaries, lesson availability timestamps, or course previews. These capabilities remain disabled with explanatory UI. See [the auth target contract](docs/api-target-auth.md), [the admin target contract](docs/api-target-admin.md), [the catalog target contract](docs/api-target-catalog.md), [the student browse target contract](docs/api-target-browse.md), and [the verified backend differences](docs/contract-differences.md).

F6 mock mode supports target order workflows. Live mode adapts the current backend's separate order creation and payment submission calls; expiry, cancellation, target idempotency, rich queue filters, and searchable student/product lookup remain unavailable. The one-time bundle analyzer is enabled with `ANALYZE=true`; its HTML output is ignored. See [the target orders contract](docs/api-target-orders.md).

F7 adds target student learning routes and file playback behind a normalized playback-source contract. Live mode supports the existing playback and progress routes, but the current backend has no target student lesson list/detail or dedicated attachment-download endpoint. Those screens show explanatory states. Current playback returns a time-limited direct downloadable file URL; HLS remains reserved until a streaming provider is selected. See [the target learning contract](docs/api-target-learning.md), [ADR-017](docs/decisions/ADR-017-playback-source.md), [ADR-018](docs/decisions/ADR-018-playback-heartbeats.md), and [verified backend differences](docs/contract-differences.md).

F8A adds the teacher MCQ question bank (`/teacher/questions` with URL-backed filters, live student preview, archive/restore, and read-only legacy entries), dedicated course **Exams** and **Homework** tabs with lifecycle actions (`Edit`, `Publish`, `Close`, `Archive`, `Duplicate`, `Results`), the full exam/homework builder (Cairo-to-UTC windows, day-level homework dates, shuffle, random pool, result-visibility timing, tab-leave limit, selected-student audience targeting, accessible `OrderList`, locked-after-first-attempt extend-only window rules, and unsaved-changes leave guard), lesson quiz authoring inside the lesson editor (editable watch threshold, inline question creation dialog, draft/publish, and results link), and server-authoritative teacher results and frozen attempt detail pages. Live backend differences and capability limits are recorded in [the target assessments contract](docs/api-target-assessments.md) and [verified backend differences](docs/contract-differences.md). See [the F8A report](docs/reports/f8a-report.md) for exact verification results (initial bundle 226.50 kB gzip, +1.47 kB over the untouched 225.03 kB baseline; 519 unit/component tests; 41/41 E2E across 3 consecutive runs).

F8B adds the student assessments and attempts workflow (`assessments-student`): student navigation entries for **Assessments** (`/student/assessments`) and **Results** (`/student/results`), the URL-backed assessments list across `open`/`upcoming`/`submitted`/`closed` tabs, assessment overview with plain-language rules and server-enforced Start/Continue actions, the server-timed attempt taking screen backed by an in-memory ordered-sequence autosave state machine (`useAttemptSession`) with bounded retry/offline recovery, `SEQUENCE_CONFLICT` reconciliation, Page Visibility/blur tab-leave reporting, display-only server-offset timer with 5-minute/1-minute polite announcements and one-shot auto-submit at zero, `QuestionPalette` desktop sidebar and mobile drawer, convenience copy/context-menu deterrents and optional fullscreen, navigation leave warning, attempt result/review gated strictly on `resultsVisible` (with Cairo `resultsAvailableAt` when hidden and `gcTime: 0`), student results history, and lesson quiz launch replacing the F7 stub at `/student/lessons/:lessonId/quiz` (no timer, `QUIZ_NOT_UNLOCKED` handling). See [the target student attempts contract](docs/api-target-attempts.md), [ADR-021](docs/decisions/ADR-021-attempt-state-machine.md), [ADR-022](docs/decisions/ADR-022-attempt-deterrents.md), [verified backend differences](docs/contract-differences.md), and [the F8B report](docs/reports/f8b-report.md) (initial bundle 226.40 kB gzip, +1.38 kB over baseline; 571 unit/component tests; 44/44 E2E across 3 consecutive runs).

F9 adds realtime notifications, cross-role account and device management, and admin student/device administration: an authenticated `fetch`-stream SSE client inside `packages/api/src/realtime/` (no native `EventSource`, no new dependencies) with `Last-Event-ID`, exponential backoff/jitter, 401 refresh/logout teardown, and 60-second visibility-aware polling fallback; shared UI `Popover` and `NotificationBell` in the Topbar across all roles; lazy `/student/notifications`, `/teacher/notifications`, and `/admin/notifications` views grouped by Cairo day with URL-backed filters, plain-text localization, calm high-value toasts, and strict internal-only deep links; cross-role `/account` (`Profile` by role including student track-change confirmation and teacher photo upload, `Security` 72-byte UTF-8 password change, and student `Devices` + F2 device-change requests); and admin `/admin/students`, `/admin/students/:studentId` (suspend/reactivate with reason, device revocation, orders queue link), and `/admin/device-requests` (status tabs, replacement device choice approval, required rejection reason, and 409 `REQUEST_ALREADY_DECIDED` handling). See [the hardening summary](docs/security-hardening-summary.md), [the target notifications contract](docs/api-target-notifications.md), [the target account contract](docs/api-target-account.md), [ADR-023](docs/decisions/ADR-023-fetch-stream-sse-with-polling-fallback.md), [ADR-024](docs/decisions/ADR-024-internal-notification-deep-links.md), [verified backend differences](docs/contract-differences.md), and [the F9 report](docs/reports/f9-report.md).

F10 adds server-assembled role dashboards, contact-free teacher student views with free access grants, and star-only teacher ratings with zero new dependencies and no chart library: `@noldg/ui` primitives `StatGrid`, `ProgressList`, and `AlertList`; student (`/student`), teacher (`/teacher` with URL-backed `courseId`/`period` filters, moving teacher courses to `/teacher/courses`), and admin (`/admin` operational queue counters, today's activity, review time, and queue shortcuts) dashboards refreshed via F9 realtime notification invalidation; teacher `/teacher/students` and `/teacher/students/:studentId` strictly rejecting any student contact PII (`email`, `phone`, `parentPhone`) plus two-step confirmed complimentary grants (`GrantAccessDialog` + `ConfirmDialog`); and star-only (`1..5`, no comments, average hidden under 3 ratings) student ratings on `/student/teachers/:teacherId`. See [the backend handoff index](docs/backend-handoff/README.md), [the target dashboards contract](docs/api-target-dashboards.md), [the target teacher students & ratings contract](docs/api-target-teacher-students.md), [ADR-025](docs/decisions/ADR-025-server-assembled-dashboards.md), [ADR-026](docs/decisions/ADR-026-teacher-student-privacy.md), and [the F10 report](docs/reports/f10-report.md).

F11 adds super-admin finance reporting, typed platform settings, append-only audit log inspection, admin account management, and teacher earnings with zero new dependencies and no chart library: `@noldg/ui` accessible SVG `LineChart`, `BarChart` (RTL-mirrored with Latin numerals, keyboard point/bar selectors, and built-in table toggles), `DateRangeFields`, and plain-text JSON `DetailBlock`; `SUPER_ADMIN`-only navigation gating and `SuperAdminGuard` (plain admins never see super-admin links and receive clean permission states); `/admin/finance`, `/admin/finance/statement`, and `/admin/finance/statement/teachers/:teacherId` with server-computed figures and read-only ledger; `/admin/settings` with range validation, `SETTINGS_INVALID` per-field errors, unsaved-changes guard, and confirmation for commission/device limits; `/admin/audit` with URL filters and escaped JSON `DetailBlock` dialog; `/admin/admins` with strong-password generator, 72-byte UTF-8 check, one-time password reveal, and suspend/reactivate with reason (no delete); and `/teacher/earnings` with per-sale fee/net breakdown (no balances or payouts). See [the target finance contract](docs/api-target-finance.md), [the target settings & audit contract](docs/api-target-settings-audit.md), [ADR-027](docs/decisions/ADR-027-accessible-svg-charts.md), [ADR-028](docs/decisions/ADR-028-super-admin-role-gating.md), and [the F11 report](docs/reports/f11-report.md).

F12 hardens production delivery, observability, and visual review without changing any product behavior or API contract: cuts the initial `/login` bundle from `221.85 kB` to `190.37 kB gzip` (final `191.20 kB gzip` with the lazy reporting facade) via `@noldg/ui/shell`, `radix-ui/<primitive>` subpaths, removing `react-hook-form` from login, and React Router 8.5.1 `patchRoutesOnNavigation` lazy role subtrees, tightening budgets to `<= 200 kB` initial JS and `<= 1.00 kB` per-step growth; adds an isolated `pnpm build:demo` (`apps/portal/dist-demo`) with MSW mock data, persistent bilingual fake-data banner, one-click role quick-login buttons, `noindex`, self-only CSP, SPA `_redirects`, cache headers in both builds, production marker guard (`check:no-dev-routes` + negative-proof test), and `pnpm test:e2e:demo`; adds lazy post-render error reporting via `@sentry/browser@11.17.0` (never in `/login`, off when `VITE_SENTRY_DSN` is unset and always off in demo/tests, strict PII scrubbing, unexpected-only filtering, and automatic HTTPS ingest origin in CSP); and documents Cloudflare Pages production/demo deployments and every `VITE_*` variable. See [deployment guide](docs/deployment.md), [env reference](docs/env-reference.md), [observability guide](docs/observability.md), [ADR-029](docs/decisions/ADR-029-lazy-route-discovery-role-subtrees.md), [ADR-030](docs/decisions/ADR-030-demo-build-and-quick-login-isolation.md), [ADR-031](docs/decisions/ADR-031-lazy-error-reporting-and-pii-scrubbing.md), and [the F12 report](docs/reports/f12-report.md).
