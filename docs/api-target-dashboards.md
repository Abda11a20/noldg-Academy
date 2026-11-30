# Target API Contract: Role Dashboards (Student, Teacher, Admin)

This contract defines the three server-assembled dashboard endpoints consumed by the portal landing screens (`/student`, `/teacher`, `/admin`).

## Shared Rules

- **Server-assembled, single response per role:** Each dashboard loads from one endpoint so widgets render from a consistent point-in-time snapshot without client-side multi-endpoint joins.
- **No client arithmetic:** Every money amount (`amount`, `grossSales`, `platformFee`, `netAmount`), count, percentage (`watchedPercent`, `avgQuizPercent`, `avgExamPercent`, `reachedThresholdPercent`, `quizAverage`), and duration (`oldestAwaitingAgeSeconds`, `averageReviewSeconds`) is computed by the server and formatted verbatim on the client.
- **Server clock:** Every response carries ISO-8601 UTC `serverNow` and `generatedAt`.
- **Plain text & internal links only:** All titles and names are plain text; the client maps `id` and `type` values to internal routes and never navigates to server-supplied URLs.
- **Partial data tolerance:** Widget arrays may be empty (`[]`) or omitted when a user has no data yet; the UI must never crash.
- **Role isolation:** Each endpoint is strictly scoped to the authenticated role; wrong-role access returns `403 FORBIDDEN`.

---

## 1. Student Dashboard

### `GET /api/dashboard/student`

- **Auth:** `student` role required.
- **Capability flag:** `dashboardStudent` (`true` in mock; `false` in live against current backend).
- **Important:** There is **NO** `"missed lessons"` metric anywhere in this response.

```json
{
  "serverNow": "2026-11-30T10:00:00.000Z",
  "generatedAt": "2026-11-30T10:00:00.000Z",
  "profile": {
    "name": "منى علي",
    "track": { "id": "track-secondary-1", "name": "الأول الثانوي" }
  },
  "stats": {
    "lessonsWatched": 6,
    "lessonsAvailableNow": 9,
    "avgQuizPercent": 86,
    "avgExamPercent": 82,
    "examsTaken": 3,
    "examsNotTaken": 1
  },
  "continueWatching": [
    {
      "lessonId": "lesson-algebra-intro",
      "title": "المعادلات الخطية",
      "teacherName": "أ. نور حسن",
      "watchedPercent": 60,
      "windowEnd": "2026-12-03T21:59:59.000Z",
      "availability": "available"
    }
  ],
  "endingSoon": [
    {
      "lessonId": "lesson-algebra-ending",
      "title": "مراجعة الجبر السريعة",
      "teacherName": "أ. نور حسن",
      "watchedPercent": 35,
      "windowEnd": "2026-12-01T18:00:00.000Z",
      "availability": "ending_soon"
    }
  ],
  "openOrders": [
    {
      "orderId": "order-awaiting-soon",
      "orderNumber": "ORD-2026-00041",
      "productName": "باقة الجبر — الترم الأول",
      "status": "awaiting_payment",
      "amount": 500,
      "expiresAt": "2026-12-01T14:00:00.000Z"
    }
  ],
  "upcomingAssessments": [
    {
      "id": "assessment-exam-open",
      "title": "امتحان منتصف الفصل",
      "type": "exam",
      "windowStart": "2026-11-29T08:00:00.000Z",
      "windowEnd": "2026-12-02T20:00:00.000Z",
      "availability": "open"
    }
  ],
  "recentResults": [
    {
      "attemptId": "attempt-result-1",
      "assessmentId": "assessment-hw-1",
      "title": "الواجب الأول",
      "type": "homework",
      "score": 18,
      "total": 20,
      "percentage": 90,
      "submittedAt": "2026-11-28T16:00:00.000Z"
    }
  ],
  "myTeachers": [
    {
      "id": "teacher-nour",
      "name": "أ. نور حسن",
      "photoUrl": "https://res.cloudinary.com/demo/image/upload/teacher-nour.jpg",
      "newLessonsCount": 2
    }
  ]
}
```

- `continueWatching`: up to 3 lessons in progress.
- `endingSoon`: owned lessons not yet at their watch threshold whose window ends within 48 hours.
- `recentResults`: up to 5 visible (`resultsVisible === true`) graded attempts.
- `avgQuizPercent` / `avgExamPercent`: `number | null` (`null` when no graded quizzes/exams exist).

