import { z } from "zod";
import { normalizeLegacyIds } from "../http/normalize-legacy-ids";
import {
  AutosaveAnswersResponseSchema,
  StudentAttemptDetailSchema,
  StudentAttemptSchema,
  SubmitAttemptResponseSchema,
  type AutosaveAnswersInput,
  type AutosaveAnswersResponse,
  type StudentAttempt,
  type StudentAttemptDetail,
  type SubmitAttemptInput,
  type SubmitAttemptResponse,
} from "../contracts/attempts";

const LegacyOptionSchema = z.union([z.string(), z.object({ text: z.string() })]);

const LegacyAttemptAnswerRowSchema = z.object({
  assessmentQuestionId: z.string().min(1),
  question: z.object({
    id: z.string().min(1),
    position: z.number().int().nonnegative(),
    text: z.string().min(1),
    options: z.array(LegacyOptionSchema).min(2).max(5),
  }),
  answer: z.unknown().nullable().optional(),
});

const LegacyStudentAttemptSchema = z.object({
  id: z.string().min(1),
  assessmentId: z.string().min(1),
  status: z.enum(["in_progress", "submitted", "graded"]),
  lastSequence: z.number().int().nonnegative().default(0),
  totalPoints: z.number().nonnegative().default(0),
  score: z.number().nonnegative().nullable().optional(),
  startedAt: z.string(),
  expiresAt: z.string().nullable().optional(),
  submittedAt: z.string().nullable().optional(),
  submissionReason: z.enum(["manual", "timeout", "assessment_closed"]).nullable().optional(),
  assessment: z
    .object({
      id: z.string().min(1),
      title: z.string().min(1),
      type: z.enum(["quiz", "homework", "exam"]),
    })
    .optional(),
  answers: z.array(LegacyAttemptAnswerRowSchema).default([]),
});

function toOptionText(option: string | { text: string }): { text: string } {
  return typeof option === "string" ? { text: option } : { text: option.text };
}

function toSelectedIndex(answer: unknown): number | null {
  return typeof answer === "number" && Number.isInteger(answer) && answer >= 0 ? answer : null;
}

function toSubmitReason(
  reason: "manual" | "timeout" | "assessment_closed" | null | undefined,
): "manual" | "auto" | null {
  if (!reason) return null;
  return reason === "manual" ? "manual" : "auto";
}

function adaptQuestionsAndAnswers(rows: z.infer<typeof LegacyAttemptAnswerRowSchema>[]) {
  const questions = rows.map((row) => ({
    id: row.assessmentQuestionId,
    position: row.question.position,
    text: row.question.text,
    options: row.question.options.map(toOptionText),
  }));
  const answers = rows.map((row) => ({
    questionId: row.assessmentQuestionId,
    selectedIndex: toSelectedIndex(row.answer),
  }));
  return { questions, answers };
}

/** Adapts a legacy backend attempt record into the target start/resume attempt shape.
 * @param payload Unwrapped legacy attempt payload from POST /attempts.
 * @param fallbackNow ISO timestamp used only when the legacy backend omits serverNow.
 */
export function adaptLegacyStartAttempt(payload: unknown, fallbackNow: string): StudentAttempt {
  const legacy = LegacyStudentAttemptSchema.parse(normalizeLegacyIds(payload));
  const { questions, answers } = adaptQuestionsAndAnswers(legacy.answers);
  return StudentAttemptSchema.parse({
    id: legacy.id,
    assessmentId: legacy.assessmentId,
    assessmentTitle: legacy.assessment?.title ?? legacy.assessmentId,
    type: legacy.assessment?.type ?? "exam",
    status: legacy.status,
    startedAt: legacy.startedAt,
    ...(legacy.expiresAt ? { deadlineAt: legacy.expiresAt } : {}),
    serverNow: fallbackNow,
    questions,
    answers,
    lastSequence: legacy.lastSequence,
    tabLeaves: 0,
  });
}

function legacyScoreFields(
  legacy: z.infer<typeof LegacyStudentAttemptSchema>,
  resultsVisible: boolean,
) {
  if (!resultsVisible || legacy.score === null || legacy.score === undefined) return {};
  return { score: legacy.score, total: legacy.totalPoints };
}

