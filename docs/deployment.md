# Portal Deployment Guide (Cloudflare Pages)

This repository ships static frontend assets only. No deployment workflows requiring secrets exist in GitHub Actions; production and demo preview deployments are configured directly in Cloudflare Pages connected to the GitHub repository.

---

## 1. Production Portal on Cloudflare Pages

### Project Connection & Build Settings

1. In Cloudflare Dashboard -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**, select the GitHub repository and production branch (`main`).
2. Configure the build settings:

| Setting                    | Value                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------- |
| **Framework preset**       | None                                                                                |
| **Root directory**         | `/` (monorepo root)                                                                 |
| **Build command**          | `corepack enable && corepack pnpm@11.28.11 install --frozen-lockfile && pnpm build` |
| **Build output directory** | `apps/portal/dist`                                                                  |
| **Node.js version**        | `24` (set `NODE_VERSION=24`, matching `.nvmrc`)                                     |

> **Workspace security policies:** `pnpm-workspace.yaml` enforces `minimumReleaseAge: 10080` (7 days), `trustPolicy: no-downgrade`, `strictDepBuilds: true`, and `allowBuilds` (`esbuild` only). Always install with `--frozen-lockfile` using `pnpm@11.28.11`.

### Production Environment Variables

All `VITE_*` variables are **public** and embedded into client JavaScript or generated static headers. **Never store API secrets, signing keys, or Sentry auth tokens in `VITE_*` variables.** See [docs/env-reference.md](./env-reference.md) for the complete table.

#### Required (Build Fails Without Them)

`apps/portal/scripts/generate-headers.mjs` runs as part of `pnpm build` and **fails the build** if any of these are missing, malformed, or non-HTTPS:

| Variable              | Example                      | Requirement                                                              |
| --------------------- | ---------------------------- | ------------------------------------------------------------------------ |
| `VITE_API_ORIGIN`     | `https://api.noldg.example`  | Exact API origin without path, query, or fragment (`connect-src`)        |
| `VITE_UPLOAD_ORIGINS` | `https://api.cloudinary.com` | Comma-separated HTTPS direct-upload origins (`connect-src`, `media-src`) |
| `VITE_IMAGE_ORIGINS`  | `https://res.cloudinary.com` | Comma-separated HTTPS image origins without wildcards (`img-src`)        |

#### Recommended / Optional in Production

| Variable                    | Example                                         | Purpose                                                                                                                                           |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_MODE`             | `live`                                          | Explicit transport mode (`live` is already the default in production builds)                                                                      |
| `VITE_API_BASE_URL`         | `https://api.noldg.example/api`                 | Explicit API base URL (defaults to `${VITE_API_ORIGIN}/api` if omitted)                                                                           |
| `VITE_MEDIA_ORIGINS`        | `https://res.cloudinary.com`                    | Optional comma-separated HTTPS media playback origins merged into `media-src`                                                                     |
| `VITE_SENTRY_DSN`           | `https://<key>@o<org>.ingest.us.sentry.io/<id>` | Optional public Sentry DSN; enables lazy post-render crash reporting and automatically adds the HTTPS ingest origin to CSP `connect-src`          |
| `VITE_APP_RELEASE`          | `noldg-portal@1.0.0`                            | Optional release tag sent to Sentry                                                                                                               |
| `VITE_APP_ENV`              | `production`                                    | Optional environment tag sent to Sentry                                                                                                           |
| `VITE_AUTH_STORAGE`         | `memory`                                        | Token storage (`memory` is default and target; `session` is temporary legacy fallback only)                                                       |
| `VITE_AUTH_HEADER_STRATEGY` | `target`                                        | Auth header format (`target` sends `Authorization: Bearer`; `legacy` sends `token`)                                                               |
| `VITE_*_CAP_*`              | `true` / `false`                                | Optional backend capability flags (see [docs/env-reference.md](./env-reference.md) and [docs/contract-differences.md](./contract-differences.md)) |

#### Must NEVER Be Set in Production

- `VITE_DEMO_MODE`
- `VITE_E2E_MOCKS`
- `VITE_INCLUDE_UI_GALLERY`

The CI gate `pnpm check:no-dev-routes` verifies that no development UI gallery, E2E emitter, or demo markers exist in `apps/portal/dist`.

### Generated `_headers` and `_redirects`

`pnpm build` automatically writes both Cloudflare Pages control files into `apps/portal/dist`:

- **`apps/portal/dist/_redirects`:**
  ```text
  /* /index.html 200
  ```
  Ensures direct visits and refreshes on deep client routes (`/login`, `/student/lessons`, `/admin/finance`, `/reset-password`) return HTTP `200` with `index.html`.
