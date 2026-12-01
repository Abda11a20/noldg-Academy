# Environment Variable Reference (`VITE_*`)

> **Security rule:** Every `VITE_*` variable is **public** and statically replaced into the browser bundle or static `_headers` file at build time. Never place secrets, private keys, database URLs, or `SENTRY_AUTH_TOKEN` in any `VITE_*` variable.

---

## 1. Core Hosting, Transport, Auth, Demo, and Observability Variables

| Variable                    | Purpose                                                                                                                                                    | Dev                      | Production                                                | Demo (`build:demo`)        | Default / Example                                                                                  | Consumer(s)                                                                                                                                                                                                                                                                                                                              |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_MODE`             | Selects `"mock"` (in-browser MSW fixtures) or `"live"` (real backend HTTP).                                                                                | Optional (`mock`)        | Optional (defaults to `live`)                             | Forced `mock`              | `mock` / `live`                                                                                    | `packages/api/src/mocks/mode.ts`, `apps/portal/src/startPortal.tsx`                                                                                                                                                                                                                                                                      |
| `VITE_API_BASE_URL`         | Full API base URL (or same-origin relative path like `/api` expanded against `window.location.origin`).                                                    | Optional                 | Recommended                                               | Forced `/api`              | `https://api.example.test/api` (fallback: `${VITE_API_ORIGIN}/api` or `http://localhost:3000/api`) | `packages/api/src/constants/http.ts`                                                                                                                                                                                                                                                                                                     |
| `VITE_API_ORIGIN`           | Public API origin without path/query; added to CSP `connect-src` and used as `VITE_API_BASE_URL` fallback.                                                 | Optional                 | **Required (build fails without it)**                     | Stripped                   | `https://api.example.test`                                                                         | `apps/portal/scripts/generate-headers.mjs`, `packages/api/src/constants/http.ts`                                                                                                                                                                                                                                                         |
| `VITE_UPLOAD_ORIGINS`       | Comma-separated HTTPS direct-upload origins added to CSP `connect-src` and `media-src`.                                                                    | Optional                 | **Required (build fails without it)**                     | Stripped                   | `https://api.cloudinary.com`                                                                       | `apps/portal/scripts/generate-headers.mjs`                                                                                                                                                                                                                                                                                               |
| `VITE_IMAGE_ORIGINS`        | Comma-separated HTTPS remote image origins (no wildcards) added to CSP `img-src`.                                                                          | Optional                 | **Required (build fails without it)**                     | Stripped                   | `https://res.cloudinary.com`                                                                       | `apps/portal/scripts/generate-headers.mjs`                                                                                                                                                                                                                                                                                               |
| `VITE_MEDIA_ORIGINS`        | Optional comma-separated HTTPS media playback origins merged into CSP `media-src`.                                                                         | Optional                 | Optional                                                  | Stripped                   | `https://res.cloudinary.com`                                                                       | `apps/portal/scripts/generate-headers.mjs`                                                                                                                                                                                                                                                                                               |
| `VITE_AUTH_STORAGE`         | Access-token storage mode: `"memory"` (target) or `"session"` (temporary compatibility fallback).                                                          | Optional (`memory`)      | Optional (`memory`)                                       | Optional (`memory`)        | `memory` / `session`                                                                               | `packages/api/src/auth/token-store.ts`                                                                                                                                                                                                                                                                                                   |
| `VITE_AUTH_HEADER_STRATEGY` | Auth header format: `"target"` (`Authorization: Bearer`) or `"legacy"` (`token` header).                                                                   | Optional (`target`)      | Optional (`target`; set `legacy` only for legacy backend) | Optional (`target`)        | `target` / `legacy`                                                                                | `packages/api/src/auth/header-strategy.ts`                                                                                                                                                                                                                                                                                               |
| `VITE_DEMO_MODE`            | Enables demo banner, role quick-login buttons, `noindex` meta/header, and strips external CSP origins.                                                     | Off (`false`)            | **Forbidden**                                             | Forced `true`              | `false` / `true`                                                                                   | `apps/portal/vite.config.ts`, `apps/portal/scripts/build-demo.mjs`, `apps/portal/scripts/generate-headers.mjs`, `apps/portal/src/startPortal.tsx`, `apps/portal/src/app/Providers.tsx`, `apps/portal/src/features/auth/pages/LoginPage.tsx`, `apps/portal/src/shared/observability/error-reporting.ts`, `packages/api/src/mocks/mode.ts` |
| `VITE_E2E_MOCKS`            | Retains `mockServiceWorker.js` and enables browser MSW outside `DEV` (used by E2E and demo builds).                                                        | Off                      | **Forbidden**                                             | Forced `true`              | `false` / `true`                                                                                   | `apps/portal/vite.config.ts`, `apps/portal/scripts/run-e2e.mjs`, `apps/portal/scripts/build-demo.mjs`, `apps/portal/src/startPortal.tsx`, `apps/portal/src/shared/observability/error-reporting.ts`, `packages/api/src/mocks/mode.ts`                                                                                                    |
| `VITE_INCLUDE_UI_GALLERY`   | Exposes `/__ui` component gallery route (E2E/dev only; checked absent from production by `check:no-dev-routes`).                                           | Off (`DEV` auto-enables) | **Forbidden**                                             | Stripped                   | `false` / `true`                                                                                   | `apps/portal/src/app/router.tsx`, `apps/portal/scripts/run-e2e.mjs`                                                                                                                                                                                                                                                                      |
| `VITE_SENTRY_DSN`           | Public Sentry HTTPS DSN. When set (and not demo/E2E/test), enables lazy post-render crash reporting and adds its HTTPS ingest origin to CSP `connect-src`. | Optional (empty = off)   | Optional (empty = off)                                    | Stripped (always disabled) | `https://<key>@o<org>.ingest.us.sentry.io/<id>`                                                    | `apps/portal/src/shared/observability/error-reporting.ts`, `apps/portal/scripts/generate-headers.mjs`                                                                                                                                                                                                                                    |
| `VITE_APP_RELEASE`          | Public release/build tag attached to Sentry events (e.g. Git SHA or semver).                                                                               | Optional                 | Optional                                                  | Unused                     | `noldg-portal@1.0.0`                                                                               | `apps/portal/src/shared/observability/error-reporting.ts`                                                                                                                                                                                                                                                                                |
| `VITE_APP_ENV`              | Public environment label attached to Sentry events.                                                                                                        | Optional (`development`) | Optional (`production`)                                   | Unused                     | `production` / `staging`                                                                           | `apps/portal/src/shared/observability/error-reporting.ts`                                                                                                                                                                                                                                                                                |

