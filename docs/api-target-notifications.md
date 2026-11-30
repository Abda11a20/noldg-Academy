# Target API: notifications and realtime stream

This document defines the frontend target contract for user notifications and the authenticated Server-Sent Events (SSE) stream. Routes are relative to `/api`. Responses use UTF-8 JSON except for the SSE stream (`text/event-stream`). All authorization, recipient fanout, and unread totals remain server-side.

## Notification item model

```json
{
  "id": "notif_01",
  "type": "order_completed",
  "title": "Purchase approved",
  "body": "Your order ORD-1042 has been approved.",
  "data": {
    "orderId": "ord-1042",
    "orderNumber": "ORD-1042",
    "productName": "Algebra Term 1 Package"
  },
  "entityId": "ord-1042",
  "readAt": null,
  "createdAt": "2026-11-30T08:00:00.000Z"
}
```

### Documented `type` values

| `type`                          | Audience       | Typed `data` parameters (optional, used for client localization)  |
| ------------------------------- | -------------- | ----------------------------------------------------------------- |
| `order_completed`               | Student        | `orderId?`, `orderNumber?`, `productName?`                        |
| `order_rejected`                | Student        | `orderId?`, `orderNumber?`, `productName?`, `reason?`             |
| `order_created`                 | Admin, Teacher | `orderId?`, `orderNumber?`, `productName?`, `studentName?`        |
| `teacher_application_approved`  | Teacher        | `applicationId?`, `teacherName?`                                  |
| `teacher_application_rejected`  | Teacher        | `applicationId?`, `teacherName?`, `reason?`                       |
| `teacher_application_submitted` | Admin          | `applicationId?`, `teacherName?`                                  |
| `lesson_new`                    | Student        | `lessonId?`, `lessonTitle?`, `courseName?`                        |
| `lesson_ending`                 | Student        | `lessonId?`, `lessonTitle?`, `courseName?`, `endsAt?`             |
| `assessment_new`                | Student        | `assessmentId?`, `assessmentTitle?`, `courseName?`                |
| `assessment_closing`            | Student        | `assessmentId?`, `assessmentTitle?`, `courseName?`, `closesAt?`   |
| `device_change_decided`         | Student        | `requestId?`, `decision?` (`"approved" \| "rejected"`), `reason?` |
| `device_change_requested`       | Admin          | `requestId?`, `studentName?`, `newDeviceLabel?`                   |

### Security and rendering rules

- `title` and `body` are server-provided plain-text fallback strings. The client never parses or renders notification content as HTML.
- `data` carries typed localization parameters only. The server never needs to send navigation URLs; even if an extra URL field appears in `data`, the client ignores it and derives internal routes solely from its internal `(role, type, entityId, data)` mapper.
- Unknown `type` values remain valid notification records and render plain-text `title` and `body` without a clickable link.

## List notifications

`GET /notifications?page=1&limit=20&unread=true&type=order_completed`

Query parameters:

- `page`: positive integer (default `1`)
- `limit`: positive integer (default `20`, capped server-side)
- `unread`: optional boolean (`true` returns unread only; `false` returns read only; omitted returns all)
- `type`: optional string matching a notification `type`

Response (`200`):

```json
{
  "items": [
    {
      "id": "notif_01",
      "type": "order_completed",
      "title": "Purchase approved",
      "body": "Your order ORD-1042 has been approved.",
      "data": {
        "orderId": "ord-1042",
        "orderNumber": "ORD-1042",
        "productName": "Algebra Term 1 Package"
      },
      "entityId": "ord-1042",
      "readAt": null,
      "createdAt": "2026-11-30T08:00:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 12,
  "unreadCount": 3
}
```

- `unreadCount` is always the authenticated user's total unread count across the inbox, independent of active `page`, `unread`, or `type` filters.

## Mark read endpoints

