# ADR-029: Lazy Role Subtrees & Initial-Route Bundle Diet

## Status

Accepted (Step F12)

## Context

By the end of Step F11, the initial anonymous route (`/login`) had grown to `221.85 kB gzip` (`221,849 B`), only `0.05 kB` below the `+2.00 kB` growth guard over its `219.90 kB` baseline. Visualizer analysis (`ANALYZE=true`) identified three structural leaks into `/login`:

1. **Barrel UI imports:** Importing shell primitives (`UiProvider`, `Button`, `TextField`, `Alert`, `Card`) from `@noldg/ui` (`packages/ui/src/index.ts`) together with the unified `"radix-ui"` barrel pulled Radix Dialog, FocusScope, DismissableLayer, and `react-remove-scroll` into a shared `17.79 kB gzip` chunk loaded on `/login`.
2. **Form library on the two-field login page:** `useLoginForm.ts` pulled `react-hook-form` + `@hookform/resolvers` (`~14.82 kB gzip`) exclusively to manage email and password inputs.
3. **Eager role route tables and namespace registry:** `apps/portal/src/app/router.tsx` statically defined every `/student/*`, `/teacher/*`, `/admin/*`, and `/account` route tree, and `useLanguageSwitcher.ts` statically imported `load-route-namespace.ts` (containing all 19 feature locale maps).

## Decision

1. **Dedicated shell entry & Radix subpaths (`8f1b9fb`):** Switch all `packages/ui` Radix primitives to `radix-ui/<primitive>` subpaths and export `@noldg/ui/shell` (`packages/ui/src/shell.ts`) containing only non-overlay primitives. Initial-route and login modules import from `@noldg/ui/shell`.
2. **Lightweight login form state (`697129f`):** Replace `react-hook-form` + `zodResolver` inside `useLoginForm.ts` with React state + `LoginRequestSchema.safeParse` while preserving the exact hook API (`form.formState.errors`, `register`, `setValue`, `getValues`, `reset`). `react-hook-form` remains available in lazy feature chunks for complex multi-field forms.
3. **Lazy role subtrees via React Router 8.5.1 `patchRoutesOnNavigation` (`28f79d6`):** Split authenticated route subtrees into `student-routes.tsx`, `teacher-routes.tsx`, `admin-routes.tsx`, and `account-routes.tsx`. Keep only `/` (`AuthLayout` + auth children), `/not-found`, and `*` in `router.tsx`, loading and patching each role subtree lazily on first navigation (`patchRoutesOnNavigation`, keeping `useBlocker`, loaders, guards, and error boundaries fully intact). Decouple `useLanguageSwitcher.ts` from `load-route-namespace.ts` via a tiny `language-hooks.ts` callback registry.
4. **Tighter budgets (`df176fc`, `2fbb4b8`):** Lower the initial-route ceiling from `250 kB` to **`200 kB gzip`**, lower the committed baseline to **`190.37 kB gzip` (`190,369 B`)**, tighten the per-step growth guard from `2.00 kB` to **`1.00 kB gzip`**, and block role-subtree, layout, namespace-loader, and Sentry chunks from ever re-entering `/login` in `check-bundle-size.mjs`.

## Measured Results

| Stage                                                          | Initial `/login` JS (gzip)                     | Delta                                            |
| -------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ |
| Pre-F12 (end of F11)                                           | `221.85 kB` (`221,849 B`)                      | —                                                |
| After `@noldg/ui/shell` + Radix subpaths (`8f1b9fb`)           | `208.91 kB`                                    | `-12.94 kB`                                      |
| After removing `react-hook-form` from login (`697129f`)        | `194.09 kB`                                    | `-14.82 kB`                                      |
| After `patchRoutesOnNavigation` + `language-hooks` (`28f79d6`) | **`190.37 kB`** (`190,369 B`)                  | **`-3.72 kB` (`-31.48 kB` total)**               |
| Final F12 (with lazy B3 error-reporting facade)                | **`191.20 kB`** (`+0.83 kB` over new baseline) | Within `<= 200 kB` budget and `<= 1.00 kB` guard |

## Consequences

- Initial anonymous load dropped by `31.48 kB gzip` (`-14.2%`) before adding the tiny B3 observability facade, leaving `8.80 kB` of headroom under the new `200 kB` ceiling.
- Every existing unit, page, and Playwright E2E test passed unchanged with zero product or API behavior changes.
- Future features that accidentally re-import role layouts, navigation config, or overlays into `/login` fail `pnpm check:bundle-size` immediately.
