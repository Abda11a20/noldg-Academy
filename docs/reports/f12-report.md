# Step F12 Verification Report — Bundle Diet, Demo Build with Role Quick-Login, Lazy Error Reporting, and Deployment Docs

- **Branch:** `feat/f12-hardening-demo` (branched from `main` at `27bd31c` after owner-authorized merge of `feat/f11-finance-settings`; **NOT merged**)
- **Date:** 2026-12-01
- **Product behavior / API contract changes:** `0` (pure structure, build tooling, observability, and documentation)
- **New dependencies added:** `1` — `@sentry/browser@11.17.0` (MIT, zero peer dependencies, published `2026-11-23T17:53:57Z` satisfying `minimumReleaseAge: 10080`; declared in workspace catalog commit `908f2f7`, installed by owner via `pnpm install`)
- **`referencebackend/` status:** Strictly read-only, zero modifications verified
- **Committed screenshots / analyzer HTML / secrets:** `0`

---

## 1. B0 — Starting Baseline (Before F12 Changes)

- **Starting branch:** `feat/f12-hardening-demo` from `main` (`27bd31c`), clean working tree.
- **Starting initial-route JS (`/login`):** `221.85 kB gzip` (`221,849 B`) vs committed baseline `219.90 kB gzip` (`219,898 B`) — `+1.95 kB` (only `0.05 kB` below the previous `2.00 kB` guard).
- **Starting coverage thresholds / measured:**
  - `@noldg/ui`: thresholds `100 / 100 / 100 / 100`, measured `100.00 / 100.00 / 100.00 / 100.00` (25 files / 104 tests)
  - `@noldg/api`: thresholds `94.80 / 84.30 / 99.25 / 96.80`, measured `94.89 / 84.41 / 99.27 / 96.85` (56 files / 284 tests)
  - `@noldg/portal`: thresholds `88.65 / 76.25 / 82.65 / 90.90`, measured `88.74 / 76.38 / 82.77 / 90.96` (78 files / 307 tests)

---

## 2. B1 — Bundle Diet (Before / After & Top 10 Initial-Route Contributors)

### Before vs. After Initial-Route (`/login`) JS Size

| Stage                                                                                | Initial `/login` JS (gzip) | Exact Bytes     | Delta vs. Start            | Budget / Guard Status                                               |
| ------------------------------------------------------------------------------------ | -------------------------- | --------------- | -------------------------- | ------------------------------------------------------------------- |
| Pre-F12 (end of F11)                                                                 | `221.85 kB`                | `221,849 B`     | —                          | `+1.95 kB` over old `219.90 kB` baseline                            |
| Step 1 — `radix-ui/<primitive>` subpaths & `@noldg/ui/shell` (`8f1b9fb`)             | `208.91 kB`                | `208,910 B`     | `-12.94 kB`                | Removed Radix Dialog/overlay stack from `/login`                    |
| Step 2 — Remove `react-hook-form` + `zodResolver` from `useLoginForm.ts` (`697129f`) | `194.09 kB`                | `194,090 B`     | `-27.76 kB`                | Removed form library from `/login`                                  |
| Step 3 — React Router 8.5.1 `patchRoutesOnNavigation` + `language-hooks` (`28f79d6`) | **`190.37 kB`**            | **`190,369 B`** | **`-31.48 kB` (`-14.2%`)** | New committed baseline (`2fbb4b8`)                                  |
| Final F12 — With lazy B3 `error-reporting.ts` facade (`af4f339`)                     | **`191.20 kB`**            | **`191,200 B`** | **`-30.65 kB` (`-13.8%`)** | **`+0.83 kB` <= `1.00 kB` guard; `8.80 kB` below `200 kB` ceiling** |

- **New enforced budgets (`apps/portal/scripts/check-bundle-size.mjs`, tested in `check-bundle-size.test.mjs`):**
  - Total initial-route JS (`/login`): **`<= 200.00 kB gzip`** (lowered from `250 kB`).
  - Per-step growth guard: **`<= 1.00 kB gzip`** over the committed `190.37 kB` (`190,369 B`) baseline (tightened from `2.00 kB`).
  - Every lazy route chunk: **`<= 80.00 kB gzip`** (largest measured: `catalog-teacher` `14.09 kB`, `assessments-student` `14.03 kB`, `orders` `9.53 kB`, `finance` `7.76 kB`, `student-browse` `7.06 kB`).
  - Lazy Sentry chunk (`assets/sentry-client-*.js`): **`33.43 kB gzip`**, dynamically loaded after first render only when `VITE_SENTRY_DSN` is set, and explicitly forbidden from `/login`.

### Top 10 Contributors to the Initial Route (`/login`) — `ANALYZE=true` (`rollup-plugin-visualizer` `gzipLength`)

