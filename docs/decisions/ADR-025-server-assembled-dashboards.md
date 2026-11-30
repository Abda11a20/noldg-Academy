# ADR-025: Server-Assembled Role Dashboards and Notification-Driven Invalidation

- **Status:** Accepted
- **Date:** 2026-11-30
- **Deciders:** Frontend Architecture Team

## Context

Student (`/student`), teacher (`/teacher`), and admin (`/admin`) landing pages each aggregate operational metrics from several backend modules (lessons, playback progress, orders, assessments, device-change requests, teacher applications, and ratings). If the portal fetched five to eight separate list endpoints per dashboard and computed totals, averages, fees, or queue counts in the browser:

1. Client-side money or percentage calculations would drift from server accounting rules (rounding, commission rates, timezone cutoffs in `Africa/Cairo`, and deleted/refunded items).
2. Paginated list APIs would silently truncate totals, and multi-request fan-out would slow mobile rendering on Egyptian cellular networks.
3. Sensitive metrics (such as a student's "missed lessons" count, unfinished super-admin ledger balances, or admin revenue figures) could be accidentally computed or leaked on the wrong role's landing screen.

## Decision

1. **One server-assembled endpoint per role:**
   - `GET /dashboard/student`
   - `GET /dashboard/teacher?courseId&period` (`today` | `7d` | `30d`)
   - `GET /dashboard/admin`
     Each endpoint returns a single typed response carrying `serverNow` and `generatedAt` timestamps, validated strictly in `packages/api/src/contracts/dashboards.ts`.
2. **Zero client arithmetic or forbidden fields:**
   - Every currency figure (`grossSales`, `platformFee`, `netAmount`, sale `amount`/`fee`/`net`, open order `amount`), percentage (`watchedPercent`, `avgQuizPercent`, `avgExamPercent`, `reachedThresholdPercent`), and queue count is rendered exactly as supplied by the server using `formatMoney` / `formatNumber`.
   - Strict Zod schemas actively reject forbidden fields (`missedLessons` on student, `heldBalance`/`earnedBalance`/`paidBalance` on teacher, money fields on admin).
   - No chart library is bundled in F10; dashboards compose `StatGrid`, `StatCard`, `ProgressList`, `AlertList`, and `DataTable`.
3. **Freshness via F9 notification stream invalidation:**
   - Dashboard queries use a 30-second `staleTime`, `refetchOnWindowFocus: true`, and an explicit Refresh action.
   - `apps/portal/src/shared/dashboards/dashboard-query-keys.ts` exports `invalidateDashboardsForNotification(queryClient, type)` so the F9 realtime notification hook (`useNotificationsStream`) invalidates matching dashboard query keys without violating cross-feature import boundaries (for example, `order_completed` invalidates student, teacher, and admin dashboards; `device_change_requested` invalidates admin).
4. **Graceful live degradation:**
   - Because `referencebackend/` has no `/api/dashboard/*` routes yet, `dashboardStudent`, `dashboardTeacher`, and `dashboardAdmin` default to `false` in live mode and render calm localized notices with direct role navigation shortcuts.

## Consequences

- **Positive:** Single-request landing pages, exact parity with server finance and timezone rules, zero bundle growth from charting dependencies, and automatic live refresh when F9 SSE/polling delivers relevant events.
- **Trade-offs:** Requires backend implementation of the three aggregation endpoints documented in `docs/api-target-dashboards.md` before live dashboards can be enabled.
