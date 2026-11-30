# Step F10 Verification Report — Dashboards, Teacher Students & Free Grants, and Star-Only Ratings

- **Branch:** `feat/f10-dashboards` (unmerged; awaiting owner review and merge into `main`)
- **Date:** 2026-11-30
- **Dependencies added:** None (`0` changes to `pnpm-lock.yaml`, `node_modules` untouched, no chart library)
- **`referencebackend/` status:** Strictly read-only (`0` files modified)
- **Committed screenshots:** `0` (all local visual verification captures live only under gitignored `docs/reports/screenshots/`)

---

## 1. Delivered Scope

1. **Housekeeping & Backend Handoff Index (B0):**
   - Lowered `apps/portal/scripts/bundle-size-baseline.json` from `225,029 B` (`225.03 kB gzip`) to **`219,898 B` (`219.90 kB gzip`)** in its own commit (`f74c07f`) to keep the `+2.00 kB` growth guard tight.
   - Created the ordered backend handoff index [docs/backend-handoff/README.md](../backend-handoff/README.md) listing all 13 target-contract documents (`docs/api-target-*.md` + `docs/contract-differences.md`), every capability flag that defaults to `false` in live mode (with `P0`/`P1`/`P2` priorities and blocking backend modules), a recommended 3-wave implementation order, and an explicit "What Could Not Be Determined" section.
2. **Target Contracts & `referencebackend/` Verification (B1):**
   - Wrote [docs/api-target-dashboards.md](../api-target-dashboards.md) and [docs/api-target-teacher-students.md](../api-target-teacher-students.md), and appended verified `referencebackend/` evidence to [docs/contract-differences.md](../contract-differences.md).
3. **API Contracts, Adapters, Capabilities, Endpoints & Mocks (B2 — `@noldg/api`):**
   - Added 6 capability flags in `packages/api/src/config/capabilities.ts`: `dashboardStudent`, `dashboardTeacher`, `dashboardAdmin`, `teacherStudents`, `teacherGrants` (`false` in live mode), and `ratingSubmit` (`true` in live mode via `PUT /api/ratings/teachers/:teacherId`).
   - Added strict Zod contracts (`contracts/dashboards.ts`, `contracts/teacher-students.ts`, optional `canRate` in `contracts/browse.ts`) rejecting forbidden fields (`missedLessons`, ledger balances, money on admin dashboard, student `email`/`phone`/`parentPhone` on teacher endpoints, and rating `comment`).
   - Added live/target adapters (`adapters/dashboards.ts`, `adapters/teacher-students.ts`) stripping `comment`, mapping HTTP `403` to `RATING_NOT_ALLOWED`, and mapping `PRODUCT_NOT_OWNED_BY_TEACHER`, `GRANT_ALREADY_EXISTS`, and `STUDENT_NOT_FOUND`.
   - Added stateful bilingual MSW fixtures and handlers wired into `orders.ts` (student & admin dashboards stay synchronized on order create/approve/reject) and `browse.ts` (dynamic `canRate`, `ratingAverage`, `ratingCount`, plus offline SVG placeholder for mock Cloudinary avatars).
4. **Shared UI Dashboard Primitives (B3 — `@noldg/ui`):**
   - Added `StatGrid`, `ProgressList`, and `AlertList` (exported from `@noldg/ui`, `100%` coverage across all four metrics, axe LTR/RTL and keyboard tests).
   - Fixed a mobile `Topbar` responsive overflow bug at `375px` where `Button`'s `inline-flex` overrode `hidden md:inline-flex` on the desktop logout button.
