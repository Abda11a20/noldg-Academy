# Frontend Security Hardening Summary (`FE-01` – `FE-19`)

Read-only summary of the merged frontend hardening commits:

- `28f4a16` — `fix(portal,api,ui): harden Batch 1 security, auth, player, and dev gallery i18n (FE-01..FE-09)`
- `8314238` — `fix(portal,api,ui): harden CSP/HSTS, uploads, orders, query retries, and UI a11y/RTL (FE-10..FE-16)`
- `cfdc13f` — `refactor(portal,api,config): enforce feature boundaries and guardrails (FE-17..FE-19)`

> **Note on individual item numbering:** The commit titles group items as `FE-01..FE-09`, `FE-10..FE-16`, and `FE-17..FE-19`, and neither commit bodies nor inline comments preserve a 1-to-1 mapping from each individual `FE-XX` identifier to a single change. The grouping below therefore organizes every verified change directly from the commit diffs by area and cites the source commit(s) and protecting lint fixtures/tests.

---

## 1. Auth, Session Lifecycle, and Navigation Safety (`28f4a16`)

- **Role-scoped post-login redirect (`returnTo`):** Added `resolvePostLoginDestination` in `apps/portal/src/features/auth/utils/routing.ts` (with `sanitizeReturnTo` + `matchesRolePath`) so post-login redirects reject paths outside the authenticated user's role prefix (`student`, `teacher`, `admin`), while suspended or pending-teacher accounts are forced to their status routes.
- **Session race protection and refresh-cookie bootstrap:** Added monotonic `sessionGeneration` checks (`publishIfCurrent`), refresh-cookie attempt on cold boot (`apiMode === "live" && capabilities.refreshCookie`), and `shouldClearSession` (clearing session on `401`, `404`, and `403 ACCOUNT_SUSPENDED`, while preserving tokens on transient errors) in `apps/portal/src/shared/auth/auth-store.ts`.
- **Production default API mode:** Hardened `packages/api/src/mocks/mode.ts` so production builds default to `"live"` unless `VITE_E2E_MOCKS === "true"`.
- **Link protocol and blank-target hardening:** Added `packages/ui/src/components/typography/link-security.ts` (`assertSafeLinkTarget` rejecting `javascript:`, `data:`, `vbscript:` and `resolveSafeLinkRel` enforcing `noopener noreferrer` on `target="_blank"`) wired into `Link` and `ButtonLink`.
- **Hardened auth/endpoint contracts and error mapping:** Tightened `packages/api/src/contracts/auth.ts`, `common.ts`, `adapters/auth/errors.ts`, `constants/http.ts`, `endpoints/auth/index.ts`, and `apps/portal/src/features/auth/utils/translate-field-error.ts`.
- **Protected by:**
  - Tests: `apps/portal/src/shared/auth/auth-store.test.tsx`, `apps/portal/src/features/auth/schemas/forms.test.ts`, `packages/api/src/endpoints/auth/live.test.ts`, `packages/api/src/http/client.test.ts`, `packages/ui/src/f1a-buttons-icons.test.tsx`.
  - Lint rules & fixtures: `noldg/no-web-storage-outside-token-store` (`web-storage.tsx`), `noldg/no-native-ui-elements` (`native-element.tsx`, `features/alpha/native-anchor.tsx`).

---

## 2. CSP, HSTS, and Static Hosting Headers (`8314238`)