> Note: `rollup-plugin-visualizer` sums per-module `gzipLength` independently before cross-module gzip dictionary sharing inside emitted chunks, so the raw sum exceeds the combined chunk gzip total (`221.85 kB` before, `191.20 kB` after).

| Rank | Pre-F12 Top 10 Contributor                                                                         | Pre-F12 Size (visualizer gzip)        | Post-F12 Top 10 Contributor                                                                  | Post-F12 Size (visualizer gzip) |
| ---- | -------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------- |
| 1    | `react-dom`                                                                                        | `101.46 kB`                           | `react-dom`                                                                                  | `101.46 kB`                     |
| 2    | `react-router`                                                                                     | `54.79 kB`                            | `react-router`                                                                               | `54.79 kB`                      |
| 3    | `zod`                                                                                              | `40.60 kB`                            | `zod`                                                                                        | `40.60 kB`                      |
| 4    | `apps/portal/src` (incl. role routes & namespace loader)                                           | `26.57 kB`                            | `apps/portal/src` (auth shell + base `ar`/`en` `common`/`errors`/`auth` + tiny error facade) | `25.52 kB`                      |
| 5    | `react-hook-form` (+ `@hookform/resolvers` `1.83 kB`)                                              | `20.92 kB`                            | `i18next`                                                                                    | `20.42 kB`                      |
| 6    | `i18next`                                                                                          | `20.42 kB`                            | `@tanstack/query-core`                                                                       | `14.77 kB`                      |
| 7    | `packages/ui/src` + Radix overlays (`dialog`, `focus-scope`, `dismissable-layer`, `remove-scroll`) | `~17.79 kB` (shared `src-*.js` chunk) | `packages/ui/src` (`@noldg/ui/shell` only, zero Radix overlays)                              | `11.20 kB`                      |
| 8    | `@tanstack/query-core`                                                                             | `14.77 kB`                            | `packages/api/src` (auth client & contracts only)                                            | `9.82 kB`                       |
| 9    | `packages/api/src`                                                                                 | `9.82 kB`                             | `react`                                                                                      | `5.01 kB`                       |
| 10   | `react` (`5.01 kB`) / `react-i18next` (`4.45 kB`) / `lucide-react` (`4.36 kB`)                     | `5.01 kB`                             | `react-i18next` (`4.45 kB`; `lucide-react` `4.36 kB`)                                        | `4.45 kB`                       |

Eliminated completely from `/login`: `react-hook-form`, `@hookform/resolvers`, `@radix-ui/react-dialog`, `focus-scope`, `dismissable-layer`, `react-remove-scroll`, `presence`, `student-routes`, `teacher-routes`, `admin-routes`, `account-routes`, role layouts, role navigation config, and `load-route-namespace` (all 19 feature locale maps).

---

## 3. Delivered Scope (B2, B3, B4, B6)

- **B2 — Isolated Demo Build, Role Quick-Login, Headers/Redirects & Marker Guard:**
  - `pnpm build:demo` (`apps/portal/scripts/build-demo.mjs`) outputs `apps/portal/dist-demo` with `VITE_DEMO_MODE=true`, `VITE_API_MODE=mock`, `VITE_E2E_MOCKS=true`, and `VITE_API_BASE_URL=/api` (expanded to `window.location.origin` in `packages/api/src/constants/http.ts`), stripping all production origin and Sentry env vars.
  - Persistent bilingual `DemoBanner` (`نسخة تجريبية ببيانات وهمية` / `Demo with fake data`) and 4-role `DemoQuickLogin` (`Student`, `Teacher`, `Admin`, `Super Admin`) backed by mock auth and lazy `demo` i18n bundles, dead-code-eliminated from production `apps/portal/dist`.
  - `<meta name="robots" content="noindex, nofollow" />` injected only in `dist-demo/index.html`; `dist-demo/_headers` sets `X-Robots-Tag: noindex, nofollow` and strict self-only CSP (zero external API/upload/image/Sentry origins).
  - Both `dist/` and `dist-demo/` emit `_redirects` (`/* /index.html 200`) and cache headers (`/assets/*` `public, max-age=31536000, immutable`; `/index.html` and `/` `no-cache, no-store, must-revalidate`).
  - Extended `tools/check-no-dev-routes.mjs` to reject all demo markers and copy, backed by `tools/check-no-dev-routes.test.mjs` (injected-marker negative proof) and `pnpm test:e2e:demo` (`apps/portal/e2e-demo/demo-build.spec.ts`).
