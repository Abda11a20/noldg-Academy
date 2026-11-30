# Step F11 Verification Report — Super Admin Finance, Platform Settings, Audit Log, Admin Accounts, and Teacher Earnings

- **Branch:** `feat/f11-finance-settings` (based on `main` at `d128a0f`; NOT merged)
- **Date:** 2026-11-30
- **Dependencies added:** `0` (no `pnpm install`, no `node_modules` changes, no chart library)
- **`referencebackend/` status:** Strictly read-only, zero modifications verified

---

## 1. Delivered Scope

### B1 — Target Backend Contracts & `referencebackend/` Audit

- Audited `referencebackend/` (`bootStrap.js`, `ledger/`, `settings/`, `audit/`, `user/`).
- Added [docs/api-target-finance.md](../api-target-finance.md) and [docs/api-target-settings-audit.md](../api-target-settings-audit.md).
- Updated [docs/contract-differences.md](../contract-differences.md) and [docs/backend-handoff/README.md](../backend-handoff/README.md) with all 5 verified F11 rows and 8 live capability flags.

### B2 — `packages/api` Layer

- Added 8 capability flags in `packages/api/src/config/capabilities.ts`: `financeSummary`, `financeSeries`, `financeBreakdown`, `financeLedger`, `adminSettings`, `auditLog`, `adminAccounts`, `teacherEarnings` (`true` in mock mode, `false` in live mode against the current backend).
- Added `super-admin@example.test` (`role: "super_admin"`) to mock auth fixtures.
- Added strict Zod contracts (`contracts/finance.ts`, `contracts/settings-audit.ts`), live/target adapters (`adapters/finance.ts`, `adapters/settings-audit.ts`), abort-aware endpoints (`endpoints/finance.ts`, `endpoints/settings-audit.ts`), rich bilingual fixtures (35 daily Cairo points, 15 teachers, 4 education systems, 240 append-only ledger rows, 8 audit action types, 4 admin accounts), and role-gated MSW handlers enforcing `403 FORBIDDEN` for non-`super_admin` callers.

### B3 — `packages/ui` Accessible SVG Charts & Primitives (`100/100/100/100` coverage)

- Added zero-dependency, direction-aware SVG `LineChart` and `BarChart` (`packages/ui/src/components/charts/`):
  - Mirrors Y-axis and X-axis in Arabic RTL while keeping numeric axis ticks in Latin digits (`direction="ltr"`, `.font-latin`).
  - Uses semantic design tokens only (zero inline styles, zero raw color literals, zero literal user-facing strings).
  - Separates visual `<svg role="img" aria-label={summaryLabel}>` from keyboard-focusable point/bar buttons paired with an `aria-live="polite"` status tooltip displaying exact pre-formatted server values.
  - Built-in `"View as table"` / `"View as chart"` toggle (`aria-pressed`) rendering an accessible `<Table>`.
- Added `DateRangeFields` (`packages/ui/src/components/forms/DateRangeFields.tsx`) and `DetailBlock` (`packages/ui/src/components/data-display/DetailBlock.tsx`, plain monospace JSON via `<pre>`, never HTML, with optional `CopyButton`).
- Verified with `jest-axe` in both LTR and RTL.

### B4 — Lazy Portal Screens & Role Gating

- **`SUPER_ADMIN` role gating:** Added `SuperAdminGuard` (`apps/portal/src/shared/auth/SuperAdminGuard.tsx`) and `super_admin`-only navigation items (`Finance`, `Settings`, `Audit log`, `Admins`) in `navigation.ts`. Plain `admin` accounts keep operational admin screens, never see super-admin links, and receive a clean permission state without firing F11 network requests.
- **Finance (`/admin/finance`, `/admin/finance/statement`, `/admin/finance/statement/teachers/:teacherId`):** URL-backed Cairo period presets (`today`, `7d`, `30d`, `custom` via `DateRangeFields` and `shared/time/time.ts`), teacher filter, KPI `StatGrid` (every figure links to `/admin/finance/statement` with active filters), 4 SVG charts (`LineChart` × 2, `BarChart` × 2), top-teachers & latest-ledger tables, tabbed statement (`By teacher`, `By student`, read-only `Ledger` with filters & pagination), and per-teacher student breakdown. Zero client money/percentage math, zero edit/delete/export controls.
- **Platform Settings (`/admin/settings`):** Four typed sections (`Commission`, `Devices and orders`, `Content`, `Support and payments` in AR & EN), client range validation, `SETTINGS_INVALID` per-field server errors, `updatedBy`/`updatedAt` readout, `ConfirmDialog` explaining impact when changing commission (`new orders only`) or device limit (`applies at the next login`), and `beforeunload` + inline unsaved-changes guard.
- **Audit Log (`/admin/audit`):** Append-only URL-filtered list (`actorId`, `action`, `entityType`, `entityId`, `from`, `to`, pagination) and detail dialog rendering `before` and `after` snapshots in `DetailBlock` (plain text JSON, never HTML, with copy).
- **Admin Accounts (`/admin/admins`):** Lists admins with status; `CreateAdminDialog` with Web Crypto strong-password generator, 72-byte UTF-8 bcrypt check, `EMAIL_TAKEN`/`PHONE_TAKEN`/`PASSWORD_TOO_LONG` error mapping, password cleared on submit, one-time reveal held in component state only until dialog close; suspend/reactivate with required reason (`ConfirmDialog`); zero delete controls anywhere.
- **Teacher Earnings (`/teacher/earnings`):** URL-backed Cairo period and course filters, server-computed gross, platform fee (with server `commissionPercentApplied`), net earnings, and per-sale table. Strictly no balances, no payouts, and no student contact PII.
- Added [ADR-027](../decisions/ADR-027-accessible-svg-charts.md) and [ADR-028](../decisions/ADR-028-super-admin-role-gating.md).

