import { z } from "zod";
import { IdSchema, IsoTimestampSchema } from "./common";

export const StudentAssessmentAvailabilitySchema = z.enum([
  "open",
  "upcoming",
  "submitted",
  "closed",
]);
export const StudentAssessmentTypeSchema = z.enum(["exam", "homework", "quiz"]);
export const StudentAssessmentFilterTypeSchema = z.enum(["exam", "homework"]);
export const AttemptStatusSchema = z.enum(["in_progress", "submitted", "graded"]);
export const AttemptSubmitReasonSchema = z.enum(["manual", "auto"]);
export const StudentAttemptErrorCodeSchema = z.enum([
  "ASSESSMENT_NOT_OPEN",
  "ASSESSMENT_NOT_TARGETED",
  "ATTEMPT_LIMIT_REACHED",
  "ATTEMPT_CLOSED",
  "DEADLINE_PASSED",
  "SEQUENCE_CONFLICT",
  "ATTEMPT_AUTO_SUBMITTED",
  "QUIZ_NOT_UNLOCKED",
]);
export const StudentAssessmentBlockReasonSchema = z.enum([
  "ASSESSMENT_NOT_OPEN",
  "ASSESSMENT_NOT_TARGETED",
  "ATTEMPT_LIMIT_REACHED",
  "QUIZ_NOT_UNLOCKED",
]);

const NamedRefSchema = z.object({ id: IdSchema, name: z.string().trim().min(1) });

export const StudentAssessmentSummarySchema = z.object({
  id: IdSchema,
  title: z.string().trim().min(1),
  type: StudentAssessmentTypeSchema,
  course: NamedRefSchema,
  teacher: NamedRefSchema,
  windowStart: IsoTimestampSchema.optional(),
  windowEnd: IsoTimestampSchema.optional(),
  durationMinutes: z.number().int().positive().optional(),
  questionCount: z.number().int().positive(),
  availability: StudentAssessmentAvailabilitySchema,
  attemptsUsed: z.number().int().nonnegative(),
  maxAttempts: z.number().int().positive(),
  currentAttemptId: IdSchema.nullable().optional(),
  resultsVisible: z.boolean(),
  resultsAvailableAt: IsoTimestampSchema.optional(),
  maxTabLeaves: z.number().int().nonnegative().optional(),
  showResults: z.enum(["immediate", "after_close"]),
  serverNow: IsoTimestampSchema,
});

export const StudentPastAttemptSchema = z
  .object({
    id: IdSchema,
    status: AttemptStatusSchema,
    startedAt: IsoTimestampSchema,
    submittedAt: IsoTimestampSchema.nullable(),
    submitReason: AttemptSubmitReasonSchema.nullable(),
    resultsVisible: z.boolean(),
    resultsAvailableAt: IsoTimestampSchema.optional(),
    score: z.number().nonnegative().optional(),
    total: z.number().nonnegative().optional(),
  })
  .superRefine((attempt, context) => {
    if (!attempt.resultsVisible && (attempt.score !== undefined || attempt.total !== undefined)) {
      context.addIssue({
        code: "custom",
        path: ["score"],
        message: "Hidden attempt results must not expose scores",
      });
    }
  });

export const StudentAssessmentDetailSchema = StudentAssessmentSummarySchema.extend({
  rules: z.array(z.string()),
  canStart: z.boolean(),
  blockReason: StudentAssessmentBlockReasonSchema.optional(),
  pastAttempts: z.array(StudentPastAttemptSchema),
});

export const StudentAssessmentListQuerySchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  type: StudentAssessmentFilterTypeSchema.optional(),
  status: StudentAssessmentAvailabilitySchema.optional(),
  courseId: IdSchema.optional(),
  search: z.string().optional(),
});

