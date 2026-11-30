# Target API Contract — Platform Settings, Audit Log & Admin Accounts (Step F11)

This document defines the target backend contracts for super-admin platform settings, immutable audit logs, and admin account management.

- **Authorization:** Every endpoint below is strictly `SUPER_ADMIN` only. Plain `ADMIN`, `TEACHER`, and `STUDENT` tokens must receive `403 FORBIDDEN`.
- **Plain text & safety:** Audit `details` (`before` and `after`) are structured JSON rendered strictly as monospace plain text (never HTML). Passwords obey the 72-byte UTF-8 bcrypt limit and are never logged or returned after creation.

---

## 1. Platform Settings (`SUPER_ADMIN`)

### `GET /admin/settings`

Returns typed platform configuration values along with the last editor and timestamp.

```json
{
  "platformCommissionPercent": 15,
  "maxDevicesPerStudent": 2,
  "orderExpiryHours": 48,
  "videoRetentionDays": 30,
  "quizUnlockPercent": 75,
  "maxOpenOrdersPerStudent": 3,
  "supportWhatsappNumber": "+201001234567",
  "transferInstructions": {
    "ar": "حوّل المبلغ عبر إنستا باي أو فودافون كاش وأرسل رقم الطلب.",
    "en": "Transfer via InstaPay or Vodafone Cash and include your order number."
  },
  "updatedBy": { "id": "super-admin-id", "name": "Super Admin" },
  "updatedAt": "2026-11-29T18:00:00.000Z"
}
```

### `PATCH /admin/settings`

- Accepts partial or full typed settings object.
- Validation ranges:
  - `platformCommissionPercent`: `0..100`, up to `2` decimal places (applies to **new orders only**; existing orders retain their commission snapshot).
  - `maxDevicesPerStudent`: integer `1..5` (applies at the student's **next login**).
  - `orderExpiryHours`: integer `1..168`.
  - `videoRetentionDays`: integer `1..365`.
  - `quizUnlockPercent`: integer `1..100`.
  - `maxOpenOrdersPerStudent`: integer `1..10`.
  - `supportWhatsappNumber`: non-empty string (`max 32`).
  - `transferInstructions`: `{ ar: string, en: string }` (each `max 5000`).
- **Error `400 Bad Request`:**

```json
{
  "error": {
    "code": "SETTINGS_INVALID",
    "message": "Invalid settings values.",
    "details": {
      "platformCommissionPercent": "Must be between 0 and 100 with up to 2 decimals."
    }
  }
}
```

---

## 2. Audit Log (`SUPER_ADMIN`, Append-Only)

There are NO mutation (`POST`/`PATCH`/`DELETE`) endpoints.

### `GET /admin/audit-logs?actorId=&action=&entityType=&entityId=&from=&to=&page=1&pageSize=20`

```json
{
  "items": [
    {
      "id": "audit-001",
      "actor": { "id": "super-admin-id", "name": "Super Admin", "role": "super_admin" },
      "action": "settings_updated",
      "entityType": "platform_settings",
      "entityId": "platform",
      "createdAt": "2026-11-29T18:00:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 42
}
```

### `GET /admin/audit-logs/:id`

```json
{
  "id": "audit-001",
  "actor": { "id": "super-admin-id", "name": "Super Admin", "role": "super_admin" },
  "action": "settings_updated",
  "entityType": "platform_settings",
  "entityId": "platform",
  "details": {
    "before": { "platformCommissionPercent": 10 },
    "after": { "platformCommissionPercent": 15 }
  },
  "createdAt": "2026-11-29T18:00:00.000Z"
}
```

---

## 3. Admin Accounts (`SUPER_ADMIN`, No Delete)

### `GET /admin/admins?page=1&pageSize=20`

```json
{
  "items": [
    {
      "id": "admin-1",
      "name": "سارة خالد — Sara Khaled",
      "email": "sara.admin@example.test",
      "phone": "+201002223344",
      "role": "admin",
      "status": "active",
      "createdAt": "2026-10-01T10:00:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 4
}
```

### `POST /admin/admins`

Request body: `{ "name": string, "email": string, "phone": string, "password": string }` (password max **72 bytes UTF-8**).

- Returns `201 Created` with the created admin summary (never returning the password hash).
- Errors:
  - `409 EMAIL_TAKEN`
  - `409 PHONE_TAKEN`
  - `400 PASSWORD_TOO_LONG`

### Status Changes (Suspend / Reactivate)

Uses the existing `PATCH /users/:id/status` (or `PATCH /admin/users/:id/status`) with `{ "status": "active" | "suspended", "reason": string }` (minimum 3 characters). There is **no delete endpoint**.

---

## 4. Current `referencebackend/` Gaps

- **Settings (`settings.router.js`, `settings.controller.js`, `settings.validation.js`):** Mounted at `GET/PATCH /api/settings`; `GET` is public and returns only `platformName`, `supportEmail`, `supportPhone`, `socialLinks`, and single-string `paymentInstructions`. It omits `platformCommissionPercent`, `maxDevicesPerStudent`, `orderExpiryHours`, `videoRetentionDays`, `quizUnlockPercent`, `maxOpenOrdersPerStudent`, `updatedBy`, `updatedAt`, bilingual `transferInstructions`, and `SETTINGS_INVALID` field details.
- **Audit Log (`audit.router.js`, `audit.controller.js`, `audit.validation.js`):** Mounted at `GET /api/audit-logs` (`SUPER_ADMIN` only) supporting only `page`, `pageSize`, `actorId`, and `action`; lacks `GET /api/audit-logs/:id`, `actor` summary, `entityType`/`entityId`/`from`/`to` filters, and structured `before`/`after` details.
- **Admin Accounts (`user.router.js`, `user.controller.js`, `user.validation.js`):** `POST /api/users/admin` (`SUPER_ADMIN` only) exists and returns `409 EMAIL_TAKEN` (lacking `PHONE_TAKEN` and `PASSWORD_TOO_LONG`), and `PATCH /api/users/:userId/status` exists, **but** `GET /api/users` explicitly excludes `[ADMIN, SUPER_ADMIN]` (`user.controller.js:90`, `user.validation.js:15`) so no admin list endpoint exists.
- Capability flags `adminSettings`, `auditLog`, and `adminAccounts` default to `false` in live mode.