---

## 2. Teacher Dashboard

### `GET /api/dashboard/teacher`

- **Auth:** approved `teacher` role required.
- **Capability flag:** `dashboardTeacher` (`true` in mock; `false` in live against current backend).
- **Query params:**
  - `courseId` (optional string — omit for all teacher courses).
  - `period`: `"today" | "7d" | "30d"` (defaults to `"7d"`).
- **Scope note:** Held, earned, and paid ledger balances belong to the later finance phase and are **NOT** part of this contract.

```json
{
  "serverNow": "2026-11-30T10:00:00.000Z",
  "generatedAt": "2026-11-30T10:00:00.000Z",
  "period": "7d",
  "courseId": null,
  "courses": [{ "id": "course-algebra-sec1", "title": "الرياضيات — الأول الثانوي" }],
  "stats": {
    "studentsCount": 48,
    "newStudents": 6,
    "grossSales": 12000,
    "platformFee": 1200,
    "netAmount": 10800,
    "publishedLessons": 12,
    "examsCount": 3,
    "homeworkCount": 5,
    "ratingAverage": 4.8,
    "ratingCount": 14
  },
  "currentLessons": [
    {
      "lessonId": "lesson-algebra-intro",
      "courseId": "course-algebra-sec1",
      "title": "المعادلات الخطية",
      "windowStart": "2026-11-28T08:00:00.000Z",
      "windowEnd": "2026-12-03T21:59:59.000Z",
      "availability": "available",
      "viewersCount": 31
    }
  ],
  "latestSales": [
    {
      "orderId": "order-completed-1",
      "studentDisplayName": "منى علي",
      "productName": "باقة الجبر — الترم الأول",
      "amount": 500,
      "fee": 50,
      "net": 450,
      "createdAt": "2026-11-30T08:30:00.000Z"
    }
  ],
  "alerts": [
    {
      "id": "alert-1",
      "type": "video_failed",
      "messageKey": "video_failed",
      "entityId": "lesson-algebra-2",
      "courseId": "course-algebra-sec1",
      "title": "التحليل الجبري"
    }
  ],
  "lessonPerformance": [
    {
      "lessonId": "lesson-algebra-intro",
      "title": "المعادلات الخطية",
      "reachedThresholdPercent": 78,
      "quizAverage": 84
    }
  ],
  "recentAssessmentResults": [
    {
      "assessmentId": "assessment-exam-open",
      "courseId": "course-algebra-sec1",
      "title": "امتحان منتصف الفصل",
      "type": "exam",
      "submittedCount": 26,
      "averagePercent": 81
    }
  ]
}
```

- `stats.ratingAverage`: `number | null` (`null` until `ratingCount >= 3`).
- `latestSales`: displays `studentDisplayName` only — **never** student email or phone.
- `alerts[].type`: `"video_failed" | "video_purge_soon" | "assessment_closing_soon" | "orders_pending"`.

---

## 3. Admin Dashboard

### `GET /api/dashboard/admin`

- **Auth:** `admin` or `super_admin` role required.
- **Capability flag:** `dashboardAdmin` (`true` in mock; `false` in live against current backend).
- **Scope note:** Operational queue metrics only — **no** money totals and **no** student study/assessment data.

```json
{
  "serverNow": "2026-11-30T10:00:00.000Z",
  "generatedAt": "2026-11-30T10:00:00.000Z",
  "counters": {
    "ordersAwaiting": 5,
    "oldestAwaitingAgeSeconds": 14400,
    "ordersExpiringSoon": 2,
    "teacherApplicationsPending": 3,
    "deviceRequestsPending": 2
  },
  "today": {
    "registrations": 14,
    "ordersCreated": 9,
    "ordersApproved": 7,
    "ordersRejected": 1
  },
  "averageReviewSeconds": 2700
}
```

- `oldestAwaitingAgeSeconds` and `averageReviewSeconds` may be `null` when no pending/reviewed items exist.

---

## 4. Current Backend Status (`referencebackend/`)

Inspected `referencebackend/src/bootStrap.js` and `referencebackend/src/modules/`: **no dashboard module or `/api/dashboard/*` routes exist.** All three dashboard flags (`dashboardStudent`, `dashboardTeacher`, `dashboardAdmin`) default to `false` in live mode and render localized explanatory unavailable states with quick links to existing live screens.
