# Target API: account, devices, and admin student management

This document defines the frontend target contract for authenticated profile management, password changes, user devices, admin student management, and admin device-change request review. Routes are relative to `/api`. Changing the account email address is explicitly out of scope for this step.

## Account profile and security (all authenticated roles)

### Update own profile

`PATCH /auth/me`

Request (JSON, at least one field):

```json
{
  "name": "Mona Ali",
  "phone": "+201001234567",
  "parentPhone": "+201001234568",
  "trackId": "track-sec-general-3"
}
```

- `name`, `phone`: editable for all roles (`student`, `teacher`, `admin`, `super_admin`).
- `parentPhone`, `trackId`: editable for `student` accounts only; rejected with `403 FORBIDDEN` or `400 VALIDATION_ERROR` for other roles.
- Email is not accepted or updated by this endpoint.
- Phone numbers are returned only to the account owner and to admins.
- Response (`200`): updated normalized user object (`id`, `name`, `email`, `phone`, `parentPhone?`, `role`, `status`, `trackId?`, `emailVerified`).

### Change password

`POST /auth/change-password`

Request (JSON):

```json
{
  "currentPassword": "OldPassword!1",
  "newPassword": "NewPassword!2"
}
```

- Password rules mirror registration: at least 8 characters, uppercase, lowercase, digit, special character from `#?!@$%^&*-`, and at most **72 bytes in UTF-8** (bcrypt limit).
- Response (`200` or `204`): password updated; other sessions may be invalidated per server policy while keeping or refreshing the active session cleanly.
- Error codes:
  - `400 PASSWORD_INCORRECT` (or `401` / `422` with `error.code = "PASSWORD_INCORRECT"`) when `currentPassword` does not match.
  - `400 PASSWORD_TOO_LONG` when `newPassword` exceeds 72 UTF-8 bytes.
  - `400 VALIDATION_ERROR` when complexity requirements fail.

### Update teacher profile

`PATCH /teachers/me/profile` (`multipart/form-data`)

Fields (at least one provided):

- `name?`: string
- `phone?`: string
- `bio?`: string
- `image?`: file (same MIME and size limits as teacher signup: JPEG/PNG/WebP up to 5 MB)

Response (`200`): updated teacher profile (`bio`, `imageUrl`, and updated account fields if supplied).

## Registered devices (students)

### List own registered devices

`GET /devices/me`

Response (`200`):

```json
{
  "items": [
    {
      "id": "dev-1",
      "label": "Chrome on Windows",
      "firstSeenAt": "2026-10-01T09:00:00.000Z",
      "lastSeenAt": "2026-11-30T08:15:00.000Z",
      "current": true
    }
  ],
  "limit": 1
}
```

### Device change requests (F2 contract)

- `POST /devices/change-requests` — `{ "reason"?: "..." }` creates a pending request for the student's current unrecognized device (or from the Devices tab).
- `GET /devices/change-requests/me` — returns the student's latest device change request (`id`, `status`: `"pending" | "approved" | "rejected"`, `reason?`, `rejectionReason?`, `newDeviceLabel?`, `createdAt`, `decidedAt?`).

## Admin: device-change requests

Authorized roles: `ADMIN`, `SUPER_ADMIN`.

### List device-change requests

`GET /admin/device-change-requests?status=pending&q=Mona&page=1&pageSize=20`

Query parameters:

- `status`: optional `"pending" | "approved" | "rejected"`
- `q`: optional search text (student name, email, phone, or device label)
- `page`, `pageSize`: pagination

Response (`200`):

```json
{
  "items": [
    {
      "id": "dcr-1",
      "status": "pending",
      "reason": "Replaced my broken phone",
      "rejectionReason": null,
      "newDeviceLabel": "Safari on iPhone",
      "requestedAt": "2026-11-29T18:00:00.000Z",
      "decidedAt": null,
      "student": {
        "id": "stu-1",
        "name": "Mona Ali",
        "email": "mona@example.test",
        "phone": "+201001234567"
      },
      "currentDevices": [
        {
          "id": "dev-1",
          "label": "Chrome on Android",
          "firstSeenAt": "2026-10-01T09:00:00.000Z",
          "lastSeenAt": "2026-11-28T20:00:00.000Z",
          "current": false
        }
      ],
      "replacedDeviceId": null
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### Approve device-change request

`POST /admin/device-change-requests/:id/approve`

Request: `{ "replaceDeviceId": "dev-1" }`

- Atomically revokes `replaceDeviceId`, registers the requested device, marks the request `approved`, and notifies the student (`device_change_decided`).
- Response (`200`): updated device-change request record.
- Errors: `409 REQUEST_ALREADY_DECIDED`, `404 DEVICE_NOT_FOUND`, `404 NOT_FOUND`.

### Reject device-change request

`POST /admin/device-change-requests/:id/reject`

Request: `{ "reason": "Insufficient verification details" }` (`reason` is required and non-empty).

- Marks the request `rejected`, stores `rejectionReason`, and notifies the student (`device_change_decided`).
- Response (`200`): updated device-change request record.
- Errors: `409 REQUEST_ALREADY_DECIDED`, `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