- **B3 — Lazy Frontend Error Reporting & PII Scrubbing:**
  - Installed `@sentry/browser@11.17.0` via workspace catalog (`908f2f7`, `e43f379`).
  - Lazy post-render loader (`apps/portal/src/shared/observability/error-reporting.ts` + `sentry-client.ts`) enabled only when `VITE_SENTRY_DSN` is set (always disabled when unset, in demo builds, in E2E mocks, and in tests).
  - Sentry v11 privacy opt-outs (`dataCollection`: `userInfo: false`, `cookies: false`, `httpHeaders: false`, `httpBodies: []`, `urlQueryParams: false`, `stackFrameVariables: false`), `tracesSampleRate: 0`, `replaysSessionSampleRate: 0`, `replaysOnErrorSampleRate: 0`, `sampleRate: 1.0`, zero `setUser` calls, and unexpected-only filtering (`ErrorBoundary`, `RouteErrorPage`, `beforeSend`).
  - Strict `beforeSend` (`scrubEvent`) and `beforeBreadcrumb` (`scrubBreadcrumb`) in `scrub.ts` tested with hostile payloads (`scrub.test.ts`).
  - Automatic HTTPS Sentry ingest origin derivation into CSP `connect-src` in `apps/portal/scripts/generate-headers.mjs` (tested in `generate-headers.test.mjs`, 10/10).
  - Documented in [docs/observability.md](../observability.md).
- **B4 & B6 — Deployment Docs & ADRs:**
  - Added [docs/deployment.md](../deployment.md), [docs/env-reference.md](../env-reference.md), and updated [.env.example](../../.env.example) (zero secrets, no deployment workflows).
  - Added [ADR-029](../decisions/ADR-029-lazy-route-discovery-role-subtrees.md), [ADR-030](../decisions/ADR-030-demo-build-and-quick-login-isolation.md), [ADR-031](../decisions/ADR-031-lazy-error-reporting-and-pii-scrubbing.md), and updated [CONTEXT.md](../../CONTEXT.md) and [README.md](../../README.md).

---

## 4. Coverage Ratchet (Start vs. End)

All unit tests run with `console-guard.ts` enforcing zero warnings and zero `console.error` output.

| Package         | Test Files / Tests        | Start Thresholds (S / B / F / L) | Start Measured                      | End Measured                            | Ratcheted Thresholds (S / B / F / L) |
| --------------- | ------------------------- | -------------------------------- | ----------------------------------- | --------------------------------------- | ------------------------------------ |
| `@noldg/ui`     | 25 files / 104 tests      | `100 / 100 / 100 / 100`          | `100.00 / 100.00 / 100.00 / 100.00` | **`100.00 / 100.00 / 100.00 / 100.00`** | `100 / 100 / 100 / 100`              |
| `@noldg/api`    | 57 files / 286 tests      | `94.80 / 84.30 / 99.25 / 96.80`  | `94.89 / 84.41 / 99.27 / 96.85`     | **`94.91 / 84.49 / 99.27 / 96.82`**     | **`94.85 / 84.40 / 99.25 / 96.80`**  |
| `@noldg/portal` | 82 files / 319 tests      | `88.65 / 76.25 / 82.65 / 90.90`  | `88.74 / 76.38 / 82.77 / 90.96`     | **`88.97 / 76.80 / 83.04 / 91.23`**     | **`88.90 / 76.70 / 82.95 / 91.15`**  |
| **Total**       | **164 files / 709 tests** | —                                | —                                   | **All passed, 0 warnings**              | **All ratcheted up**                 |

---

## 5. Quality, Bundle, Security & E2E Gate Results (Real Measurements)