/** Adapts a legacy backend attempt response into the target detail contract without leaking keys.
 * @param payload Unwrapped legacy attempt payload from GET /attempts/:attemptId.
 * @param fallbackNow ISO timestamp used only when the legacy backend omits serverNow.
 */
export function adaptLegacyAttemptDetail(
  payload: unknown,
  fallbackNow: string,
): StudentAttemptDetail {
  const legacy = LegacyStudentAttemptSchema.parse(normalizeLegacyIds(payload));
  const { questions, answers } = adaptQuestionsAndAnswers(legacy.answers);
  const resultsVisible = legacy.status === "graded";
  return StudentAttemptDetailSchema.parse({
    id: legacy.id,
    assessmentId: legacy.assessmentId,
    assessmentTitle: legacy.assessment?.title ?? legacy.assessmentId,
    type: legacy.assessment?.type ?? "exam",
    status: legacy.status,
    startedAt: legacy.startedAt,
    ...(legacy.expiresAt ? { deadlineAt: legacy.expiresAt } : {}),
    ...(legacy.submittedAt !== undefined ? { submittedAt: legacy.submittedAt } : {}),
    submitReason: toSubmitReason(legacy.submissionReason),
    serverNow: fallbackNow,
    lastSequence: legacy.lastSequence,
    tabLeaves: 0,
    resultsVisible,
    ...legacyScoreFields(legacy, resultsVisible),
    ...(legacy.status === "in_progress" ? { questions, answers } : {}),
  });
}

/** Adapts a legacy PATCH /attempts/:id/answers response into the target autosave response.
 * @param payload Unwrapped legacy attempt payload.
 * @param fallbackNow ISO timestamp used when the legacy backend omits serverNow/savedAt.
 */
export function adaptLegacyAutosaveResponse(
  payload: unknown,
  fallbackNow: string,
): AutosaveAnswersResponse {
  const legacy = LegacyStudentAttemptSchema.parse(normalizeLegacyIds(payload));
  return AutosaveAnswersResponseSchema.parse({
    lastSequence: legacy.lastSequence,
    savedAt: fallbackNow,
    ...(legacy.expiresAt ? { deadlineAt: legacy.expiresAt } : {}),
    serverNow: fallbackNow,
    status: legacy.status,
  });
}

/** Adapts a legacy POST /attempts/:id/submit response into the target submit response.
 * @param payload Unwrapped legacy attempt payload.
 * @param fallbackNow ISO timestamp used if submittedAt is missing.
 */
export function adaptLegacySubmitResponse(
  payload: unknown,
  fallbackNow: string,
): SubmitAttemptResponse {
  const legacy = LegacyStudentAttemptSchema.parse(normalizeLegacyIds(payload));
  const resultsVisible = legacy.status === "graded";
  const finalizedStatus = legacy.status === "graded" ? "graded" : "submitted";
  return SubmitAttemptResponseSchema.parse({
    id: legacy.id,
    status: finalizedStatus,
    submittedAt: legacy.submittedAt ?? fallbackNow,
    submitReason: toSubmitReason(legacy.submissionReason) ?? "manual",
    resultsVisible,
    ...(resultsVisible && legacy.score !== null && legacy.score !== undefined
      ? { score: legacy.score, total: legacy.totalPoints }
      : {}),
  });
}

/** Converts target autosave payload to the legacy Joi schema, omitting unsupported tabLeaves.
 * @param input Validated target autosave payload.
 */
export function toLegacyAutosaveBody(input: AutosaveAnswersInput) {
  return {
    sequence: input.sequence,
    answers: input.answers.map((item) => ({
      assessmentQuestionId: item.questionId,
      answer: item.selectedIndex,
    })),
  };
}

/** Converts target submit payload to the legacy Joi schema honoring .and("sequence", "answers").
 * @param input Validated target submit payload.
 */
export function toLegacySubmitBody(input: SubmitAttemptInput) {
  if (input.sequence === undefined || !input.answers?.length) return {};
  return {
    sequence: input.sequence,
    answers: input.answers.map((item) => ({
      assessmentQuestionId: item.questionId,
      answer: item.selectedIndex,
    })),
  };
}
