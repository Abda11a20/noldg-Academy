import {
  StudentAssessmentDetailSchema,
  StudentAssessmentSummarySchema,
  StudentAttemptDetailSchema,
  StudentAttemptSchema,
  SubmitAttemptResponseSchema,
  type AttemptAnswer,
  type AttemptQuestion,
  type MyAttemptSummary,
  type StudentAssessmentDetail,
  type StudentAssessmentSummary,
  type StudentAttempt,
  type StudentAttemptDetail,
  type SubmitAttemptResponse,
} from "../../contracts/attempts";
import type {
  MockFrozenQuestion,
  MockStudentAssessmentSeed,
  MockStudentAttemptRecord,
} from "../fixtures/attempts";

function stripQuestionKeys(questions: MockFrozenQuestion[]): AttemptQuestion[] {
  return questions.map(({ id, position, text, imageUrl, options }) => ({
    id,
    position,
    text,
    ...(imageUrl ? { imageUrl } : {}),
    options,
  }));
}

function computeAttemptScore(attempt: MockStudentAttemptRecord): {
  score: number;
  total: number;
} {
  let score = 0;
  for (const question of attempt.questions) {
    const answer = attempt.answers.find((entry) => entry.questionId === question.id);
    if (answer && answer.selectedIndex === question.correctIndex) score += 1;
  }
  return { score, total: attempt.questions.length };
}

function isAttemptResultVisible(attempt: MockStudentAttemptRecord, nowMs: number): boolean {
  if (attempt.status === "in_progress") return false;
  if (attempt.showResults === "immediate") return true;
  if (!attempt.resultsAvailableAt) return true;
  return Date.parse(attempt.resultsAvailableAt) <= nowMs;
}

/** Checks whether an open attempt has crossed its server-side deadline. */
export function isAttemptExpired(attempt: MockStudentAttemptRecord, nowMs: number): boolean {
  return Boolean(attempt.deadlineAt && Date.parse(attempt.deadlineAt) <= nowMs);
}

/** Merges incoming answers into an attempt's answer array without losing untouched items. */
export function mergeAttemptAnswers(
  current: AttemptAnswer[],
  incoming: AttemptAnswer[],
): AttemptAnswer[] {
  const byId = new Map(current.map((entry) => [entry.questionId, entry.selectedIndex]));
  for (const entry of incoming) byId.set(entry.questionId, entry.selectedIndex);
  return Array.from(byId.entries()).map(([questionId, selectedIndex]) => ({
    questionId,
    selectedIndex,
  }));
}

/** Finalizes an in-progress attempt idempotently using the server's clock and visibility rules. */
export function finalizeMockAttempt(
  attempt: MockStudentAttemptRecord,
  reason: "manual" | "auto",
  nowIso: string,
): MockStudentAttemptRecord {
  if (attempt.status !== "in_progress") return attempt;
  const visible = attempt.showResults === "immediate";
  return {
    ...attempt,
    status: visible ? "graded" : "submitted",
    submittedAt: nowIso,
    submitReason: reason,
  };
}

/** Formats an open attempt response strictly excluding correct answers. */
export function toOpenAttemptResponse(
  attempt: MockStudentAttemptRecord,
  nowIso: string,
): StudentAttempt {
  return StudentAttemptSchema.parse({
    id: attempt.id,
    assessmentId: attempt.assessmentId,
    assessmentTitle: attempt.assessmentTitle,
    type: attempt.type,
    status: attempt.status,
    startedAt: attempt.startedAt,
    ...(attempt.deadlineAt ? { deadlineAt: attempt.deadlineAt } : {}),
    serverNow: nowIso,
    questions: stripQuestionKeys(attempt.questions),
    answers: attempt.answers,
    lastSequence: attempt.lastSequence,
    tabLeaves: attempt.tabLeaves,
    ...(attempt.maxTabLeaves === undefined ? {} : { maxTabLeaves: attempt.maxTabLeaves }),
  });
}

/** Formats a submit response withholding scores when resultsVisible is false. */
export function toSubmitResponse(
  attempt: MockStudentAttemptRecord,
  nowMs: number,
): SubmitAttemptResponse {
  const resultsVisible = isAttemptResultVisible(attempt, nowMs);
  const graded = resultsVisible ? computeAttemptScore(attempt) : undefined;
  return SubmitAttemptResponseSchema.parse({
    id: attempt.id,
    status: attempt.status === "graded" ? "graded" : "submitted",
    submittedAt: attempt.submittedAt ?? new Date(nowMs).toISOString(),
    submitReason: attempt.submitReason ?? "manual",
    resultsVisible,
    ...(attempt.resultsAvailableAt ? { resultsAvailableAt: attempt.resultsAvailableAt } : {}),
    ...(graded ? { score: graded.score, total: graded.total } : {}),
  });
}