---

## 2. Backend Capability Override Flags (`packages/api/src/config/capabilities.ts`)

All capability flags are **optional** (`"true"` or `"false"`) in Dev, Production, and Demo. They are consumed exclusively by `packages/api/src/config/capabilities.ts` so screens degrade cleanly while backend endpoints migrate from the current reference backend to the target contracts in `docs/api-target-*.md`.

- **`modeDefault`** means `true` when `VITE_API_MODE=mock` and `false` when `VITE_API_MODE=live`.
- **`true` default** means verified working in both mock mode and the current live backend.

### Auth & Administration

| Variable                               | Capability Key             | Default       | Purpose                                            |
| -------------------------------------- | -------------------------- | ------------- | -------------------------------------------------- |
| `VITE_AUTH_CAP_EMAIL_OTP`              | `emailOtp`                 | `modeDefault` | Email OTP verification and resend endpoints        |
| `VITE_AUTH_CAP_REFRESH_COOKIE`         | `refreshCookie`            | `modeDefault` | Cookie-based `/auth/refresh` bootstrap and renewal |
| `VITE_AUTH_CAP_STUDENT_PROFILE_FIELDS` | `studentProfileFields`     | `true`        | Student profile fields on registration/account     |
| `VITE_AUTH_CAP_PUBLIC_CATALOG`         | `publicCatalog`            | `true`        | Public academic systems/tracks/subjects catalog    |
| `VITE_AUTH_CAP_DEVICE_CHANGE_REQUEST`  | `deviceChangeRequest`      | `modeDefault` | Student device-change request submission           |
| `VITE_ADMIN_ACADEMIC_ACCESS`           | `adminAcademicAccess`      | `true`        | Admin academic tracks/subjects read access         |
| `VITE_ADMIN_ACADEMIC_ADMIN_WRITES`     | `adminAcademicAdminWrites` | `true`        | Admin academic tracks/subjects write access        |
| `VITE_TEACHER_APPLICATIONS_API`        | `teacherApplicationsApi`   | `true`        | Teacher applications review & resubmission API     |
| `VITE_ADMIN_SEARCH_PAGINATION`         | `adminSearchAndPagination` | `true`        | Server pagination and search on admin tables       |

