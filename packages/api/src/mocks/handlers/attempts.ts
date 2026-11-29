import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import {
  AutosaveAnswersInputSchema,
  AutosaveAnswersResponseSchema,
  MyAttemptListSchema,
  StartAttemptInputSchema,
  StudentAssessmentListSchema,
  SubmitAttemptInputSchema,
} from "../../contracts/attempts";
import {
  MOCK_INITIAL_STUDENT_ATTEMPTS,
  MOCK_STUDENT_ASSESSMENTS,
  type MockStudentAssessmentSeed,
  type MockStudentAttemptRecord,
} from "../fixtures/attempts";
import {
  buildStudentAssessmentView,
  finalizeMockAttempt,
  isAttemptExpired,
  mergeAttemptAnswers,
  toAssessmentSummary,
  toAttemptDetailResponse,
  toMyAttemptSummary,
  toOpenAttemptResponse,
  toSubmitResponse,
} from "./attempts-engine";
import { mockActiveStudentSession } from "../state";

let seeds = structuredClone(MOCK_STUDENT_ASSESSMENTS);
let attempts = structuredClone(MOCK_INITIAL_STUDENT_ATTEMPTS);
let attemptCounter = 100;

/** Resets stateful student assessment and attempt mock fixtures between test cases. */
export function resetAttemptMockState(): void {
  seeds = structuredClone(MOCK_STUDENT_ASSESSMENTS);
  attempts = structuredClone(MOCK_INITIAL_STUDENT_ATTEMPTS);
  attemptCounter = 100;
}

function replaceAttempt(updated: MockStudentAttemptRecord): void {
  attempts = attempts.map((item) => (item.id === updated.id ? updated : item));
}

function computeDeadline(seed: MockStudentAssessmentSeed, nowMs: number): string | undefined {
  if (seed.type === "quiz") return undefined;
  const candidates: number[] = [];
  if (seed.shortDurationSeconds) candidates.push(nowMs + seed.shortDurationSeconds * 1000);
  else if (seed.durationMinutes) candidates.push(nowMs + seed.durationMinutes * 60_000);
  if (seed.windowEnd) candidates.push(Date.parse(seed.windowEnd));
  if (!candidates.length) return undefined;
  return new Date(Math.min(...candidates)).toISOString();
}

function matchesOptional(actual: string, expected: string | null): boolean {
  return !expected || actual === expected;
}

function matchesAssessmentQuery(
  item: ReturnType<typeof buildStudentAssessmentView>,
  url: URL,
): boolean {
  const search = url.searchParams.get("q")?.trim().toLocaleLowerCase("en");
  const titleMatches = !search || item.title.toLocaleLowerCase("en").includes(search);
  return (
    item.type !== "quiz" &&
    titleMatches &&
    matchesOptional(item.type, url.searchParams.get("type")) &&
    matchesOptional(item.availability, url.searchParams.get("status")) &&
    matchesOptional(item.course.id, url.searchParams.get("courseId"))
  );
}

function createMockAttempt(
  seed: MockStudentAssessmentSeed,
  nowMs: number,
): MockStudentAttemptRecord {
  const nowIso = new Date(nowMs).toISOString();
  const deadlineAt = computeDeadline(seed, nowMs);
  return {
    id: `attempt-student-${++attemptCounter}`,
    assessmentId: seed.id,
    assessmentTitle: seed.title,
    type: seed.type,
    course: seed.course,
    teacher: seed.teacher,
    status: "in_progress",
    startedAt: nowIso,
    ...(deadlineAt ? { deadlineAt } : {}),
    submittedAt: null,
    submitReason: null,
    lastSequence: 0,
    tabLeaves: 0,
    ...(seed.maxTabLeaves === undefined ? {} : { maxTabLeaves: seed.maxTabLeaves }),
    showResults: seed.showResults,
    ...(seed.resultsAvailableAt ? { resultsAvailableAt: seed.resultsAvailableAt } : {}),
    questions: structuredClone(seed.questions),
    answers: seed.questions.map((question) => ({ questionId: question.id, selectedIndex: null })),
  };
}