| Gate                         | Command                                                        | Result                                                                                                                                                                                                      |
| ---------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formatting                   | `pnpm format:check`                                            | **PASS** — all matched files use Prettier code style                                                                                                                                                        |
| ESLint                       | `pnpm lint`                                                    | **PASS** — `0` errors, `0` warnings (`--max-warnings 0`)                                                                                                                                                    |
| Custom ESLint rule fixtures  | `pnpm lint:rules`                                              | **PASS** — `21/21` fixtures passed                                                                                                                                                                          |
| TypeScript                   | `pnpm typecheck`                                               | **PASS** — `3/3` packages (`@noldg/ui`, `@noldg/api`, `@noldg/portal`)                                                                                                                                      |
| Unit / component tests       | `pnpm test`                                                    | **PASS** — `164` files / `709` tests passed with ratcheted thresholds, `0` warnings                                                                                                                         |
| Headers & `_redirects` tests | `pnpm test:headers`                                            | **PASS** — `10/10` passed (prod/demo CSP, Sentry origin, cache rules, `_redirects`)                                                                                                                         |
| Bundle & marker guard tests  | `pnpm test:scripts`                                            | **PASS** — `6/6` passed (200 kB budget, 1 kB growth guard, injected demo-marker negative proof)                                                                                                             |
| Unused files/exports/deps    | `pnpm knip`                                                    | **PASS** — `0` issues                                                                                                                                                                                       |
| Architecture & circular deps | `pnpm dependency-cruiser`                                      | **PASS** — `0` violations (`923` modules, `2734` dependencies)                                                                                                                                              |
| Production build             | `pnpm --filter @noldg/portal build`                            | **PASS** — `apps/portal/dist` + `_headers` + `_redirects` built cleanly                                                                                                                                     |
| Demo build                   | `pnpm build:demo`                                              | **PASS** — `apps/portal/dist-demo` + `noindex` + `_headers` + `_redirects` built cleanly                                                                                                                    |
| Bundle size budgets          | `pnpm check:bundle-size`                                       | **PASS** — initial JS `191.20 kB gzip` (`+0.83 kB` over `190.37 kB` baseline <= `1.00 kB` guard & <= `200 kB` ceiling); largest lazy route `14.09 kB` <= `80 kB`; `sentry-client` `33.43 kB` lazy only      |
| Dev/E2E/demo marker guard    | `pnpm check:no-dev-routes`                                     | **PASS** — `0` dev UI gallery, E2E emitter, or demo markers in `apps/portal/dist`                                                                                                                           |
| Secret & unsafe HTML scan    | `git diff main..HEAD -- packages apps` + `git grep`            | **PASS** — `0` secrets, `0` unsafe HTML (`dangerouslySetInnerHTML`/`innerHTML`), `0` committed screenshots                                                                                                  |
| Playwright E2E — Run 1       | `pnpm test:e2e`                                                | **PASS** — `58/58 passed` (`3.4m`, wall `210.88s`, exit `0`)                                                                                                                                                |
| Playwright E2E — Run 2       | `pnpm test:e2e`                                                | **PASS** — `58/58 passed` (`3.4m`, wall `214.68s`, exit `0`)                                                                                                                                                |
| Playwright E2E — Run 3       | `pnpm test:e2e`                                                | **PASS** — `58/58 passed` (`3.4m`, wall `214.66s`, exit `0`) — average `213.41s` (~`3.56m`, under 5 min)                                                                                                    |
| Playwright Demo Build E2E    | `pnpm test:e2e:demo`                                           | **PASS** — `1/1 passed` (`5.7s`, wall `14.73s`, exit `0`): `noindex`, AR/EN banner, `axe-core` clean `/login`, all 4 role quick-logins & dashboards, demo `_headers`/`_redirects`, clean production `dist/` |
| E2E Negative Proof 1         | Temporary failing assertion (`tmp-negative-assertion.spec.ts`) | **PASS (failed as required)** — exited with code `1`, temporary file deleted                                                                                                                                |
| E2E Negative Proof 2         | Temporary undeclared HTTP 418 (`tmp-negative-418.spec.ts`)     | **PASS (failed as required)** — exited with code `1`, caught by `fixtures.ts` allowlist, temporary file deleted                                                                                             |
| Dependency audits            | `pnpm audit:prod`, `pnpm audit:full`                           | **OWNER-RUN** — intentionally not executed here; run by owner before merging                                                                                                                                |

---

## 6. Commit History (`git log --oneline main..HEAD`, prior to this report commit)

```text
220d167 docs(context): update CONTEXT.md and README.md for Step F12
cc223d7 chore(test): ratchet coverage thresholds for Step F12
f3c19aa docs(adr): add ADR-029, ADR-030, and ADR-031 for F12 architecture decisions
5a2602c docs(deploy): add Cloudflare Pages deployment guide, env reference, and .env.example updates
5cbf3cc feat(portal): derive Sentry CSP ingest origin and add docs/observability.md
af4f339 feat(portal): add lazy Sentry error reporting with strict PII scrubbing
e43f379 chore(deps): record pnpm-lock.yaml for @sentry/browser 11.17.0
908f2f7 chore(deps): declare @sentry/browser 11.17.0 in catalog for lazy error reporting
52d2cbf test(e2e): add Playwright demo build verification for banner, quick-login, and production isolation
c9f9a8d test(tools): extend check:no-dev-routes to reject demo markers with negative proof
9abccfa feat(portal): add demo banner and role quick-login isolated from production
d032755 feat(portal): add demo build mode, cache headers, and SPA _redirects
2fbb4b8 chore(portal): lower initial-route bundle baseline to 190.37 kB after F12 bundle diet
df176fc chore(portal): tighten initial bundle budget to 200 kB and growth guard to 1 kB
529bd62 test(portal): cover useLoginForm branches and remove unused login schema alias
28f79d6 perf(portal): load role route subtrees lazily with patchRoutesOnNavigation
697129f perf(portal): remove react-hook-form and zodResolver from initial /login route
8f1b9fb perf(ui): use radix-ui subpath imports and split @noldg/ui/shell for initial route
```

---

## 7. Next Owner Actions

1. Run `pnpm audit:prod` and `pnpm audit:full` locally.
2. Review `feat/f12-hardening-demo` and merge into `main` when approved.
