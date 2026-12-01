import {
  adaptLegacyAttemptDetail,
  adaptLegacyAutosaveResponse,
  adaptLegacyStartAttempt,
  adaptLegacySubmitResponse,
  toLegacyAutosaveBody,
  toLegacySubmitBody,
} from "../adapters/attempts";
import { capabilities } from "../config/capabilities";
import {
  AutosaveAnswersInputSchema,
  AutosaveAnswersResponseSchema,
  MyAttemptListQuerySchema,
  MyAttemptListSchema,
  StartAttemptInputSchema,
  StudentAssessmentDetailSchema,
  StudentAssessmentListQuerySchema,
  StudentAssessmentListSchema,
  StudentAttemptDetailSchema,
  StudentAttemptSchema,
  SubmitAttemptInputSchema,
  SubmitAttemptResponseSchema,
  type AutosaveAnswersInput,
  type MyAttemptListQuery,
  type StudentAssessmentListQuery,
  type SubmitAttemptInput,
} from "../contracts/attempts";
import { AppError } from "../errors/app-error";
import { request } from "../http/client";
import { apiMode } from "../mocks/mode";
import { signalOption, unknownResponseSchema } from "./catalog/common";

function extractData(payload: unknown): unknown {
  if (typeof payload !== "object" || payload === null || !("data" in payload)) return payload;
  return payload.data;
}

function unavailable(): AppError {
  return new AppError({
    code: "CAPABILITY_UNAVAILABLE",
    status: 501,
    message_key: "errors:capabilityUnavailable",
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Lists student-eligible exams and homework with server availability and paging.
 * @param query Validated status tab, type, course, search, and page parameters.
 * @param signal Optional abort signal.
 */
export async function listStudentAssessments(
  query: StudentAssessmentListQuery,
  signal?: AbortSignal,
) {
  if (apiMode === "live" && !capabilities.studentAssessmentList) throw unavailable();
  const values = StudentAssessmentListQuerySchema.parse(query);
  const params = new URLSearchParams({
    page: String(values.page),
    pageSize: String(values.pageSize),
  });
  if (values.type) params.set("type", values.type);
  if (values.status) params.set("status", values.status);
  if (values.courseId) params.set("courseId", values.courseId);
  if (values.search) params.set("q", values.search);
  const payload = await request(
    `me/assessments?${params.toString()}`,
    unknownResponseSchema,
    signalOption(signal),
  );
  return StudentAssessmentListSchema.parse(extractData(payload));
}

/** Loads the student intro summary, rules, eligibility, and past attempts for one assessment.
 * @param assessmentId Assessment identifier.
 * @param signal Optional abort signal.
 */
export async function getStudentAssessment(assessmentId: string, signal?: AbortSignal) {
  if (apiMode === "live" && !capabilities.studentAssessmentList) throw unavailable();
  const payload = await request(
    `me/assessments/${encodeURIComponent(assessmentId)}`,
    unknownResponseSchema,
    signalOption(signal),
  );
  return StudentAssessmentDetailSchema.parse(extractData(payload));
}

function supportsTargetAttempts(): boolean {
  return apiMode === "mock" || capabilities.resultsVisibility || capabilities.attemptTabLeaves;
}

/** Starts a new attempt or resumes an existing open attempt; the server owns order and deadline.
 * @param assessmentId Assessment identifier to start or resume.
 */
export async function startStudentAttempt(assessmentId: string) {
  const body = StartAttemptInputSchema.parse({ assessmentId });
  const payload = await request("attempts", unknownResponseSchema, {
    method: "POST",
    body,
  });
  const data = extractData(payload);
  const target = StudentAttemptSchema.safeParse(data);
  if (target.success) return target.data;
  return apiMode === "live"
    ? adaptLegacyStartAttempt(data, nowIso())
    : StudentAttemptSchema.parse(data);
}

/** Sends an ordered autosave batch and optional tab-leave count for an open attempt.
 * @param attemptId Open attempt identifier.
 * @param input Monotonic sequence, answers batch, and optional tab-leave counter.
 */
export async function saveAttemptAnswers(attemptId: string, input: AutosaveAnswersInput) {
  const values = AutosaveAnswersInputSchema.parse(input);
  const body =
    apiMode === "mock" || capabilities.attemptTabLeaves ? values : toLegacyAutosaveBody(values);
  const payload = await request(
    `attempts/${encodeURIComponent(attemptId)}/answers`,
    unknownResponseSchema,
    {
      method: "PATCH",
      body,
    },
  );
  const data = extractData(payload);
  const target = AutosaveAnswersResponseSchema.safeParse(data);
  if (target.success) return target.data;
  return apiMode === "live"
    ? adaptLegacyAutosaveResponse(data, nowIso())
    : AutosaveAnswersResponseSchema.parse(data);
}

/** Submits an attempt idempotently, optionally flushing final unsaved answers.
 * @param attemptId Attempt identifier.
 * @param input Optional final sequence and answers batch.
 */
export async function submitStudentAttempt(attemptId: string, input: SubmitAttemptInput = {}) {
  const values = SubmitAttemptInputSchema.parse(input);
  const body = supportsTargetAttempts() ? values : toLegacySubmitBody(values);
  const payload = await request(
    `attempts/${encodeURIComponent(attemptId)}/submit`,
    unknownResponseSchema,
    {
      method: "POST",
      body,
    },
  );
  const data = extractData(payload);
  const target = SubmitAttemptResponseSchema.safeParse(data);
  if (target.success) return target.data;
  return apiMode === "live"
    ? adaptLegacySubmitResponse(data, nowIso())
    : SubmitAttemptResponseSchema.parse(data);
}

/** Loads open attempt state or finalized result detail (with review only when resultsVisible).
 * @param attemptId Attempt identifier.
 * @param signal Optional abort signal.
 */
export async function getStudentAttempt(attemptId: string, signal?: AbortSignal) {
  const payload = await request(
    `attempts/${encodeURIComponent(attemptId)}`,
    unknownResponseSchema,
    signalOption(signal),
  );
  const data = extractData(payload);
  const target = StudentAttemptDetailSchema.safeParse(data);
  if (target.success) return target.data;
  return apiMode === "live"
    ? adaptLegacyAttemptDetail(data, nowIso())
    : StudentAttemptDetailSchema.parse(data);
}

/** Lists the student's finalized attempts with server-filtered visible scores.
 * @param query Validated type, course, search, and paging parameters.
 * @param signal Optional abort signal.
 */
export async function listMyAttempts(query: MyAttemptListQuery, signal?: AbortSignal) {
  if (apiMode === "live" && !capabilities.meAttemptsList) throw unavailable();
  const values = MyAttemptListQuerySchema.parse(query);
  const params = new URLSearchParams({
    page: String(values.page),
    pageSize: String(values.pageSize),
  });
  if (values.type) params.set("type", values.type);
  if (values.courseId) params.set("courseId", values.courseId);
  if (values.search) params.set("q", values.search);
  const payload = await request(
    `me/attempts?${params.toString()}`,
    unknownResponseSchema,
    signalOption(signal),
  );
  return MyAttemptListSchema.parse(extractData(payload));
}
