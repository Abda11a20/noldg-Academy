# Target API: student assessments and attempts

This document defines the frontend target contract for student-facing exams, homework, and lesson quizzes. The backend remains the sole authority for eligibility, targeting, quiz unlock thresholds, question order, shuffling, random pools, attempt deadlines, autosave sequencing, tab-leave enforcement, scoring, and result visibility.

## Student assessments

### Summary model

```json
{
  "id": "assessment-exam-open",
  "title": "Midterm algebra exam",
  "type": "exam",
  "course": { "id": "course-1", "name": "Mathematics" },
  "teacher": { "id": "teacher-1", "name": "Nour Hassan" },
  "windowStart": "2026-11-29T08:00:00.000Z",
  "windowEnd": "2026-11-30T20:00:00.000Z",
  "durationMinutes": 60,
  "questionCount": 10,
  "availability": "open",
  "attemptsUsed": 0,
  "maxAttempts": 2,
  "currentAttemptId": null,
  "resultsVisible": false,
  "resultsAvailableAt": "2026-11-30T20:00:00.000Z",
  "maxTabLeaves": 3,
  "showResults": "after_close",
  "serverNow": "2026-11-29T10:00:00.000Z"
}
```

- `type`: `"exam" | "homework" | "quiz"` (the `/me/assessments` filter supports `"exam" | "homework"`; lesson quizzes enter from the lesson detail).
- `availability` (server-decided): `"open" | "upcoming" | "submitted" | "closed"`.
- A student assessment detail response (`GET /me/assessments/:assessmentId`) returns the same summary fields plus plain-text rule summaries (`rules?: string[]`), `canStart`, optional `blockReason` (`"ASSESSMENT_NOT_OPEN" | "ASSESSMENT_NOT_TARGETED" | "ATTEMPT_LIMIT_REACHED" | "QUIZ_NOT_UNLOCKED"`), and `pastAttempts` (summary entries with scores only when `resultsVisible` is true). Correct answers are NEVER included.

## Attempts

### Start or resume (`POST /attempts`)

Request: `{ "assessmentId": "assessment-exam-open" }`.

Response (`201` created or `200` resumed):

```json
{
  "id": "attempt-101",
  "assessmentId": "assessment-exam-open",
  "assessmentTitle": "Midterm algebra exam",
  "type": "exam",
  "status": "in_progress",
  "startedAt": "2026-11-29T10:00:00.000Z",
  "deadlineAt": "2026-11-29T11:00:00.000Z",
  "serverNow": "2026-11-29T10:00:00.000Z",
  "questions": [
    {
      "id": "aq-1",
      "position": 0,
      "text": "What is 2 + 2?",
      "imageUrl": "https://res.cloudinary.com/example/q1.png",
      "options": [{ "text": "3" }, { "text": "4" }]
    }
  ],
  "answers": [{ "questionId": "aq-1", "selectedIndex": null }],
  "lastSequence": 0,
  "tabLeaves": 0,
  "maxTabLeaves": 3
}
```

- The server alone decides question selection, shuffling, and option order, and freezes them into the attempt snapshot. The client renders questions and options in exact server order and never reorders them.
- If the student already has an `in_progress` attempt for the assessment, `POST /attempts` returns that open attempt (resume).
- For a lesson quiz, there is no timer; `deadlineAt` is the lesson window end (or omitted when the lesson has no separate countdown deadline).
- Correct answers and explanations are NEVER returned while an attempt is open.

### Autosave (`PATCH /attempts/:attemptId/answers`)

Request:

```json
{
  "sequence": 1,
  "answers": [{ "questionId": "aq-1", "selectedIndex": 1 }],
  "tabLeaves": 1
}
```

Response (`200`):

```json
{
  "lastSequence": 1,
  "savedAt": "2026-11-29T10:01:00.000Z",
  "deadlineAt": "2026-11-29T11:00:00.000Z",
  "serverNow": "2026-11-29T10:01:00.000Z",
  "status": "in_progress"
}
```

- `sequence` increments monotonically (`1, 2, ...`). Duplicate or older sequences (`<= lastSequence`) are ignored idempotently by the target server; a gap jump (`> lastSequence + 1`) returns `409 SEQUENCE_CONFLICT`.
- If `tabLeaves` reaches `maxTabLeaves`, the server auto-submits the attempt and returns `409 ATTEMPT_AUTO_SUBMITTED`.
- If the deadline has passed or the assessment was closed, the server rejects writes with `409 DEADLINE_PASSED` or `409 ATTEMPT_CLOSED`.

### Submit (`POST /attempts/:attemptId/submit`)

Request: `{ "sequence"?: 2, "answers"?: [{ "questionId": "aq-1", "selectedIndex": 1 }] }`.

Response (`200`, idempotent):

```json
{
  "id": "attempt-101",
  "status": "submitted",
  "submittedAt": "2026-11-29T10:20:00.000Z",
  "submitReason": "manual",
  "resultsVisible": false,
  "resultsAvailableAt": "2026-11-30T20:00:00.000Z"
}
```