function startOrResume(seed: MockStudentAssessmentSeed, nowMs: number) {
  const nowIso = new Date(nowMs).toISOString();
  const existingOpen = attempts.find(
    (entry) => entry.assessmentId === seed.id && entry.status === "in_progress",
  );
  if (existingOpen && !isAttemptExpired(existingOpen, nowMs)) {
    return HttpResponse.json(toOpenAttemptResponse(existingOpen, nowIso));
  }
  if (existingOpen) replaceAttempt(finalizeMockAttempt(existingOpen, "auto", nowIso));
  const view = buildStudentAssessmentView(seed, attempts, nowMs);
  if (!view.canStart) {
    const code = view.blockReason ?? "ASSESSMENT_NOT_OPEN";
    const status = code === "ASSESSMENT_NOT_TARGETED" || code === "QUIZ_NOT_UNLOCKED" ? 403 : 409;
    return HttpResponse.json({ error: { code } }, { status });
  }
  const created = createMockAttempt(seed, nowMs);
  attempts.unshift(created);
  return HttpResponse.json(toOpenAttemptResponse(created, nowIso), { status: 201 });
}

function autosaveJson(attempt: MockStudentAttemptRecord, nowIso: string) {
  return HttpResponse.json(
    AutosaveAnswersResponseSchema.parse({
      lastSequence: attempt.lastSequence,
      savedAt: nowIso,
      ...(attempt.deadlineAt ? { deadlineAt: attempt.deadlineAt } : {}),
      serverNow: nowIso,
      status: attempt.status,
    }),
  );
}

function handleAutosave(attempt: MockStudentAttemptRecord, body: unknown, nowMs: number) {
  const nowIso = new Date(nowMs).toISOString();
  if (attempt.status !== "in_progress") {
    return HttpResponse.json({ error: { code: "ATTEMPT_CLOSED" } }, { status: 409 });
  }
  if (isAttemptExpired(attempt, nowMs)) {
    replaceAttempt(finalizeMockAttempt(attempt, "auto", nowIso));
    return HttpResponse.json({ error: { code: "DEADLINE_PASSED" } }, { status: 409 });
  }
  const parsed = AutosaveAnswersInputSchema.safeParse(body);
  if (!parsed.success) {
    return HttpResponse.json({ error: { code: "VALIDATION_ERROR" } }, { status: 400 });
  }
  if (parsed.data.sequence <= attempt.lastSequence) return autosaveJson(attempt, nowIso);
  if (parsed.data.sequence > attempt.lastSequence + 1) {
    return HttpResponse.json({ error: { code: "SEQUENCE_CONFLICT" } }, { status: 409 });
  }
  const nextTabLeaves = parsed.data.tabLeaves ?? attempt.tabLeaves;
  const updated: MockStudentAttemptRecord = {
    ...attempt,
    lastSequence: parsed.data.sequence,
    answers: mergeAttemptAnswers(attempt.answers, parsed.data.answers),
    tabLeaves: nextTabLeaves,
  };
  if (updated.maxTabLeaves !== undefined && nextTabLeaves >= updated.maxTabLeaves) {
    replaceAttempt(finalizeMockAttempt(updated, "auto", nowIso));
    return HttpResponse.json({ error: { code: "ATTEMPT_AUTO_SUBMITTED" } }, { status: 409 });
  }
  replaceAttempt(updated);
  return autosaveJson(updated, nowIso);
}