5. **Role Dashboards & Realtime Invalidation (B4 — `@noldg/portal`):**
   - Built lazy `StudentDashboardPage` (`/student`), `TeacherDashboardPage` (`/teacher`, moving teacher courses to `/teacher/courses`, with URL-backed `courseId` & `period` filters), and `AdminDashboardPage` (`/admin`, operational queue counters linking to filtered queues, today's activity, average review time formatted via `shared/time/time.ts`, and quick shortcuts).
   - Wired F9 `useNotificationsStream` to `invalidateDashboardsForNotification` (`shared/dashboards/dashboard-query-keys.ts`) so order, lesson, assessment, teacher-application, and device-request notifications refresh matching dashboards without cross-feature imports.
   - Removed obsolete `StudentHomePage.tsx` and `RoleLandingPage.tsx`.
6. **Teacher Students & Free Access Grants (B5 — `@noldg/portal`):**
   - Built lazy `/teacher/students` (`TeacherStudentsPage` with URL-backed search, course, and activity filters; strictly contact-free columns) and `/teacher/students/:studentId` (`TeacherStudentDetailPage` with course progress, quiz/exam/homework scores with this teacher only, purchases summary, and `TeacherGrantsCard`).
   - Built two-step confirmed `GrantAccessDialog` (`SearchField` + `RadioGroup` over the teacher's active products, required reason `>= 3` chars, `ConfirmDialog` confirmation step, localized error mapping for `GRANT_ALREADY_EXISTS`, `PRODUCT_NOT_OWNED_BY_TEACHER`, and `STUDENT_NOT_FOUND`).
7. **Star-Only Teacher Ratings (B6 — `@noldg/portal`):**
   - Added `TeacherRatingCard` to `TeacherDetailPage` (`/student/teachers/:teacherId`) using the accessible 1–5 `Stars` input with zero comment fields, ineligible notice when `canRate === false` or `RATING_NOT_ALLOWED`, hidden average (`New` badge) when `ratingAverage === null` (`< 3` ratings), and clean `ratingSubmit=false` fallback.
8. **ADRs & Documentation (B9):**
   - Wrote [ADR-025](../decisions/ADR-025-server-assembled-dashboards.md) and [ADR-026](../decisions/ADR-026-teacher-student-privacy.md), completed [docs/backend-handoff/README.md](../backend-handoff/README.md), and updated `CONTEXT.md` and `README.md`.

---

## 2. Coverage Ratchet (Start vs. End of F10)

All 151 test files (`663` unit/component tests) passed with **zero `stderr` output and zero console warnings**.

| Package         | Test Files |   Tests | Start Thresholds (S / B / F / L) | Start Measured (S / B / F / L)  | End Measured (S / B / F / L)        | Ratcheted Thresholds (S / B / F / L) |
| --------------- | ---------: | ------: | -------------------------------- | ------------------------------- | ----------------------------------- | ------------------------------------ |
| `@noldg/ui`     |         24 |      98 | `100 / 100 / 100 / 100`          | `100.00 / 100.00 / 100 / 100`   | **`100.00 / 100.00 / 100 / 100`**   | **`100 / 100 / 100 / 100`**          |
| `@noldg/api`    |         54 |     274 | `94.45 / 83.95 / 99.20 / 96.65`  | `94.53 / 84.03 / 99.23 / 96.72` | **`94.72 / 84.20 / 99.29 / 96.81`** | **`94.60 / 84.10 / 99.25 / 96.75`**  |
| `@noldg/portal` |         73 |     291 | `88.25 / 75.15 / 81.75 / 90.65`  | `88.38 / 75.29 / 81.90 / 90.76` | **`88.65 / 75.95 / 82.55 / 90.93`** | **`88.55 / 75.80 / 82.40 / 90.85`**  |
| **Total**       |    **151** | **663** | —                                | —                               | All thresholds exceeded             | Strictly ratcheted up                |

---

## 3. Production Build & Lowered Bundle Budget Verification

Built with `VITE_API_ORIGIN=https://api.example.test`, `VITE_UPLOAD_ORIGINS=https://uploads.example.test`, `VITE_IMAGE_ORIGINS=https://res.cloudinary.com`, and `VITE_MEDIA_ORIGINS=https://res.cloudinary.com` (`1.41s` Vite production build):

| Metric                                   | Measured Value        | Budget / Limit                        | Result |
| ---------------------------------------- | --------------------- | ------------------------------------- | ------ |
| Portal entry chunk                       | `1.57 kB gzip`        | —                                     | PASS   |
| Main app chunk (`startPortal`)           | `72.27 kB gzip`       | —                                     | PASS   |
| Total initial `/login` JavaScript        | **`220.54 kB gzip`**  | `<= 250.00 kB gzip`                   | PASS   |
| Initial-route growth vs lowered baseline | **`+0.64 kB gzip`**   | `<= +2.00 kB` over `219.90 kB`        | PASS   |
| `dashboards` lazy feature chunk          | `6.49 kB gzip`        | `<= 80.00 kB gzip`                    | PASS   |
| `teacher-students` lazy feature chunk    | `5.01 kB gzip`        | `<= 80.00 kB gzip`                    | PASS   |
| Largest lazy route (`catalog-teacher`)   | `14.07 kB gzip`       | `<= 80.00 kB gzip`                    | PASS   |
| Dev-only routes / E2E bridge check       | `0` markers in `dist` | Must be absent from production output | PASS   |

---

## 4. Verification Gates Summary

| Gate                              | Command                                                              | Real Result                                                       |
| --------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Formatting                        | `pnpm format:check`                                                  | PASS (`All matched files use Prettier code style!`)               |
| ESLint (strict)                   | `pnpm lint` (`--max-warnings 0`)                                     | PASS (`0` errors, `0` warnings)                                   |
| Custom ESLint rules               | `pnpm lint:rules`                                                    | PASS (`21/21` rule fixtures passed)                               |
| TypeScript typecheck              | `pnpm typecheck`                                                     | PASS (`3/3` packages: `@noldg/ui`, `@noldg/api`, `@noldg/portal`) |
| Unit & component tests + coverage | `pnpm test`                                                          | PASS (`151` files / `663` tests, `0` warnings, ratcheted up)      |
| Security headers tests            | `pnpm test:headers`                                                  | PASS (`6/6` tests passed)                                         |
| Unused files / exports / deps     | `pnpm knip`                                                          | PASS (`0` issues)                                                 |
| Architectural boundaries          | `pnpm dependency-cruiser`                                            | PASS (`0` violations across `823` modules, `2,372` dependencies)  |
| Production build & bundle check   | `pnpm build && pnpm check:bundle-size && pnpm check:no-dev-routes`   | PASS (`220.54 kB` initial JS, `+0.64 kB` growth, `0` dev markers) |
| Secret scan on `main..HEAD` diff  | Regex scan for AWS/Google/GitHub/OpenAI keys and private key headers | PASS (`0` matches)                                                |
| Security audits                   | `pnpm audit:prod` & `pnpm audit:full`                                | **Not run** (owner-run per Common Rules v2)                       |

---

## 5. Full Playwright E2E Runs (3 Consecutive) & Negative Proofs

### 5.1 Three Consecutive Full E2E Runs (`pnpm test:e2e`, 54 tests)

| Run   | Passed / Total | Playwright Duration | Wall-Clock Time | Exit Code |
| ----- | -------------- | ------------------- | --------------- | --------: |
| Run 1 | `54 / 54`      | `3.1m`              | `195.31s`       |       `0` |
| Run 2 | `54 / 54`      | `3.1m`              | `195.47s`       |       `0` |
| Run 3 | `54 / 54`      | `3.1m`              | `196.26s`       |       `0` |

- **5-Minute Wall-Clock Threshold Assessment (B0):** Full suite wall-clock averaged **`195.68s` (`3m 16s`)**, leaving **~104 seconds of headroom below the 5-minute (`300s`) threshold**. Sharding is therefore **not** required after F10. If later steps push wall-clock past `300s`, a safe sharding plan without breaking MSW worker isolation is running two independent CI jobs with `--shard=1/2` and `--shard=2/2`, each launching its own `run-e2e.mjs` preview server on a distinct port (`4174` / `4175`) with `workers: 1` per shard.
- **Visual Review (`docs/reports/screenshots/`, gitignored):** Captured and visually inspected `f10-student-dashboard-en-1280.png`, `f10-teacher-dashboard-en-1280.png`, `f10-admin-dashboard-en-1280.png`, `f10-teacher-student-detail-en-1280.png`, `f10-student-dashboard-ar-375.png`, and `f10-teacher-students-ar-375.png`. Zero horizontal overflow (`scrollWidth <= clientWidth + 1`) verified in Arabic RTL and English LTR at `375px`.

### 5.2 Mandatory Negative Proofs (Executed & Cleaned Up)

| Proof | Temporary Spec                       | Failure Mechanism Verified                                                         | Exit Code | Cleanup |
| ----- | ------------------------------------ | ---------------------------------------------------------------------------------- | --------: | ------- |
| 1     | `e2e/tmp-negative-assertion.spec.ts` | Failing assertion (`expect(1).toBe(2)`) fails the Playwright harness               |       `1` | Deleted |
| 2     | `e2e/tmp-negative-418.spec.ts`       | Undeclared HTTP `418` response on `/api/negative-proof-418` fails `fixtures.ts:96` |       `1` | Deleted |

---

## 6. Live-Mode Capability Limits & Verified Backend Gaps

| Capability Flag    | Live Default | Verified `referencebackend/` Status & Frontend Behavior                                                                                                                                                                                                                                            |
| ------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ratingSubmit`     | **`true`**   | Live adapter calls `PUT /api/ratings/teachers/:teacherId` with `{ stars }` only, strips `comment`, maps `403` to `RATING_NOT_ALLOWED`, and returns `null` for `rating/me`. Backend still needs to remove `comment`, add `canRate`, `GET /teachers/:id/rating/me`, and return `RATING_NOT_ALLOWED`. |
| `teacherRatings`   | **`true`**   | `GET /api/teachers/:teacherId` already returns `ratingCount` and `ratingAverage` (`null` until `>= 3` ratings).                                                                                                                                                                                    |
| `dashboardStudent` | **`false`**  | No `/api/dashboard/student` route exists; shows calm unavailable notice with `Find teachers` and `My lessons` shortcuts.                                                                                                                                                                           |
| `dashboardTeacher` | **`false`**  | No `/api/dashboard/teacher` route exists; shows calm unavailable notice with `Open my courses` and `Question bank` shortcuts.                                                                                                                                                                      |
| `dashboardAdmin`   | **`false`**  | No `/api/dashboard/admin` route exists; shows calm unavailable notice with full admin quick-shortcut links.                                                                                                                                                                                        |
| `teacherStudents`  | **`false`**  | No `/api/teacher/students*` routes exist; strict Zod schemas reject any `email`/`phone`/`parentPhone` leak.                                                                                                                                                                                        |
| `teacherGrants`    | **`false`**  | Existing `/api/entitlements/grants` is restricted to `[ADMIN, SUPER_ADMIN]`, uses `source: "complimentary"`, lacks target error codes, and `getEntitlements` leaks `student.email`.                                                                                                                |

---

## 7. Commit Log on `feat/f10-dashboards` (Before This Report Commit)

```text
1e9fe07 docs: update CONTEXT and README with F10 dashboards, students, and ratings
1f0f2f2 test(e2e): disambiguate sidebar Device requests link on admin dashboard
f0057f0 test(e2e): disambiguate sidebar Students link on admin dashboard
fd3552c test(api): move mock Cloudinary avatar fetch check into http tests
c4667f1 docs: add ADR-025, ADR-026, and complete F10 backend handoff index
37b7ac9 test(coverage): ratchet coverage thresholds for F10 and silence test act warning
b5ced22 test(e2e): add F10 dashboards, teacher students, grants, and ratings suite
2a49239 fix(portal): prevent mobile topbar overflow and serve mock avatars offline
94da32f feat(portal): add star-only teacher rating workflow on teacher detail page
3535708 feat(portal): add teacher students list, progress detail, and free access grants
451c9ca feat(portal): add student, teacher, and admin dashboards with notification invalidation
710ced8 feat(ui): export StatGrid, ProgressList, and AlertList from package entry
dbd34af fix(ui): satisfy exactOptionalPropertyTypes in AlertList
ac879ad feat(ui): add StatGrid, ProgressList, and AlertList dashboard primitives
4080607 feat(api): add F10 dashboards, teacher students, grants, and star-only ratings
9ce4452 docs(api): add F10 dashboards, teacher students, and ratings target contracts
eb0364d docs(handoff): add ordered backend handoff index and live capability matrix
f74c07f chore(portal): lower initial-route bundle baseline to 219.90 kB gzip
```

---

## 8. Owner Actions Before Merge

1. Run `pnpm audit:prod` and `pnpm audit:full` outside this environment.
2. Share [docs/backend-handoff/README.md](../backend-handoff/README.md), [docs/api-target-dashboards.md](../api-target-dashboards.md), [docs/api-target-teacher-students.md](../api-target-teacher-students.md), and [docs/contract-differences.md](../contract-differences.md) with the backend developer.
3. Review `feat/f10-dashboards` and merge into `main` when approved.