---

## 2. Live-Mode Capability Limits

All 8 new F11 capability flags default to **`true` in mock mode** and **`false` in live mode** against `referencebackend/`, degrading cleanly to localized unavailable states without crashing:

| Capability Flag    | Mock Mode | Live Mode | Verified Reason in `referencebackend/`                                                                                                                     |
| ------------------ | --------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `financeSummary`   | `true`    | `false`   | `/api/admin/finance/summary` does not exist; `/api/ledger/reports` omits `averageOrderValue`, `approvalRatePercent`, `activeStudents`, and teacher names   |
| `financeSeries`    | `true`    | `false`   | `/api/admin/finance/series` does not exist; no daily registrations time-series endpoint                                                                    |
| `financeBreakdown` | `true`    | `false`   | `/api/admin/finance/breakdown` and `/teachers/:id` do not exist; no `by=system` grouping                                                                   |
| `financeLedger`    | `true`    | `false`   | `/api/ledger` only emits `sale` and `teacher_payout` rows (no `platform_fee`/`teacher_share` append-only rows)                                             |
| `adminSettings`    | `true`    | `false`   | `GET/PATCH /api/settings` omits all 6 typed numeric operational limits, bilingual `transferInstructions`, `updatedBy`, `updatedAt`, and `SETTINGS_INVALID` |
| `auditLog`         | `true`    | `false`   | `/api/audit-logs` lacks `/:id`, `actor` object, `entityType`/`entityId`/`from`/`to` filters, and `details.before`/`details.after`                          |
| `adminAccounts`    | `true`    | `false`   | `GET /api/users` explicitly excludes `ADMIN`/`SUPER_ADMIN`; `POST /api/users/admin` lacks `PHONE_TAKEN`/`PASSWORD_TOO_LONG`                                |
| `teacherEarnings`  | `true`    | `false`   | `/api/teacher/earnings` does not exist                                                                                                                     |

---

## 3. Coverage Ratchet (Start vs. End)

All unit tests run with `console-guard.ts` enforcing zero warnings and zero `console.error` output.

| Package         | Test Files / Tests        | Start Thresholds (S / B / F / L) | Start Measured                      | End Measured                            | Ratcheted Thresholds (S / B / F / L) |
| --------------- | ------------------------- | -------------------------------- | ----------------------------------- | --------------------------------------- | ------------------------------------ |
| `@noldg/ui`     | 25 files / 104 tests      | `100 / 100 / 100 / 100`          | `100.00 / 100.00 / 100.00 / 100.00` | **`100.00 / 100.00 / 100.00 / 100.00`** | `100 / 100 / 100 / 100`              |
| `@noldg/api`    | 56 files / 284 tests      | `94.60 / 84.10 / 99.25 / 96.75`  | `94.72 / 84.20 / 99.29 / 96.81`     | **`94.89 / 84.41 / 99.27 / 96.85`**     | **`94.80 / 84.30 / 99.25 / 96.80`**  |
| `@noldg/portal` | 78 files / 307 tests      | `88.55 / 75.80 / 82.40 / 90.85`  | `88.65 / 75.95 / 82.55 / 90.93`     | **`88.74 / 76.38 / 82.77 / 90.96`**     | **`88.65 / 76.25 / 82.65 / 90.90`**  |
| **Total**       | **159 files / 695 tests** | —                                | —                                   | **All passed, 0 warnings**              | **All ratcheted up**                 |

---

## 4. Quality, Bundle, Security & E2E Gate Results (Real Measurements)

