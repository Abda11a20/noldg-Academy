# ADR-023: Fetch-stream SSE client with visibility-aware polling fallback

## Status

Accepted for F9.

## Decision

Live notification delivery uses a small custom `fetch`-stream Server-Sent Events reader implemented inside `packages/api/src/realtime/` (`sse-parser.ts`, `sse-client.ts`, `notifications-stream.ts`) with automatic degradation to 60-second visibility-aware polling in `useNotificationsStream`. Native `EventSource` is not used, and no third-party realtime dependency is added.

## Context

The portal authenticates API requests with bearer tokens carried in request headers (`Authorization: Bearer <token>` or legacy `token`), whereas the browser's native `EventSource` API cannot attach custom authorization headers without leaking tokens into query strings. Furthermore, the current live backend's `/api/notifications/stream` emits legacy bulk snapshots without `id:` / `Last-Event-ID` replay and is subject to serverless function timeouts, so live notification streams must remain capability-gated and degrade calmly.

## Consequences

- All network primitives remain confined inside `packages/api`, preserving the `noldg/no-network-outside-http` boundary.
- The fetch-stream parser handles UTF-8 chunk boundaries inside lines and events, CRLF/LF delimiters, multi-line `data:` blocks, comment lines (`: ping`), `id:`, and `retry:` directives.
- Reconnects send `Last-Event-ID`, deduplicate delivered IDs, use bounded exponential backoff with symmetric jitter, and transition to `"degraded"` after exhausting retry attempts.
- The stream opens at most once per authenticated tab, never logs notification payloads, refreshes once on HTTP 401 before emitting logout if refresh fails, and closes cleanly on logout (`AUTH_LOGOUT_EVENT`) or unmount without leaking timers or stream readers.
- When `capabilities.notificationsSse` is `false` (live mode against the current backend) or the stream enters `"degraded"`, `useNotificationsPolling` refreshes `/notifications` every 60 seconds while the tab is visible, pauses while `document.visibilityState === "hidden"`, triggers an immediate catch-up poll on return to visible, and stops on logout.