### Catalog, Browse, Orders & Learning

| Variable                               | Capability Key            | Default       | Purpose                                          |
| -------------------------------------- | ------------------------- | ------------- | ------------------------------------------------ |
| `VITE_CATALOG_CAP_BUNDLE_LESSONS`      | `bundleLessons`           | `modeDefault` | Bundle/package lesson membership management      |
| `VITE_CATALOG_CAP_LIVE_LESSONS`        | `liveLessons`             | `false`       | Live-lesson scheduling controls (reserved)       |
| `VITE_CATALOG_CAP_LESSON_WINDOW_RULES` | `lessonWindowRules`       | `true`        | Lesson availability window rules                 |
| `VITE_CATALOG_CAP_LESSON_DRAFTS`       | `lessonDrafts`            | `true`        | Lesson draft/publish lifecycle                   |
| `VITE_CATALOG_CAP_VIDEO_PROCESSING`    | `lessonVideoProcessing`   | `modeDefault` | Async video processing status polling            |
| `VITE_BROWSE_TRACK_FILTER`             | `studentTrackFilter`      | `modeDefault` | Track-filtered student teacher browse            |
| `VITE_BROWSE_TEACHER_RATINGS`          | `teacherRatings`          | `true`        | Teacher star rating summary display              |
| `VITE_BROWSE_STARTING_PRICE`           | `teacherStartingPrice`    | `modeDefault` | Server-computed teacher starting price           |
| `VITE_BROWSE_LESSON_AVAILABILITY`      | `lessonAvailabilityField` | `true`        | Server-computed lesson availability badge        |
| `VITE_BROWSE_TEACHER_COURSES`          | `teacherBrowseCourses`    | `modeDefault` | Student teacher detail course previews           |
| `VITE_BROWSE_TEACHER_FILTERS`          | `teacherBrowseFilters`    | `modeDefault` | Advanced browse filters (subject/search/sort)    |
| `VITE_ORDER_CAP_NUMBER`                | `orderNumber`             | `true`        | Display server-issued order numbers (`ORD-*`)    |
| `VITE_ORDER_CAP_EXPIRY`                | `orderExpiry`             | `modeDefault` | Order expiry countdown & expiring-soon filter    |
| `VITE_ORDER_CAP_SENDER_REF`            | `orderSenderRef`          | `true`        | Transfer sender phone/reference input            |
| `VITE_ORDER_CAP_SINGLE_STEP`           | `singleStepOrder`         | `true`        | Single-step order + transfer submission          |
| `VITE_ORDER_CAP_MANUAL`                | `manualOrder`             | `modeDefault` | Admin manual order creation                      |
| `VITE_ORDER_CAP_PUBLIC_SETTINGS`       | `publicSettings`          | `true`        | Public transfer instructions & WhatsApp settings |
| `VITE_ORDER_CAP_IDEMPOTENCY`           | `idempotencyKey`          | `true`        | `Idempotency-Key` header on order creation       |
| `VITE_ORDER_CAP_ADMIN_FILTERS`         | `orderAdminFilters`       | `modeDefault` | Admin order filters (teacher/date/expiring)      |
| `VITE_ORDER_CAP_CANCELLATION`          | `orderCancellation`       | `true`        | Student open-order cancellation                  |
| `VITE_LEARNING_MY_LESSONS`             | `myLessonsList`           | `true`        | Student `/me/lessons` list endpoint              |
| `VITE_LEARNING_STUDENT_DETAIL`         | `studentLessonDetail`     | `true`        | Student lesson detail endpoint                   |
| `VITE_LEARNING_PROGRESS`               | `lessonProgressApi`       | `true`        | Lesson watch progress persistence                |
| `VITE_LEARNING_STREAMING`              | `streamingDelivery`       | `false`       | HLS streaming playback source (reserved)         |
| `VITE_LEARNING_WATERMARK`              | `playbackWatermark`       | `true`        | Playback watermark overlay metadata              |
| `VITE_LEARNING_ATTACHMENTS`            | `attachmentDownload`      | `modeDefault` | Dedicated lesson attachment download tickets     |
| `VITE_LEARNING_PLAYBACK`               | `playbackSessionApi`      | `true`        | Playback session start/heartbeat/close lifecycle |