- When `resultsVisible` is `true`, `score` and `total` are included. When `resultsVisible` is `false`, `score` and `total` are omitted until `resultsAvailableAt`.

### Attempt detail and review (`GET /attempts/:attemptId`)

- Returns attempt state (`id`, `assessmentId`, `assessmentTitle`, `type`, `status`, `startedAt`, `deadlineAt?`, `submittedAt?`, `submitReason?`, `serverNow`, `lastSequence`, `tabLeaves`, `maxTabLeaves?`, `resultsVisible`, `resultsAvailableAt?`, `score?`, `total?`).
- When `status === "in_progress"`, returns frozen `questions` and `answers` (without `correctIndex` or `explanation`).
- When finalized and `resultsVisible === true`, includes `review`: array of `{ question, selectedIndex, correctIndex, explanation? }`.
- When finalized and `resultsVisible === false`, omits `review`, `score`, and `total` and provides `resultsAvailableAt`.

### Routes

| Method | Route                           | Purpose                            | Request                                               | Response                                                       |
| ------ | ------------------------------- | ---------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------- |
| GET    | `/me/assessments`               | Student assessment list            | `page`, `pageSize`, `type`, `status`, `courseId`, `q` | `{items, page, pageSize, total, serverNow}`                    |
| GET    | `/me/assessments/:assessmentId` | Student assessment intro & history | —                                                     | Summary, rules, eligibility, past attempts                     |
| POST   | `/attempts`                     | Start or resume attempt            | `{assessmentId}`                                      | `201` or `200` frozen attempt                                  |
| PATCH  | `/attempts/:attemptId/answers`  | Ordered autosave + tab leaves      | `{sequence, answers, tabLeaves?}`                     | `{lastSequence, savedAt, deadlineAt?, serverNow, status}`      |
| POST   | `/attempts/:attemptId/submit`   | Idempotent final submission        | `{sequence?, answers?}`                               | `{id, status, submittedAt, submitReason, resultsVisible, ...}` |
| GET    | `/attempts/:attemptId`          | Open state or gated review         | —                                                     | Open attempt or finalized result + conditional review          |
| GET    | `/me/attempts`                  | Student's past results list        | `page`, `pageSize`, `type`, `courseId`, `q`           | `{items, page, pageSize, total, serverNow}`                    |

### Error codes

`ASSESSMENT_NOT_OPEN`, `ASSESSMENT_NOT_TARGETED`, `ATTEMPT_LIMIT_REACHED`, `ATTEMPT_CLOSED`, `DEADLINE_PASSED`, `SEQUENCE_CONFLICT`, `ATTEMPT_AUTO_SUBMITTED`, `QUIZ_NOT_UNLOCKED`.

## Verified current backend differences (`referencebackend/`)

Inspection of `referencebackend/src/modules/assessment/` and `referencebackend/src/modules/attempt/` found the following concrete differences from assumptions and from the target contract (recorded in `docs/contract-differences.md`):

1. **`GET /api/assessments/my` is teacher-only (`roles.TEACHER`), NOT a student list.** Students only have `GET /api/assessments/courses/:courseId` (unfiltered, unpaginated, no `attemptsUsed`/`currentAttemptId`/`resultsVisible`/`serverNow`). No cross-course `/me/assessments` route exists.
2. **`GET /api/attempts` is manager-only (`TEACHER`, `ADMIN`, `SUPER_ADMIN`), NOT a student list.** There is no `/me/attempts` route; students can only fetch `GET /api/assessments/:assessmentId/my-attempt` or `GET /api/attempts/:attemptId` (and `loadAccessibleAttempt` rejects non-latest attempts with `404`).
3. **`PATCH /api/attempts/:attemptId/answers` is NOT idempotent on duplicate sequences:** `saveAttemptAnswers` requires strictly `body.sequence === attempt.lastSequence + 1` and returns `409` on duplicates as well as gaps. It expects `{ assessmentQuestionId, answer }` with at least one entry, and has no `tabLeaves` field.
4. **`POST /api/attempts/:attemptId/submit`** accepts `sequence` and `answers` only together (`.and("sequence", "answers")`) and is idempotent when already submitted.
5. **Deadline and clock:** `formatAttempt` DOES compute and return `expiresAt` (`getAttemptDeadline`), which the live adapter maps to `deadlineAt` (`attemptDeadlineField` is `true` in live mode). However, `serverNow` is NOT returned on any assessment or attempt response.
6. **Results visibility and review:** `formatAttempt(attempt, student = true)` never returns `correctAnswer` or `explanation` even after grading, and assessments have no `showResults` / `resultsVisible` / `resultsAvailableAt` fields. `submissionReason` uses `"manual" | "timeout" | "assessment_closed"` rather than `"manual" | "auto"`.
7. **Quiz unlock errors:** `assertAssessmentStudentAccess` throws a `403` error with a prose string rather than a machine-readable `QUIZ_NOT_UNLOCKED` code.

Accordingly, `studentAssessmentList`, `attemptTabLeaves`, `resultsVisibility`, `quizUnlockState`, and `meAttemptsList` remain `false` in live mode, while `attemptDeadlineField` is `true` (backed by `expiresAt`).
