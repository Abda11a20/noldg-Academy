# ADR-026: Teacher-Student Contact Privacy and Star-Only Ratings

- **Status:** Accepted
- **Date:** 2026-11-30
- **Deciders:** Product & Frontend Architecture Team

## Context

In Step F10, teachers gain visibility into their enrolled students (`/teacher/students`, `/teacher/students/:studentId`) and the ability to grant complimentary access to their own products (`POST /teacher/students/:id/grants`). Simultaneously, students gain the ability to rate teachers on the teacher profile page (`/student/teachers/:teacherId`).

Two product privacy and moderation boundaries govern these surfaces:

1. **Teacher contact-PII isolation:** Teachers must never see a student's `email`, `phone`, or `parentPhone` — only the student's `displayName`, academic `track`, enrolled courses with this teacher, progress, assessment scores with this teacher, purchases from this teacher, and complimentary grants issued by this teacher. Notice that `referencebackend/src/modules/entitlement/entitlement.controller.js:72` currently populates `student.email` on `GET /api/entitlements`, creating a real leak risk if reused directly.
2. **Star-only ratings (1–5) without free-text comments:** Product removed rating comments to eliminate moderation abuse and spam. However, `referencebackend/src/modules/rating/` still accepts, persists, notifies, and publicly exposes a `comment` field. Furthermore, rating averages must remain hidden (`null`) until a teacher has received at least three ratings.

## Decision

1. **Strict Zod rejection of student contact PII on teacher endpoints:**
   - `TeacherStudentSummarySchema`, `TeacherStudentDetailSchema`, and `TeacherDashboardSaleItemSchema` in `packages/api/src/contracts/` use `.strict()` and omit `email`, `phone`, and `parentPhone`. If any backend payload unexpectedly includes student contact fields, validation fails closed (`RESPONSE_VALIDATION_FAILED`) rather than rendering PII in the teacher UI.
   - `TeacherStudentsPage` and `TeacherStudentDetailPage` render only contact-free columns and are guarded by automated unit and E2E assertions verifying no email or Egyptian phone pattern appears in the teacher DOM.
2. **Two-step confirmed teacher grants scoped to teacher-owned products:**
   - `GrantAccessDialog` fetches only the authenticated teacher's active products, requires a reason (`>= 3` trimmed characters), requires explicit confirmation via `ConfirmDialog`, and maps `PRODUCT_NOT_OWNED_BY_TEACHER`, `GRANT_ALREADY_EXISTS`, and `STUDENT_NOT_FOUND` to clear localized notices.
   - `teacherStudents` and `teacherGrants` remain `false` in live mode until `/api/teacher/students*` routes are built.
3. **Star-only rating workflow with comment stripping in the live adapter:**
   - `TeacherRatingCard` renders only the accessible 1–5 `Stars` input (zero `<textarea>` or text inputs).
   - `submitTeacherRating` works in live mode (`ratingSubmit: true`) against `PUT /api/ratings/teachers/:teacherId` by sending `{ stars }` only, stripping any returned `comment` field via `adaptLiveRatingSubmitResponse`, mapping HTTP `403` to `RATING_NOT_ALLOWED`, and hiding the average (`ratingAverage: null`) whenever `ratingCount < 3`.

## Consequences

- **Positive:** Defense-in-depth against backend PII leaks, zero unmoderated comment UI or payloads, and safe live interoperability with the existing rating write route while keeping unsupported teacher-student routes capability-gated.
- **Trade-offs:** Any backend change that adds undocumented fields to teacher-student responses will fail strict Zod validation until explicitly added to the contract (`docs/api-target-teacher-students.md`).