### Assessments, Attempts, Notifications, Account, Dashboards & Finance

| Variable                            | Capability Key            | Default       | Purpose                                                      |
| ----------------------------------- | ------------------------- | ------------- | ------------------------------------------------------------ |
| `VITE_ASSESSMENT_QUESTION_IMAGES`   | `questionImages`          | `modeDefault` | Image attachment on MCQ questions                            |
| `VITE_ASSESSMENT_QUESTION_ARCHIVE`  | `questionArchive`         | `modeDefault` | Question archive/restore actions                             |
| `VITE_ASSESSMENT_QUESTION_METADATA` | `questionMetadata`        | `modeDefault` | Question subject/track/difficulty metadata                   |
| `VITE_ASSESSMENT_QUESTION_FILTERS`  | `questionBankFilters`     | `modeDefault` | Question bank URL filters                                    |
| `VITE_ASSESSMENT_TARGETING`         | `assessmentTargeting`     | `modeDefault` | Selected-student assessment audience targeting               |
| `VITE_ASSESSMENT_RANDOM_POOL`       | `assessmentRandomPool`    | `modeDefault` | Random question pool selection                               |
| `VITE_ASSESSMENT_SHUFFLE`           | `assessmentShuffle`       | `modeDefault` | Question/option shuffling flag                               |
| `VITE_ASSESSMENT_RESULTS`           | `assessmentResultsApi`    | `modeDefault` | Teacher assessment results & frozen attempts                 |
| `VITE_ASSESSMENT_QUIZ_THRESHOLD`    | `quizThresholdSetting`    | `modeDefault` | Editable lesson quiz watch-percentage threshold              |
| `VITE_ASSESSMENT_MCQ_ONLY`          | `mcqOnly`                 | `modeDefault` | Target MCQ-only authoring validation                         |
| `VITE_ATTEMPT_STUDENT_LIST`         | `studentAssessmentList`   | `modeDefault` | Student `/me/assessments` tabbed list                        |
| `VITE_ATTEMPT_TAB_LEAVES`           | `attemptTabLeaves`        | `modeDefault` | Tab-leave counting & auto-submit enforcement                 |
| `VITE_ATTEMPT_RESULTS_VISIBILITY`   | `resultsVisibility`       | `modeDefault` | Server `resultsVisible` / `resultsAvailableAt` gating        |
| `VITE_ATTEMPT_DEADLINE_FIELD`       | `attemptDeadlineField`    | `true`        | Server attempt deadline timestamp                            |
| `VITE_ATTEMPT_QUIZ_UNLOCK_STATE`    | `quizUnlockState`         | `true`        | Lesson quiz unlock state & `QUIZ_NOT_UNLOCKED`               |
| `VITE_ATTEMPT_ME_LIST`              | `meAttemptsList`          | `modeDefault` | Student `/me/attempts` results history                       |
| `VITE_NOTIF_CAP_SSE`                | `notificationsSse`        | `modeDefault` | Fetch-stream SSE notifications with `Last-Event-ID`          |
| `VITE_NOTIF_CAP_UNREAD_COUNT`       | `notificationUnreadCount` | `true`        | Unread notifications counter badge                           |
| `VITE_NOTIF_CAP_DATA`               | `notificationData`        | `modeDefault` | Structured notification deep-link payload                    |
| `VITE_ACCOUNT_CAP_PROFILE_UPDATE`   | `profileUpdate`           | `true`        | Account profile update (`PATCH /auth/me`)                    |
| `VITE_ACCOUNT_CAP_CHANGE_PASSWORD`  | `changePassword`          | `modeDefault` | Authenticated password change (`POST /auth/change-password`) |
| `VITE_ACCOUNT_CAP_TEACHER_PROFILE`  | `teacherProfileUpdate`    | `true`        | Teacher bio/photo profile update                             |
| `VITE_ACCOUNT_CAP_DEVICES_ME`       | `devicesMe`               | `true`        | Student registered devices list                              |
| `VITE_ADMIN_CAP_DEVICE_REQUESTS`    | `adminDeviceRequests`     | `modeDefault` | Admin device-change requests queue                           |
| `VITE_ADMIN_CAP_STUDENTS`           | `adminStudents`           | `modeDefault` | Admin students list & detail management                      |
| `VITE_ADMIN_CAP_DEVICE_REVOKE`      | `deviceRevoke`            | `modeDefault` | Admin student device revocation                              |
| `VITE_DASHBOARD_CAP_STUDENT`        | `dashboardStudent`        | `modeDefault` | Server-assembled student dashboard                           |
| `VITE_DASHBOARD_CAP_TEACHER`        | `dashboardTeacher`        | `modeDefault` | Server-assembled teacher dashboard                           |
| `VITE_DASHBOARD_CAP_ADMIN`          | `dashboardAdmin`          | `modeDefault` | Server-assembled admin dashboard                             |
| `VITE_TEACHER_CAP_STUDENTS`         | `teacherStudents`         | `modeDefault` | Contact-free teacher students list & detail                  |
| `VITE_TEACHER_CAP_GRANTS`           | `teacherGrants`           | `modeDefault` | Teacher complimentary access grants                          |
| `VITE_RATING_CAP_SUBMIT`            | `ratingSubmit`            | `true`        | Student star-only teacher rating submission                  |
| `VITE_FINANCE_CAP_SUMMARY`          | `financeSummary`          | `modeDefault` | Super-admin finance KPI summary                              |
| `VITE_FINANCE_CAP_SERIES`           | `financeSeries`           | `modeDefault` | Super-admin daily sales/registrations time series            |
| `VITE_FINANCE_CAP_BREAKDOWN`        | `financeBreakdown`        | `modeDefault` | Super-admin finance teacher/system breakdowns                |
| `VITE_FINANCE_CAP_LEDGER`           | `financeLedger`           | `modeDefault` | Super-admin append-only finance ledger                       |
| `VITE_ADMIN_CAP_SETTINGS`           | `adminSettings`           | `modeDefault` | Super-admin typed platform settings                          |
| `VITE_ADMIN_CAP_AUDIT_LOG`          | `auditLog`                | `modeDefault` | Super-admin append-only audit log                            |
| `VITE_ADMIN_CAP_ACCOUNTS`           | `adminAccounts`           | `modeDefault` | Super-admin admin accounts management                        |
| `VITE_TEACHER_CAP_EARNINGS`         | `teacherEarnings`         | `modeDefault` | Teacher per-sale earnings breakdown                          |