export const StudentAssessmentListSchema = z.object({
  items: z.array(StudentAssessmentSummarySchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  serverNow: IsoTimestampSchema,
});

export const AttemptQuestionOptionSchema = z
  .object({
    text: z.string().trim().min(1),
    imageUrl: z.string().url().optional(),
  })
  .strict();

/** Strict open-question schema guaranteeing answer keys never appear in student attempt payloads. */
export const AttemptQuestionSchema = z
  .object({
    id: IdSchema,
    position: z.number().int().nonnegative(),
    text: z.string().trim().min(1),
    imageUrl: z.string().url().optional(),
    options: z.array(AttemptQuestionOptionSchema).min(2).max(5),
  })
  .strict();

export const AttemptAnswerSchema = z.object({
  questionId: IdSchema,
  selectedIndex: z.number().int().nonnegative().nullable(),
});

export const StartAttemptInputSchema = z.object({ assessmentId: IdSchema });

export const StudentAttemptSchema = z.object({
  id: IdSchema,
  assessmentId: IdSchema,
  assessmentTitle: z.string().trim().min(1),
  type: StudentAssessmentTypeSchema,
  status: AttemptStatusSchema,
  startedAt: IsoTimestampSchema,
  deadlineAt: IsoTimestampSchema.optional(),
  serverNow: IsoTimestampSchema,
  questions: z.array(AttemptQuestionSchema),
  answers: z.array(AttemptAnswerSchema),
  lastSequence: z.number().int().nonnegative(),
  tabLeaves: z.number().int().nonnegative(),
  maxTabLeaves: z.number().int().nonnegative().optional(),
});

export const AutosaveAnswersInputSchema = z.object({
  sequence: z.number().int().positive(),
  answers: z.array(AttemptAnswerSchema),
  tabLeaves: z.number().int().nonnegative().optional(),
});

export const AutosaveAnswersResponseSchema = z.object({
  lastSequence: z.number().int().nonnegative(),
  savedAt: IsoTimestampSchema,
  deadlineAt: IsoTimestampSchema.optional(),
  serverNow: IsoTimestampSchema,
  status: AttemptStatusSchema,
});

export const SubmitAttemptInputSchema = z.object({
  sequence: z.number().int().positive().optional(),
  answers: z.array(AttemptAnswerSchema).optional(),
});

export const SubmitAttemptResponseSchema = z
  .object({
    id: IdSchema,
    status: z.enum(["submitted", "graded"]),
    submittedAt: IsoTimestampSchema,
    submitReason: AttemptSubmitReasonSchema,
    resultsVisible: z.boolean(),
    resultsAvailableAt: IsoTimestampSchema.optional(),
    score: z.number().nonnegative().optional(),
    total: z.number().nonnegative().optional(),
  })
  .superRefine((value, context) => {
    if (!value.resultsVisible && (value.score !== undefined || value.total !== undefined)) {
      context.addIssue({
        code: "custom",
        path: ["score"],
        message: "Scores must be absent when resultsVisible is false",
      });
    }
  });

export const AttemptReviewQuestionSchema = z.object({
  question: AttemptQuestionSchema,
  selectedIndex: z.number().int().nonnegative().nullable(),
  correctIndex: z.number().int().nonnegative(),
  explanation: z.string().optional(),
});

export const StudentAttemptDetailSchema = z
  .object({
    id: IdSchema,
    assessmentId: IdSchema,
    assessmentTitle: z.string().trim().min(1),
    type: StudentAssessmentTypeSchema,
    status: AttemptStatusSchema,
    startedAt: IsoTimestampSchema,
    deadlineAt: IsoTimestampSchema.optional(),
    submittedAt: IsoTimestampSchema.nullable().optional(),
    submitReason: AttemptSubmitReasonSchema.nullable().optional(),
    serverNow: IsoTimestampSchema,
    lastSequence: z.number().int().nonnegative(),
    tabLeaves: z.number().int().nonnegative(),
    maxTabLeaves: z.number().int().nonnegative().optional(),
    resultsVisible: z.boolean(),
    resultsAvailableAt: IsoTimestampSchema.optional(),
    score: z.number().nonnegative().optional(),
    total: z.number().nonnegative().optional(),
    questions: z.array(AttemptQuestionSchema).optional(),
    answers: z.array(AttemptAnswerSchema).optional(),
    review: z.array(AttemptReviewQuestionSchema).optional(),
  })
  .superRefine((detail, context) => {
    const canExposeReview = detail.status !== "in_progress" && detail.resultsVisible;
    if (!canExposeReview && detail.review !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["review"],
        message: "Review answers must never be sent while open or before resultsVisible is true",
      });
    }
    if (!canExposeReview && (detail.score !== undefined || detail.total !== undefined)) {
      context.addIssue({
        code: "custom",
        path: ["score"],
        message: "Scores must never be sent while open or before resultsVisible is true",
      });
    }
  });