export const attemptHandlers = [
  http.get(`${API_BASE_URL}/me/assessments`, ({ request }) => {
    const url = new URL(request.url);
    const scenario = url.searchParams.get("scenario");
    if (scenario === "error")
      return HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 503 });
    if (scenario === "forbidden")
      return HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });
    const nowMs = Date.now();
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
    const matching = mockActiveStudentSession.isNewlyRegistered
      ? []
      : seeds
          .map((seed) => buildStudentAssessmentView(seed, attempts, nowMs))
          .filter((item) => matchesAssessmentQuery(item, url))
          .map(toAssessmentSummary);
    return HttpResponse.json(
      StudentAssessmentListSchema.parse({
        items: matching.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        total: matching.length,
        serverNow: new Date(nowMs).toISOString(),
      }),
    );
  }),
  http.get(`${API_BASE_URL}/me/assessments/:assessmentId`, ({ params }) => {
    const seed = seeds.find((item) => item.id === String(params.assessmentId));
    if (!seed) return HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
    return HttpResponse.json(buildStudentAssessmentView(seed, attempts, Date.now()));
  }),
  http.post(`${API_BASE_URL}/attempts`, async ({ request }) => {
    const parsed = StartAttemptInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return HttpResponse.json({ error: { code: "VALIDATION_ERROR" } }, { status: 400 });
    }
    const seed = seeds.find((item) => item.id === parsed.data.assessmentId);
    if (!seed) return HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
    return startOrResume(seed, Date.now());
  }),
  http.patch(`${API_BASE_URL}/attempts/:attemptId/answers`, async ({ params, request }) => {
    const attempt = attempts.find((item) => item.id === String(params.attemptId));
    if (!attempt) return HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
    return handleAutosave(attempt, await request.json(), Date.now());
  }),
  http.post(`${API_BASE_URL}/attempts/:attemptId/submit`, async ({ params, request }) => {
    const attempt = attempts.find((item) => item.id === String(params.attemptId));
    if (!attempt) return HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
    const parsed = SubmitAttemptInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return HttpResponse.json({ error: { code: "VALIDATION_ERROR" } }, { status: 400 });
    }
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let working = attempt;
    if (working.status === "in_progress") {
      if (parsed.data.answers?.length) {
        working = {
          ...working,
          answers: mergeAttemptAnswers(working.answers, parsed.data.answers),
          lastSequence: Math.max(
            working.lastSequence,
            parsed.data.sequence ?? working.lastSequence,
          ),
        };
      }
      const reason = isAttemptExpired(working, nowMs) ? "auto" : "manual";
      working = finalizeMockAttempt(working, reason, nowIso);
      replaceAttempt(working);
    }
    return HttpResponse.json(toSubmitResponse(working, nowMs));
  }),
  http.get(`${API_BASE_URL}/attempts/:attemptId`, ({ params }) => {
    const attempt = attempts.find((item) => item.id === String(params.attemptId));
    if (!attempt) return HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
    const nowMs = Date.now();
    let current = attempt;
    if (current.status === "in_progress" && isAttemptExpired(current, nowMs)) {
      current = finalizeMockAttempt(current, "auto", new Date(nowMs).toISOString());
      replaceAttempt(current);
    }
    return HttpResponse.json(toAttemptDetailResponse(current, nowMs));
  }),
  http.get(`${API_BASE_URL}/me/attempts`, ({ request }) => {
    const url = new URL(request.url);
    const nowMs = Date.now();
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
    const type = url.searchParams.get("type");
    const courseId = url.searchParams.get("courseId");
    const search = url.searchParams.get("q")?.trim().toLocaleLowerCase("en");
    const finalized = mockActiveStudentSession.isNewlyRegistered
      ? []
      : attempts
          .filter((item) => item.status !== "in_progress")
          .filter(
            (item) => (!type || item.type === type) && (!courseId || item.course.id === courseId),
          )
          .filter(
            (item) => !search || item.assessmentTitle.toLocaleLowerCase("en").includes(search),
          )
          .map((item) => toMyAttemptSummary(item, nowMs));
    return HttpResponse.json(
      MyAttemptListSchema.parse({
        items: finalized.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        total: finalized.length,
        serverNow: new Date(nowMs).toISOString(),
      }),
    );
  }),
];
