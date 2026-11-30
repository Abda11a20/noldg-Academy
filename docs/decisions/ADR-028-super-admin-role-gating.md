# ADR-028: Super-Admin Role Gating & Navigation Separation

## Status

Accepted (Step F11)

## Context

Step F11 introduces four super-admin-only areas: Finance (`/admin/finance`, `/admin/finance/statement`, `/admin/finance/statement/teachers/:teacherId`), Platform Settings (`/admin/settings`), Audit Log (`/admin/audit`), and Admin Accounts (`/admin/admins`). Plain `admin` accounts must continue to access operational admin screens (Orders, Academic, Teachers, Students, Device Requests) but must never see super-admin navigation items or trigger super-admin API requests, and must receive a clean 403 permission state on direct URL navigation.

## Decision

1. **Navigation separation (`apps/portal/src/shared/navigation/navigation.ts`):** Define `superAdminOnly = ["super_admin"] as const` for `admin-finance`, `admin-settings`, `admin-audit`, and `admin-admins`, while keeping regular operational items on `adminRoles = ["admin", "super_admin"] as const`.
2. **Shared client guard (`apps/portal/src/shared/auth/SuperAdminGuard.tsx`):** Placed in `shared/auth` (respecting the `feature -> shared` boundary) and wrapping every super-admin page. When `user?.role !== "super_admin"`, it renders a localized permission-required `ErrorState` before any React Query hooks execute.
3. **Defense-in-depth HTTP 403 handling:** Every super-admin page also checks `error instanceof AppError && error.status === 403` to render the same clean permission state if the server rejects a session with `403 FORBIDDEN`.
4. **Mock & live parity:** MSW F11 handlers enforce `403 FORBIDDEN` whenever the active mock session user has `role !== "super_admin"`.

## Consequences

- Plain admins never see super-admin links in desktop or mobile navigation and never fire unauthorized F11 network calls.
- Super admins retain full access to both operational admin screens and F11 super-admin screens.
- Backend remains the authoritative enforcement boundary; the frontend mirrors it cleanly.
