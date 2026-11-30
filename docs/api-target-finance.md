# Target API Contract — Super Admin Finance & Teacher Earnings (Step F11)

This document defines the target backend contract for super-admin financial reporting (`GET /admin/finance/*`) and teacher earnings (`GET /teacher/earnings`).

- **Authorization:** Every `/admin/finance/*` route is strictly `SUPER_ADMIN` only. Plain `ADMIN`, `TEACHER`, and `STUDENT` tokens must receive `403 FORBIDDEN`.
- **Teacher scope:** `GET /teacher/earnings` is strictly `TEACHER` only and scoped to the authenticated teacher's own sales.
- **Server-authoritative numbers:** All currency totals, averages, fees, net amounts, approval rates, and counts are computed by the server in `Africa/Cairo` calendar boundaries. The frontend never performs money or percentage arithmetic.
- **Append-only ledger:** Financial ledger entries are immutable; there are NO edit, delete, or correction endpoints in this step.
- **Explicitly out of scope for F11:** Held, earned, and paid balances, teacher payouts, and cash handover records belong to a later phase and must NOT appear on `/admin/finance/*` or `/teacher/earnings`.

---

## 1. Super Admin Finance Summary

`GET /admin/finance/summary?from=YYYY-MM-DD&to=YYYY-MM-DD&teacherId=<id>`

- `from`, `to`: optional inclusive `Africa/Cairo` calendar dates (`YYYY-MM-DD`). Server defaults to last 30 days if omitted.
- `teacherId`: optional teacher ID filter.

### Response `200 OK`

```json
{
  "grossSales": 148500,
  "platformFee": 22275,
  "teachersShare": 126225,
  "ordersCount": 312,
  "averageOrderValue": 475.96,
  "approvalRatePercent": 91.4,
  "activeStudents": 248,
  "generatedAt": "2026-11-30T10:00:00.000Z",
  "serverNow": "2026-11-30T10:00:00.000Z"
}
```

---

## 2. Super Admin Time Series

`GET /admin/finance/series?metric=sales|registrations&from=YYYY-MM-DD&to=YYYY-MM-DD&teacherId=<id>`

- Returns daily points in `Africa/Cairo` dates (`YYYY-MM-DD`), ordered ascending.
- `metric=sales`: daily gross sales amount in EGP.
- `metric=registrations`: daily new student registrations count.

### Response `200 OK`

```json
{
  "metric": "sales",
  "from": "2026-11-01",
  "to": "2026-11-30",
  "points": [
    { "date": "2026-11-01", "value": 4200 },
    { "date": "2026-11-02", "value": 5150 }
  ]
}
```

---

## 3. Super Admin Breakdown

`GET /admin/finance/breakdown?by=teacher|system&from=YYYY-MM-DD&to=YYYY-MM-DD`

### Response `200 OK` (`by=teacher`)

```json
{
  "by": "teacher",
  "rows": [
    {
      "id": "teacher-1",
      "name": "أ. أحمد حسن — Ahmed Hassan",
      "studentsCount": 84,
      "amount": 32400
    }
  ]
}
```

### Response `200 OK` (`by=system`)

```json
{
  "by": "system",
  "rows": [
    { "system": "general", "amount": 112000 },
    { "system": "azhar", "amount": 36500 }
  ]
}
```

---

## 4. Super Admin Append-Only Ledger

`GET /admin/finance/ledger?from=&to=&teacherId=&studentId=&type=sale|platform_fee|teacher_share&orderNumber=&page=1&pageSize=20`

- `type`: optional filter in `sale | platform_fee | teacher_share`.
- `orderNumber`: optional exact or prefix search.
- Read-only; no `POST`/`PATCH`/`DELETE` endpoints.

### Response `200 OK`

```json
{
  "items": [
    {
      "id": "led-001",
      "type": "sale",
      "amount": 500,
      "orderNumber": "ORD-2026-00101",
      "teacher": { "id": "teacher-1", "name": "أ. أحمد حسن — Ahmed Hassan" },
      "studentDisplayName": "منى علي — Mona Ali",
      "createdAt": "2026-11-30T09:15:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 240
}
```

---

## 5. Super Admin Teacher Statement (Per-Student Breakdown)

`GET /admin/finance/teachers/:teacherId?from=YYYY-MM-DD&to=YYYY-MM-DD`

### Response `200 OK`

```json
{
  "teacher": { "id": "teacher-1", "name": "أ. أحمد حسن — Ahmed Hassan" },
  "grossSales": 32400,
  "platformFee": 4860,
  "teachersShare": 27540,
  "students": [
    {
      "studentId": "student-1",
      "studentDisplayName": "منى علي — Mona Ali",
      "ordersCount": 3,
      "amount": 1450
    }
  ]
}
```

---

## 6. Teacher Earnings (`TEACHER` Only)

`GET /teacher/earnings?from=YYYY-MM-DD&to=YYYY-MM-DD&courseId=<id>&page=1&pageSize=20`

- Scoped strictly to the authenticated teacher.
- Does NOT expose student `email`, `phone`, or `parentPhone`.
- Does NOT include held, earned, or paid balances or payouts.

### Response `200 OK`

```json
{
  "summary": {
    "grossSales": 18500,
    "platformFee": 2775,
    "netAmount": 15725,
    "commissionPercentApplied": 15
  },
  "courses": [
    { "id": "course-general-secondary-1", "title": "Mathematics — الرياضيات (الأول الثانوي)" }
  ],
  "sales": {
    "items": [
      {
        "orderId": "order-101",
        "orderNumber": "ORD-2026-00101",
        "studentDisplayName": "منى علي — Mona Ali",
        "productName": "Foundations package — باقة التأسيس",
        "amount": 500,
        "fee": 75,
        "net": 425,
        "createdAt": "2026-11-30T09:15:00.000Z"
      }
    ],
    "page": 1,
    "pageSize": 20,
    "total": 37
  }
}
```

---

## 7. Current `referencebackend/` Gaps

- No `/api/admin/finance/*` or `/api/teacher/earnings` routes exist (`referencebackend/src/bootStrap.js`).
- `/api/ledger` (`ledger.router.js`) exposes `GET /api/ledger`, `GET /api/ledger/reports`, `GET /api/ledger/balances`, and `POST /api/ledger/payouts` using `type: sale | teacher_payout` with decimal string amounts and without `platform_fee`/`teacher_share` entry rows, `registrations` series, `by=system` breakdown, `averageOrderValue`, `approvalRatePercent`, or `activeStudents`.
- Capability flags `financeSummary`, `financeSeries`, `financeBreakdown`, `financeLedger`, and `teacherEarnings` default to `false` in live mode.