- **Strict HTTPS origin parsing & `VITE_MEDIA_ORIGINS`:** Refactored `apps/portal/scripts/generate-headers.mjs` to validate `VITE_UPLOAD_ORIGINS`, `VITE_IMAGE_ORIGINS` (subsequently rejecting wildcard hosts), and optional `VITE_MEDIA_ORIGINS` strictly as HTTPS origins without paths/queries, merging media playback origins into `media-src`.
- **HSTS header:** Added `Strict-Transport-Security: max-age=31536000; includeSubDomains` alongside restrictive `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, and `Permissions-Policy`.
- **Environment typing & documentation:** Updated `apps/portal/src/env.d.ts`, `.env.example`, `.github/workflows/ci.yml`, and `docs/security.md`.
- **Protected by:**
  - Tests: `apps/portal/scripts/generate-headers.test.mjs` (`pnpm test:headers`).

---

## 3. Direct File Uploads (`8314238`, `cfdc13f`)

- **Expired upload ticket detection & validation:** Updated `packages/api/src/uploads/uploadFile.ts` to detect `400`/`410` stale/expired/timestamp responses from direct upload providers for safe single-ticket refresh, and tightened client-side file validation in `apps/portal/src/features/catalog-teacher/validate-video-file.ts`, `hooks/useAttachmentUploads.ts`, `hooks/useLessonEditorPageState.ts`, and `features/auth/constants.ts`.
- **Isolated XHR/upload boundary (`cfdc13f`):** Whitelisted `packages/api/src/uploads/` alongside `http/` and `realtime/` in `noldg/no-network-outside-http` while blocking `XMLHttpRequest` and `navigator.sendBeacon` everywhere else.
- **Protected by:**
  - Tests: `packages/api/src/http/upload-file.test.ts`, `apps/portal/src/features/catalog-teacher/validate-video-file.test.ts`, `apps/portal/src/features/catalog-teacher/hooks/useAttachmentUploads.test.tsx`.
  - Lint rules & fixtures: `noldg/no-network-outside-http` (`network-api.tsx`, `network-xhr.tsx`, `network-beacon.tsx`).

---

## 4. Orders, Query Cache Scoping, and WhatsApp Normalization (`8314238`, `cfdc13f`)

- **Role-scoped order detail cache keys:** Updated `apps/portal/src/features/orders/orders-query-keys.ts` and `hooks/useOrders.ts` so student and admin order detail queries use separate cache scopes (`"student"` vs. `"admin"`), preventing cross-role cache pollution.
- **Egyptian WhatsApp normalization:** Hardened `apps/portal/src/shared/whatsapp/whatsapp.ts` to normalize `0020`, `20`, leading `0`, and Arabic digits before building WhatsApp links; extracted `features/orders/utils/order-whatsapp.ts` in `cfdc13f`.
- **Checkout decomposition (`cfdc13f`):** Split `CheckoutForm` and moved order subcomponents cleanly under `features/orders/components/`.
- **Protected by:**
  - Tests: `apps/portal/src/shared/whatsapp/whatsapp.test.ts`, `apps/portal/src/features/orders/pages/OrderPages.test.tsx`.

---

## 5. TanStack Query Retries and Error Boundaries (`8314238`)

- **No retry on client/unsupported errors:** Configured `shouldRetryQuery` in `apps/portal/src/app/Providers.tsx` with a 30s `staleTime` and maximum 1 retry, explicitly disabling retries for `4xx` and `501` `AppError` responses.
- **Resilient route & root error pages:** Hardened `apps/portal/src/app/ErrorBoundary.tsx`, `apps/portal/src/pages/RouteErrorPage.tsx`, and `apps/portal/src/pages/NotFoundPage.tsx`.
- **Protected by:**
  - Tests: Covered indirectly by portal MSW page tests and E2E suites; no dedicated unit test file for `Providers.tsx` could be identified in the commit diffs.

---

## 6. Video Player and Playback Heartbeat (`28f4a16`, `cfdc13f`)

- **Safe playback & fullscreen promises:** Wrapped `media.play()`, `requestFullscreen()`, and `exitFullscreen()` in `Promise.resolve(...).catch(() => undefined)` in `packages/ui/src/components/player/VideoPlayer.tsx`, clamped `startPositionSeconds` to `[0, duration]`, removed `data:text/vtt` caption URI (compatible with strict CSP), and hardened `Watermark`/`SeekBar`/`PlayerControls`.
- **429 `Retry-After` & pause/force heartbeats:** Added `retryAfterDelayMs` and explicit `isPlaying`/`force` support in `apps/portal/src/features/learning/hooks/send-heartbeat-with-retry.ts`, `usePlaybackSession.ts`, `usePlaybackMediaEvents.ts`, and `usePlaybackSessionLifecycle.ts` (`cfdc13f`), backed by `Retry-After` parsing in `packages/api/src/http/client.ts`.
- **Protected by:**
  - Tests: `packages/ui/src/components/player/player.test.tsx`, `apps/portal/src/features/learning/hooks/usePlaybackSession.test.ts`, `packages/api/src/endpoints/learning/index.test.ts`.

---

## 7. Accessibility, RTL, and Dev Gallery i18n (`28f4a16`, `8314238`, `cfdc13f`)

- **Accessible live regions and navigation semantics:** Added localized `regionLabel` to `ToastProvider`, hardened `AppShell`, `Sidebar`, `MobileNav`, `NavItem`, `Dialog`, `FileDropzone`, `Button`, `ButtonLink`, `UiProvider`, and `PortalFrame` for RTL direction, keyboard focus, and ARIA attributes.
- **Dev gallery i18n isolation:** Extracted `gallery` translations out of `common.json` into a lazy `gallery` namespace (`apps/portal/src/pages/ui-gallery/load-gallery-namespace.ts` and `shared/i18n/locales/{ar,en}/gallery.json`) so development gallery strings do not bloat initial production bundles.
- **Protected by:**
  - Tests: `packages/ui/src/components/f3-navigation.test.tsx`, `f3-navigation-interactions.test.tsx`, `f3-rtl-feedback.test.tsx`, `feedback/ToastItemView.test.tsx`, `f1a-forms.test.tsx`, `apps/portal/scripts/check-bundle-size.mjs`, `tools/check-no-dev-routes.mjs`.
  - Lint rules & fixtures: `noldg/no-literal-user-text-in-jsx` (`literal-user-text.tsx`, `packages-ui/literal-user-text.tsx`), `noldg/no-style-jsx-attribute` (`style-prop.tsx`), `noldg/no-color-literals` (`color-literal.tsx`), `jsx-a11y`.

---

## 8. Feature Boundaries and Lint Guardrails (`cfdc13f`)

- **Strict feature public-index and layer boundaries:** Added public `index.ts` entrypoints across portal features, relocated shared navigation to `apps/portal/src/shared/navigation/`, tightened `@boundaries/eslint-plugin` policies (`shared` may only import `shared` and `package`; `feature` may only import `feature` public entrypoints, `shared`, and `package`), and enforced `noldg/feature-public-imports-only`.
- **Expanded XSS and network sink lint rules:** Extended `tools/eslint-rules/architecture.mjs` to block `XMLHttpRequest`, `navigator.sendBeacon`, `Function(...)`, `new Function(...)`, `document.write`/`writeln`, and `.innerHTML`/`.outerHTML`, verified by 4 new fixtures (bringing the suite to 21/21).
- **Removed placeholder README stubs** from unused endpoint/handler folders and updated `packages/config/eslint.config.js`.
- **Protected by:**
  - Lint fixtures (`pnpm lint:rules`, 21/21): `features/alpha/private-import.tsx`, `network-api.tsx`, `network-xhr.tsx`, `network-beacon.tsx`, `dangerous-html.tsx`, `dangerous-function.tsx`, `dangerous-inner-html.tsx`, `web-storage.tsx`, `icon-library.tsx`, `external-lucide.tsx`, `native-element.tsx`, `features/alpha/native-anchor.tsx`, `style-prop.tsx`, `color-literal.tsx`, `literal-user-text.tsx`, `packages-ui/literal-user-text.tsx`, `core-rule.tsx`, `explicit-any.tsx`, `max-lines.tsx`, `max-lines-per-function.tsx`, `complexity.tsx`.
  - Architecture checks: `pnpm lint`, `pnpm dependency-cruiser`, `pnpm knip`.

---

## 9. F9 Start-of-Step Coverage Baseline (Ratchet Reference)

Measured on `feat/f9-notifications-account` (`cfdb014`) before F9 code edits:

| Package         | Current Thresholds (Stmts / Branch / Funcs / Lines) | Measured Baseline (Stmts / Branch / Funcs / Lines) |
| --------------- | --------------------------------------------------- | -------------------------------------------------- |
| `@noldg/ui`     | `100` / `100` / `100` / `100`                       | `100.00` / `100.00` / `100.00` / `100.00`          |
| `@noldg/api`    | `93.95` / `83.30` / `99.10` / `96.15`               | `94.15` / `83.96` / `99.21` / `96.43`              |
| `@noldg/portal` | `87.70` / `74.15` / `80.50` / `89.95`               | `87.90` / `74.66` / `80.91` / `90.13`              |