- `PATCH /notifications/:id/read` — marks a single notification owned by the authenticated user as read. Idempotent if already read. Returns `200` (with updated item or `{ "readAt": "..." }` and optional `unreadCount`). Returns `404` if not found or owned by another user.
- `PATCH /notifications/read-all` — marks all unread notifications for the authenticated user as read. Returns `200`.
- `POST /notifications/read { ids }` is **not** needed.

## Server-Sent Events stream

`GET /notifications/stream`

- Authentication: standard `Authorization: Bearer <accessToken>` header (not query-string tokens, because the client reads the stream via `fetch()` rather than native `EventSource`).
- Headers returned by the server:
  - `Content-Type: text/event-stream; charset=utf-8`
  - `Cache-Control: no-cache, no-transform`
  - `Connection: keep-alive`
  - `X-Accel-Buffering: no`
- Event format (per notification item):

```text
id: notif_01
event: notification
data: {"id":"notif_01","type":"order_completed","title":"Purchase approved","body":"Your order ORD-1042 has been approved.","data":{"orderId":"ord-1042","orderNumber":"ORD-1042","productName":"Algebra Term 1 Package"},"entityId":"ord-1042","readAt":null,"createdAt":"2026-11-30T08:00:00.000Z"}

```

- Keep-alive heartbeat: comment line `: ping` sent approximately every 25 seconds so proxies keep the connection open.
- Replay: the server honors the standard `Last-Event-ID` request header and replays missed `notification` events created after that ID (in chronological order).
- Optional server-directed reconnect delay via `retry: <ms>`.
- Errors: `401 UNAUTHORIZED` when the access token is expired or revoked (client runs the standard refresh flow once before stopping); `429 RATE_LIMITED` with `Retry-After` if connection limits are exceeded.

## Verified current backend behavior (`referencebackend/`)

The inspected reference backend (`referencebackend/src/modules/notification/`) implements:

- `GET /api/notifications` with `page`, `limit`, `unread`, `type` returning `{ message, success, count, data, unreadCount, pagination: { page, limit, total, pages } }` (`unreadCount` is already present).
- `PATCH /api/notifications/read-all` and `PATCH /api/notifications/:notificationId/read`.
- `POST /api/notifications/stream-ticket` (30-second JWT) and `GET /api/notifications/stream` (accepts `?ticket=` or normal auth header).
- Notification records (`prisma/schema.prisma`, `Notification` model) contain `id`, `userId`, `type`, `title`, `body`, `entityId`, `eventKey`, `readAt`, `createdAt`, `updatedAt`, fanned out synchronously or via the `notification_fanouts` outbox table.

Key gaps between current backend and target contract:

1. **Stream payload shape:** `GET /api/notifications/stream` emits `event: notifications` (plural) with a full inbox snapshot (`{ count, data, unreadCount, pagination }`) polled from Postgres every 3 seconds, instead of incremental per-item `event: notification` frames with `id:` and `Last-Event-ID` replay. Long-lived SSE responses also hit serverless execution limits when hosted on Vercel Serverless.
2. **Missing `data` payload:** `Notification` rows do not store a typed `data` JSON object for client localization; only plain-text `title` and `body` exist.
3. **Notification `type` naming:** Current backend emits `order_approved`, `lesson_published`, `assessment_published`, `assessment_closed`, `account_status_changed`, etc., and does not yet emit `lesson_ending`, `assessment_closing`, `device_change_requested`, or `device_change_decided`.

## Capability flags

| Flag                      | Mock default | Live default | Reason in live mode                                                                                            |
| ------------------------- | ------------ | ------------ | -------------------------------------------------------------------------------------------------------------- |
| `notificationsSse`        | `true`       | `false`      | Current `/notifications/stream` emits inbox snapshots without `id`/`Last-Event-ID`; falls back to 60s polling. |
| `notificationUnreadCount` | `true`       | `true`       | Verified in `notification.utils.js` (`getNotificationInbox` returns `unreadCount`).                            |
| `notificationData`        | `true`       | `false`      | `Notification` table has no `data` column; client displays plain-text `title`/`body`.                          |