| Gate                                   | Command                                    | Result                                                                                                                                                                                                                               |
| -------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Formatting                             | `pnpm format:check`                        | **PASS** — all matched files formatted                                                                                                                                                                                               |
| ESLint                                 | `pnpm lint`                                | **PASS** — 0 errors, 0 warnings (`--max-warnings 0`)                                                                                                                                                                                 |
| Custom ESLint rule fixtures            | `pnpm lint:rules`                          | **PASS** — `21/21` fixtures passed                                                                                                                                                                                                   |
| TypeScript                             | `pnpm typecheck`                           | **PASS** — `3/3` packages (`@noldg/api`, `@noldg/ui`, `@noldg/portal`)                                                                                                                                                               |
| Unit tests & ratcheted coverage        | `pnpm test`                                | **PASS** — `159` files / `695` tests, 0 warnings/stderr                                                                                                                                                                              |
| Security hosting headers               | `pnpm test:headers`                        | **PASS** — `6/6` tests passed                                                                                                                                                                                                        |
| Dead code / unused exports             | `pnpm knip`                                | **PASS** — 0 issues                                                                                                                                                                                                                  |
| Architecture boundaries                | `pnpm dependency-cruiser`                  | **PASS** — `887` modules / `2623` dependencies, 0 violations                                                                                                                                                                         |
| Production build                       | `pnpm build`                               | **PASS** — built in `1.46s` with production CSP origins                                                                                                                                                                              |
| Production bundle budgets              | `pnpm check:bundle-size`                   | **PASS** — Initial `/login` JS **`221.85 kB gzip`** (`+1.95 kB` vs `+2.00 kB` limit over `219.90 kB` baseline, well under `250 kB`); largest lazy route `catalog-teacher` `14.08 kB gzip`, `finance` `7.76 kB gzip` (all `<= 80 kB`) |
| Dev route / E2E bridge leak guard      | `pnpm check:no-dev-routes`                 | **PASS** — no dev UI gallery or E2E emitter markers in `dist/`                                                                                                                                                                       |
| Secret & unsafe HTML scan              | `git diff main..HEAD -- packages apps`     | **PASS** — `0` matches (`AKIA`, `sk_live_`, `BEGIN PRIVATE KEY`, `dangerouslySetInnerHTML`, `innerHTML`)                                                                                                                             |
| Negative proof 1 (failing assertion)   | Temporary `tmp-negative-assertion.spec.ts` | **PASS (failed as expected)** — exited with code `1`, deleted cleanly                                                                                                                                                                |
| Negative proof 2 (undeclared HTTP 418) | Temporary `tmp-negative-418.spec.ts`       | **PASS (failed as expected)** — rejected undeclared `GET /teapot-proof` (`418`), exited with code `1`, deleted cleanly                                                                                                               |

### 3 Consecutive Full Playwright E2E Runs (`58` tests each)

- **Run 1:** `58/58 passed` — **`216.75s`** (`3.61m`, Playwright reported `3.5m`)
- **Run 2:** `58/58 passed` — **`204.66s`** (`3.41m`, Playwright reported `3.3m`)
- **Run 3:** `58/58 passed` — **`206.76s`** (`3.45m`, Playwright reported `3.3m`)
- **Average wall-clock time:** **`209.39s` (`3.49 minutes`)** — comfortably below the 5-minute (`300s`) threshold, so E2E sharding is not required at this step.
- **Screenshots (gitignored in `docs/reports/screenshots/`):**
  - `f11-finance-en-1280.png`, `f11-finance-ar-rtl-1280.png`, `f11-finance-ar-375.png`
  - `f11-settings-en-1280.png`, `f11-audit-en-1280.png`, `f11-admins-en-1280.png`, `f11-teacher-earnings-en-1280.png`

---

## 5. Commit History (`git log --oneline main..HEAD`)

_(Prior to this report commit)_

```text
a448d2b test(e2e): use exact toast locators in F11 Playwright spec
d4f339d chore(portal): clean unused exports and reuse errors.forbidden to stay within initial bundle budget
efee040 test(portal): add F11 E2E suite, ratchet coverage thresholds, and add ADRs 027-028
51f0d4e feat(portal): add teacher earnings screen
67ef767 feat(portal): add super-admin audit log and admin accounts screens
be9e59e feat(portal): add super-admin platform settings screen
be2f8fd feat(portal): add super-admin finance dashboard, statement, and role gating
5fd4ff1 feat(ui): add accessible SVG LineChart, BarChart, DateRangeFields, and DetailBlock
03ef3ae feat(api): add F11 finance, settings, audit log, admin accounts, and teacher earnings
792e489 docs(api): add F11 finance, settings, audit, admins, and earnings contracts
```

---

## 6. Owner Actions Required Before Merging

1. Run dependency audits outside this environment: `pnpm audit:prod` and `pnpm audit:full`.
2. Review the branch `feat/f11-finance-settings` and screenshots under `docs/reports/screenshots/`.
3. Merge `feat/f11-finance-settings` into `main` when approved.
4. Share the updated backend handoff contracts (`docs/backend-handoff/README.md`, `docs/api-target-finance.md`, `docs/api-target-settings-audit.md`, `docs/contract-differences.md`) with the backend team.