- **`apps/portal/dist/_headers`:**
  - `/*`: strict `Content-Security-Policy` (no inline scripts/styles, only configured API/upload/image/media/Sentry origins, `upgrade-insecure-requests`), `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
  - `/assets/*`: `Cache-Control: public, max-age=31536000, immutable` (content-hashed Vite assets).
  - `/index.html` and `/`: `Cache-Control: no-cache, no-store, must-revalidate` (ensures clients immediately pick up new deployments).

### Custom Domain Notes

- Attach the production custom domain (e.g. `portal.noldg.example`) under **Pages -> Custom domains** and confirm Cloudflare SSL/TLS encryption mode is **Full (strict)**.
- Host the backend API on a sibling subdomain under the same eTLD+1 (e.g. `api.noldg.example`) so `HttpOnly; Secure; SameSite=Lax` (or `None; Secure` if cross-site) refresh cookies work reliably without third-party cookie blocking.
- If using an apex domain (`noldg.example`), configure a Cloudflare Redirect Rule (301) to the canonical portal hostname rather than serving duplicate origins.

### Post-Deploy Verification Checklist

Run these checks immediately after every production deployment:

- [ ] **Security headers present:** `curl -I https://<portal-domain>/` returns `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, `Permissions-Policy`, and `Cache-Control: no-cache, no-store, must-revalidate`.
- [ ] **Asset caching active:** `curl -I https://<portal-domain>/assets/<hashed-file>.js` returns `Cache-Control: public, max-age=31536000, immutable`.
- [ ] **SPA fallback working:** Direct GET to `https://<portal-domain>/student` and `https://<portal-domain>/admin/finance` returns HTTP `200` with `index.html` and renders the app without 404 errors.
- [ ] **No CSP violations:** Open `/login` and signed-in flows in DevTools Console -> zero CSP blocks against `VITE_API_ORIGIN`, `VITE_UPLOAD_ORIGINS`, `VITE_IMAGE_ORIGINS`, `VITE_MEDIA_ORIGINS`, or the Sentry ingest origin.
- [ ] **API cookies working:** Login and token refresh set/send the API refresh cookie on the API domain (`Secure; HttpOnly`), and the backend sends `Access-Control-Allow-Credentials: true`.
- [ ] **CORS origin list matches:** Backend `Access-Control-Allow-Origin` returns the exact portal origin (`https://<portal-domain>`), never `*` with credentials.
- [ ] **Production cleanliness:** Confirm `/__ui` renders Not Found, no demo banner or quick-login buttons exist on `/login`, and `X-Robots-Tag` is absent on production.

---

## 2. Demo Preview Deployment (NON-PRODUCTION — FAKE DATA ONLY)

> **WARNING — NON-PRODUCTION:** The demo build runs exclusively against in-browser MSW mock fixtures (`mockServiceWorker.js`) with synthetic data and one-click role quick-login buttons. **Never point the production domain to `dist-demo`, and never mix demo settings into the production Cloudflare Pages project.**

### Separate Cloudflare Pages Project Settings

Create a **separate** Cloudflare Pages project (for example `noldg-portal-demo`) connected to the same repository:

| Setting                    | Value                                                                                    |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| **Purpose / Label**        | Non-production visual review demo (fake data only)                                       |
| **Framework preset**       | None                                                                                     |
| **Root directory**         | `/` (monorepo root)                                                                      |
| **Build command**          | `corepack enable && corepack pnpm@11.28.11 install --frozen-lockfile && pnpm build:demo` |
| **Build output directory** | `apps/portal/dist-demo`                                                                  |
| **Node.js version**        | `24` (`NODE_VERSION=24`)                                                                 |

### Demo Environment Variables & Built-in Safeguards

No production API, upload, image, media, or Sentry environment variables are required or accepted. `apps/portal/scripts/build-demo.mjs` explicitly sets `VITE_DEMO_MODE=true`, `VITE_API_MODE=mock`, `VITE_E2E_MOCKS=true`, and `VITE_API_BASE_URL=/api`, and strips all production origin and Sentry variables before building:

- **Search-engine exclusion:** `apps/portal/dist-demo/index.html` injects `<meta name="robots" content="noindex, nofollow" />` and `apps/portal/dist-demo/_headers` sets `X-Robots-Tag: noindex, nofollow`.
- **Zero external origins in CSP:** `dist-demo/_headers` restricts `connect-src 'self'`, `img-src 'self' data: blob:`, and `media-src 'self' blob:` with no real API, upload, image, or Sentry origins.
- **Same SPA & cache rules:** `dist-demo/_redirects` (`/* /index.html 200`) and immutable `/assets/*` + non-cached `/index.html` headers are generated automatically.
- **Clear visual identification:** Every screen renders a persistent bilingual notice (`نسخة تجريبية ببيانات وهمية` / `Demo with fake data`), and `/login` exposes one-click mock sign-in for Student, Teacher, Admin, and Super Admin.
- **Error reporting disabled:** Sentry is hard-disabled whenever `VITE_DEMO_MODE=true`.
- **Access control (optional):** If sharing privately with reviewers, protect the demo Pages project with Cloudflare Access (Zero Trust email OTP).