export const MyAttemptSummarySchema = z
  .object({
    id: IdSchema,
    assessmentId: IdSchema,
    assessmentTitle: z.string().trim().min(1),
    type: StudentAssessmentTypeSchema,
    course: NamedRefSchema,
    teacher: NamedRefSchema,
    status: z.enum(["submitted", "graded"]),
    startedAt: IsoTimestampSchema,
    submittedAt: IsoTimestampSchema,
    submitReason: AttemptSubmitReasonSchema,
    resultsVisible: z.boolean(),
    resultsAvailableAt: IsoTimestampSchema.optional(),
    score: z.number().nonnegative().optional(),
    total: z.number().nonnegative().optional(),
  })
  .superRefine((attempt, context) => {
    if (!attempt.resultsVisible && (attempt.score !== undefined || attempt.total !== undefined)) {
      context.addIssue({
        code: "custom",
        path: ["score"],
        message: "Hidden attempt summaries must omit scores",
      });
    }
  });

export const MyAttemptListQuerySchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  type: StudentAssessmentTypeSchema.optional(),
  courseId: IdSchema.optional(),
  search: z.string().optional(),
});

export const MyAttemptListSchema = z.object({
  items: z.array(MyAttemptSummarySchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  serverNow: IsoTimestampSchema,
});

export type StudentAssessmentAvailability = z.infer<typeof StudentAssessmentAvailabilitySchema>;
export type StudentAssessmentType = z.infer<typeof StudentAssessmentTypeSchema>;
export type StudentAssessmentSummary = z.infer<typeof StudentAssessmentSummarySchema>;
export type StudentPastAttempt = z.infer<typeof StudentPastAttemptSchema>;
export type StudentAssessmentDetail = z.infer<typeof StudentAssessmentDetailSchema>;
export type StudentAssessmentListQuery = z.infer<typeof StudentAssessmentListQuerySchema>;
export type StudentAssessmentList = z.infer<typeof StudentAssessmentListSchema>;
export type AttemptQuestion = z.infer<typeof AttemptQuestionSchema>;
export type AttemptAnswer = z.infer<typeof AttemptAnswerSchema>;
export type StudentAttempt = z.infer<typeof StudentAttemptSchema>;
export type AutosaveAnswersInput = z.infer<typeof AutosaveAnswersInputSchema>;
export type AutosaveAnswersResponse = z.infer<typeof AutosaveAnswersResponseSchema>;
export type SubmitAttemptInput = z.infer<typeof SubmitAttemptInputSchema>;
export type SubmitAttemptResponse = z.infer<typeof SubmitAttemptResponseSchema>;
export type AttemptReviewQuestion = z.infer<typeof AttemptReviewQuestionSchema>;
export type StudentAttemptDetail = z.infer<typeof StudentAttemptDetailSchema>;
export type MyAttemptSummary = z.infer<typeof MyAttemptSummarySchema>;
export type MyAttemptListQuery = z.infer<typeof MyAttemptListQuerySchema>;
export type MyAttemptList = z.infer<typeof MyAttemptListSchema>;
export type StudentAttemptErrorCode = z.infer<typeof StudentAttemptErrorCodeSchema>;