/** Formats GET /attempts/:attemptId exposing review and score ONLY when finalized and visible. */
export function toAttemptDetailResponse(
  attempt: MockStudentAttemptRecord,
  nowMs: number,
): StudentAttemptDetail {
  const nowIso = new Date(nowMs).toISOString();
  const resultsVisible = isAttemptResultVisible(attempt, nowMs);
  const graded = resultsVisible ? computeAttemptScore(attempt) : undefined;
  const open = attempt.status === "in_progress";
  return StudentAttemptDetailSchema.parse({
    id: attempt.id,
    assessmentId: attempt.assessmentId,
    assessmentTitle: attempt.assessmentTitle,
    type: attempt.type,
    status: attempt.status,
    startedAt: attempt.startedAt,
    ...(attempt.deadlineAt ? { deadlineAt: attempt.deadlineAt } : {}),
    submittedAt: attempt.submittedAt,
    submitReason: attempt.submitReason,
    serverNow: nowIso,
    lastSequence: attempt.lastSequence,
    tabLeaves: attempt.tabLeaves,
    ...(attempt.maxTabLeaves === undefined ? {} : { maxTabLeaves: attempt.maxTabLeaves }),
    resultsVisible,
    ...(attempt.resultsAvailableAt ? { resultsAvailableAt: attempt.resultsAvailableAt } : {}),
    ...(graded ? { score: graded.score, total: graded.total } : {}),
    ...(open ? { questions: stripQuestionKeys(attempt.questions), answers: attempt.answers } : {}),
    ...(resultsVisible
      ? {
          review: attempt.questions.map((question) => ({
            question: stripQuestionKeys([question])[0]!,
            selectedIndex:
              attempt.answers.find((entry) => entry.questionId === question.id)?.selectedIndex ??
              null,
            correctIndex: question.correctIndex,
            explanation: question.explanation,
          })),
        }
      : {}),
  });
}

/** Formats a finalized attempt row for GET /me/attempts. */
export function toMyAttemptSummary(
  attempt: MockStudentAttemptRecord,
  nowMs: number,
): MyAttemptSummary {
  const resultsVisible = isAttemptResultVisible(attempt, nowMs);
  const graded = resultsVisible ? computeAttemptScore(attempt) : undefined;
  return {
    id: attempt.id,
    assessmentId: attempt.assessmentId,
    assessmentTitle: attempt.assessmentTitle,
    type: attempt.type,
    course: attempt.course,
    teacher: attempt.teacher,
    status: attempt.status === "graded" ? "graded" : "submitted",
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt ?? new Date(nowMs).toISOString(),
    submitReason: attempt.submitReason ?? "manual",
    resultsVisible,
    ...(attempt.resultsAvailableAt ? { resultsAvailableAt: attempt.resultsAvailableAt } : {}),
    ...(graded ? { score: graded.score, total: graded.total } : {}),
  };
}

function toPastAttemptRow(item: MockStudentAttemptRecord, nowMs: number) {
  const visible = isAttemptResultVisible(item, nowMs);
  const graded = visible ? computeAttemptScore(item) : undefined;
  return {
    id: item.id,
    status: item.status,
    startedAt: item.startedAt,
    submittedAt: item.submittedAt,
    submitReason: item.submitReason,
    resultsVisible: visible,
    ...(item.resultsAvailableAt ? { resultsAvailableAt: item.resultsAvailableAt } : {}),
    ...(graded ? { score: graded.score, total: graded.total } : {}),
  };
}

function resolveEligibility(seed: MockStudentAssessmentSeed, hasOpen: boolean, used: number) {
  const reachedLimit = !hasOpen && used >= seed.maxAttempts;
  const availability =
    seed.availability === "open" && reachedLimit ? "submitted" : seed.availability;
  const blockReason = seed.blockReason ?? (reachedLimit ? "ATTEMPT_LIMIT_REACHED" : undefined);
  const canStart = hasOpen || (seed.canStart && !reachedLimit);
  return { availability, blockReason, canStart };
}

/** Rebuilds student assessment summary fields from live mock attempt history. */
export function buildStudentAssessmentView(
  seed: MockStudentAssessmentSeed,
  attempts: MockStudentAttemptRecord[],
  nowMs: number,
): StudentAssessmentDetail {
  const related = attempts.filter((item) => item.assessmentId === seed.id);
  const open = related.find((item) => item.status === "in_progress");
  const used = Math.max(seed.attemptsUsed, related.length);
  const eligibility = resolveEligibility(seed, open !== undefined, used);
  const pastAttempts = related.length
    ? related.map((item) => toPastAttemptRow(item, nowMs))
    : seed.pastAttempts;
  return StudentAssessmentDetailSchema.parse({
    ...seed,
    availability: eligibility.availability,
    attemptsUsed: used,
    currentAttemptId: open?.id ?? null,
    canStart: eligibility.canStart,
    ...(eligibility.blockReason ? { blockReason: eligibility.blockReason } : {}),
    pastAttempts,
    serverNow: new Date(nowMs).toISOString(),
  });
}

/** Strips detail-only fields to produce a /me/assessments summary row. */
export function toAssessmentSummary(detail: StudentAssessmentDetail): StudentAssessmentSummary {
  return StudentAssessmentSummarySchema.parse(detail);
}
