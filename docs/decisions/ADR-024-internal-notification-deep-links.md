# ADR-024: Internal-only notification deep-link mapping

## Status

Accepted for F9.

## Decision

Every clickable notification route is resolved strictly through one central internal mapping function (`apps/portal/src/features/notifications/utils/deep-link.ts`, `resolveNotificationDeepLink`) keyed by documented notification `type`, authenticated `PortalRole`, and sanitized opaque `entityId` (or typed `data` ID). The client never reads or navigates to any URL, path, or redirect field supplied by the server, and all notification titles and bodies are rendered strictly as plain text.

## Context

Notifications are fanned out asynchronously from multiple backend domains and can eventually include server-authored fallback text, future event types, or untrusted entity parameters. Navigating directly to server-supplied URLs or rendering notification text as HTML would open open-redirect, `javascript:` protocol injection, path-traversal, and stored XSS risks across student, teacher, and administrator portals.

## Consequences

- `sanitizeEntityId` enforces a strict opaque-token regex (`/^[A-Za-z0-9_-]{1,64}$/`), rejecting URLs, slashes, query strings, fragments, `..` traversal sequences, and protocol schemes.
- Unknown notification `type` values, role mismatches (for example a student receiving an admin-only notification type), or missing/hostile IDs return `null` and render safely as non-clickable plain text.
- Known types map exclusively to internal route helpers (`ROUTE_PATHS` / `getStudentPurchasePath` / `getAdminOrderPath` / `getStudentLessonPath` / `getAdminTeacherApplicationPath` / `/account?tab=devices` / `/admin/device-requests`).
- Localized messages are interpolated via i18next templates from typed `data` parameters with `title`/`body` as plain-text fallbacks, never via `dangerouslySetInnerHTML`.