## Admin: students and device revocation

Authorized roles: `ADMIN`, `SUPER_ADMIN`.

### List students

`GET /admin/students?q=Mona&trackId=track-1&status=active&page=1&pageSize=20`

Response (`200`):

```json
{
  "items": [
    {
      "id": "stu-1",
      "name": "Mona Ali",
      "email": "mona@example.test",
      "phone": "+201001234567",
      "parentPhone": "+201001234568",
      "status": "active",
      "track": { "id": "track-1", "name": "3rd Secondary — General" },
      "deviceCount": 1,
      "createdAt": "2026-09-01T10:00:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 42
}
```

### Student detail

`GET /admin/students/:id`

Response (`200`):

```json
{
  "id": "stu-1",
  "name": "Mona Ali",
  "email": "mona@example.test",
  "phone": "+201001234567",
  "parentPhone": "+201001234568",
  "status": "active",
  "track": { "id": "track-1", "name": "3rd Secondary — General" },
  "createdAt": "2026-09-01T10:00:00.000Z",
  "devices": [
    {
      "id": "dev-1",
      "label": "Chrome on Windows",
      "firstSeenAt": "2026-10-01T09:00:00.000Z",
      "lastSeenAt": "2026-11-30T08:15:00.000Z",
      "current": true
    }
  ],
  "orderCounts": {
    "total": 4,
    "completed": 3,
    "pending": 1,
    "rejected": 0
  }
}
```

### Revoke a student device

`POST /admin/students/:id/devices/:deviceId/revoke`

- Revokes the specified device and invalidates active sessions tied to it.
- Response (`200` or `204`): updated student or `{ "revokedDeviceId": "dev-1" }`.
- Errors: `404 DEVICE_NOT_FOUND`, `404 NOT_FOUND`.

### Suspend / reactivate student account

Reuses the existing account status endpoint:

`PATCH /users/:id/status` — `{ "status": "suspended" | "active", "reason": "..." }`

- `reason` is recorded in the server audit log. Suspending immediately revokes active tokens and deactivates active sessions.

## Error codes

Target error codes added in this contract:

- `REQUEST_ALREADY_DECIDED` (`409`)
- `DEVICE_NOT_FOUND` (`404`)
- `PASSWORD_INCORRECT` (`400` or `401`)
- `PASSWORD_TOO_LONG` (`400`)

## Verified current backend behavior (`referencebackend/`)

- **Profile update:** `PUT /api/auth/update` (`auth.router.js:56`, `auth.validation.js:33-38`, `auth.controller.js:246-286`) accepts `{ name?, email?, phone?, trackId? }` (students only for `trackId`). Does **not** accept `parentPhone`, and `PATCH /api/auth/me` does not exist.
- **Change password:** Not implemented (no authenticated password-change route exists in `auth.router.js`).
- **Teacher profile update:** `PATCH /api/teachers/me/profile` (`teacher.router.js:80-89`, `teacher.validation.js:44-50`) exists, accepts multipart `image` + `{ name?, email?, phone?, bio?, offerings? }`.
- **Own devices:** Mounted at **`GET /api/users/devices`** (plural `users`, not `/api/user/devices` and not `/api/devices/me`; see `bootStrap.js:50` and `user.router.js:34`). Returns `{ message, success, count, limit, data: [{ id, userId, deviceId, ipAddress, userAgent, status, lastSeenAt, createdAt, updatedAt }] }`.
- **Admin users and status:** `GET /api/users` supports `page`, `limit`, `pageSize`, `role`, `status`, `q` (`user.validation.js:11-18`) but has no `trackId` filter and no `/api/admin/students` route. `GET /api/users/:userId` returns plain `publicUser(user)` without `track`, `devices`, or `orderCounts`. `PATCH /api/users/:userId/status` accepts `{ status, reason? }` and records `reason` in `auditLog` (`user.controller.js:180`).
- **Device-change requests & device revoke:** No routes or database models exist in `referencebackend/`.

## Capability flags

| Flag                   | Mock default | Live default | Reason in live mode                                                                                    |
| ---------------------- | ------------ | ------------ | ------------------------------------------------------------------------------------------------------ |
| `profileUpdate`        | `true`       | `true`       | Supported via `PUT /api/auth/update` (`name`, `phone`, `trackId`; `parentPhone` omitted in live mode). |
| `changePassword`       | `true`       | `false`      | No authenticated `POST /api/auth/change-password` route exists.                                        |
| `teacherProfileUpdate` | `true`       | `true`       | Verified: `PATCH /api/teachers/me/profile` exists with multipart `image` + `bio`/`name`/`phone`.       |
| `devicesMe`            | `true`       | `true`       | Verified: `GET /api/users/devices` returns user devices adaptable to target shape.                     |
| `adminDeviceRequests`  | `true`       | `false`      | No device-change request routes or Prisma models exist.                                                |
| `adminStudents`        | `true`       | `false`      | `GET /api/users` lacks `trackId` filter; `GET /api/users/:id` lacks `track`, `devices`, `orderCounts`. |
| `deviceRevoke`         | `true`       | `false`      | No device-revocation endpoint exists.                                                                  |
