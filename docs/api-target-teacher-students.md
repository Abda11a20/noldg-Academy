# Target API Contract: Teacher Students, Free Grants, and Star-Only Ratings

This contract covers teacher-scoped student visibility (strictly without student contact information), teacher-issued complimentary grants for the teacher's own products, and star-only teacher ratings.

## 1. Teacher Students & Privacy Rules

**Hard privacy rule:** A teacher must **NEVER** receive a student's `phone`, `parentPhone`, or `email` in any `/api/teacher/students*` payload (list, detail, or grants). The frontend Zod schemas enforce `.strict()` / explicit rejection of `email`, `phone`, and `parentPhone` keys.

### `GET /api/teacher/students`

- **Auth:** approved `teacher` role required.
- **Capability flag:** `teacherStudents` (`true` in mock; `false` in live against current backend).
- **Query params:**
  - `courseId` (optional string)
  - `q` (optional display-name search string)
  - `activity`: `"active" | "inactive"` (optional)
  - `page` (default `1`), `pageSize` (default `20`)

```json
{
  "items": [
    {
      "id": "student-id",
      "displayName": "منى علي",
      "track": { "id": "track-secondary-1", "name": "الأول الثانوي" },
      "courses": [{ "id": "course-algebra-sec1", "title": "الرياضيات — الأول الثانوي" }],
      "activity": "active",
      "lastActivityAt": "2026-11-30T08:15:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

### `GET /api/teacher/students/:studentId`

- **Auth:** approved `teacher` role required; strictly scoped to courses, assessments, and purchases belonging to **this teacher only**.
- **Errors:** `404 STUDENT_NOT_FOUND`, `403 FORBIDDEN`.

```json
{
  "id": "student-id",
  "displayName": "منى علي",
  "track": { "id": "track-secondary-1", "name": "الأول الثانوي" },
  "activity": "active",
  "lastActivityAt": "2026-11-30T08:15:00.000Z",
  "courses": [
    {
      "courseId": "course-algebra-sec1",
      "courseTitle": "الرياضيات — الأول الثانوي",
      "lessonsWatched": 4,
      "lessonsAvailable": 6,
      "progressPercent": 67,
      "quizResults": [
        {
          "assessmentId": "quiz-1",
          "title": "كويز المعادلات الخطية",
          "score": 9,
          "total": 10,
          "percentage": 90,
          "submittedAt": "2026-11-28T15:00:00.000Z"
        }
      ],
      "examResults": [
        {
          "assessmentId": "assessment-exam-open",
          "title": "امتحان منتصف الفصل",
          "score": 42,
          "total": 50,
          "percentage": 84,
          "submittedAt": "2026-11-29T12:00:00.000Z"
        }
      ],
      "homeworkResults": [
        {
          "assessmentId": "assessment-hw-1",
          "title": "الواجب الأول",
          "score": 18,
          "total": 20,
          "percentage": 90,
          "submittedAt": "2026-11-27T18:00:00.000Z"
        }
      ]
    }
  ],
  "purchases": [
    {
      "orderId": "order-completed-1",
      "orderNumber": "ORD-2026-00001",
      "productName": "باقة الجبر — الترم الأول",
      "amount": 500,
      "status": "completed",
      "purchasedAt": "2026-11-20T10:00:00.000Z"
    }
  ]
}
```

---

## 2. Teacher Free Grants

### `GET /api/teacher/students/:studentId/grants`

- **Auth:** approved `teacher` role required.
- **Capability flag:** `teacherGrants` (`true` in mock; `false` in live against current backend).
- Returns complimentary entitlements granted for this student on **this teacher's products only**:

```json
{
  "items": [
    {
      "id": "grant-1",
      "productId": "product-lesson-1",
      "productName": "حصة المعادلات الخطية",
      "courseTitle": "الرياضيات — الأول الثانوي",
      "source": "teacher_grant",
      "reason": "منحة تفوق دراسي",
      "grantedAt": "2026-11-25T11:00:00.000Z"
    }
  ]
}
```

### `POST /api/teacher/students/:studentId/grants`

- **Request body:** `{ "productId": "string", "reason": "string (min 3 chars)" }`
- Creates an entitlement with `source: "teacher_grant"` for one of the teacher's own active products only. Does **not** create an order, payment, or commission.
- **Response (`201 Created`):** the created grant record above.
- **Errors:**
  - `403 PRODUCT_NOT_OWNED_BY_TEACHER`
  - `409 GRANT_ALREADY_EXISTS`
  - `404 STUDENT_NOT_FOUND`

---

## 3. Star-Only Teacher Ratings

**Product rule:** Ratings are **stars only (1–5)** with **NO comment field** anywhere in requests or responses.

### `GET /api/teachers/:teacherId` (F5 extension)

Adds `canRate: boolean` alongside `ratingAverage: number | null` (null until `ratingCount >= 3`) and `ratingCount: number`. `canRate` is `true` only when the authenticated student has at least one completed paid order with this teacher (complimentary grants do not qualify).

### `GET /api/teachers/:teacherId/rating/me`

- **Auth:** `student` role required.
- **Response (`200 OK`):** `{ "stars": 5, "updatedAt": "2026-11-29T18:00:00.000Z" }` or `null` / `404` when the student has not rated this teacher yet.

### `PUT /api/teachers/:teacherId/rating`

- **Auth:** `student` role required.
- **Capability flag:** `ratingSubmit` (`true` in mock; `true` in live via adapter to `PUT /api/ratings/teachers/:teacherId`).
- **Request body:** `{ "stars": 1 | 2 | 3 | 4 | 5 }` (strict — `comment` is forbidden and never sent).
- **Response (`200 OK`):**

```json
{
  "rating": {
    "stars": 5,
    "updatedAt": "2026-11-30T10:05:00.000Z"
  },
  "summary": {
    "ratingAverage": 4.8,
    "ratingCount": 14
  }
}
```

- **Errors:**
  - `403 RATING_NOT_ALLOWED` (student has no completed paid order with this teacher)
  - `404 NOT_FOUND` (teacher does not exist or is not active/approved)

---

## 4. Current Backend Audit (`referencebackend/`)

- **Teacher students & grants:** No `/api/teacher/students*` routes exist. Entitlement grants live at `POST /api/entitlements/grants` and `GET /api/entitlements` (`referencebackend/src/modules/entitlement/entitlement.router.js:15-42`), restricted strictly to `[ADMIN, SUPER_ADMIN]`, use `source: "complimentary"` instead of `teacher_grant`, omit `PRODUCT_NOT_OWNED_BY_TEACHER` / `GRANT_ALREADY_EXISTS` / `STUDENT_NOT_FOUND` codes, and `getEntitlements` exposes `student.email` (`entitlement.controller.js:72`). `teacherStudents` and `teacherGrants` therefore default to `false` in live mode.
- **Ratings:** `ratingRouter` is mounted at `/api/ratings` (`bootStrap.js:69`):
  - `PUT /api/ratings/teachers/:teacherId` (`rating.router.js:12-19`, `rating.controller.js:21-50`) IS available to students with a completed order (`status: "approved"`), accepts `{ stars }` (with optional `comment` that our live adapter **never sends** and **always ignores** on responses), and returns `403` prose when ineligible (mapped by our adapter to `RATING_NOT_ALLOWED`).
  - `GET /api/teachers/:teacherId` (`teacher.controller.js:546-585`) already returns `ratingCount` and `ratingAverage` (`null` when `ratingCount < 3`), so `teacherRatings` stays `true`, **but** it is public-only and omits `canRate`.
  - No `GET /api/teachers/:teacherId/rating/me` exists (live adapter returns `null`), and `GET /api/ratings/teachers/:teacherId` still exposes `comment` publicly (`rating.controller.js:62`) — backend should remove `comment` from schema, validation, notifications, and responses, add `canRate` and `GET /api/teachers/:id/rating/me`, and return structured `RATING_NOT_ALLOWED`.
