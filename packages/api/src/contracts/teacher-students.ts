import { z } from "zod";
import { IdSchema, IsoTimestampSchema } from "./common";

export const TeacherStudentActivitySchema = z.enum(["active", "inactive"]);

export const TeacherStudentCourseRefSchema = z
  .object({
    id: IdSchema,
    title: z.string().min(1),
  })
  .strict();

/** Strict teacher student list item — rejects phone, parentPhone, email, or any extra PII. */
export const TeacherStudentSummarySchema = z
  .object({
    id: IdSchema,
    displayName: z.string().min(1),
    track: z
      .object({ id: IdSchema, name: z.string().min(1) })
      .strict()
      .nullable(),
    courses: z.array(TeacherStudentCourseRefSchema),
    activity: TeacherStudentActivitySchema,
    lastActivityAt: IsoTimestampSchema.nullable(),
  })
  .strict();

export const TeacherStudentListQuerySchema = z.object({
  courseId: IdSchema.optional(),
  q: z.string().trim().max(100).optional(),
  activity: TeacherStudentActivitySchema.optional(),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export const TeacherStudentListSchema = z
  .object({
    items: z.array(TeacherStudentSummarySchema),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const TeacherStudentAssessmentScoreSchema = z
  .object({
    assessmentId: IdSchema,
    title: z.string().min(1),
    score: z.number().nonnegative(),
    total: z.number().positive(),
    percentage: z.number().min(0).max(100),
    submittedAt: IsoTimestampSchema,
  })
  .strict();

export const TeacherStudentCourseProgressSchema = z
  .object({
    courseId: IdSchema,
    courseTitle: z.string().min(1),
    lessonsWatched: z.number().int().nonnegative(),
    lessonsAvailable: z.number().int().nonnegative(),
    progressPercent: z.number().min(0).max(100),
    quizResults: z.array(TeacherStudentAssessmentScoreSchema),
    examResults: z.array(TeacherStudentAssessmentScoreSchema),
    homeworkResults: z.array(TeacherStudentAssessmentScoreSchema),
  })
  .strict();

export const TeacherStudentPurchaseSummarySchema = z
  .object({
    orderId: IdSchema,
    orderNumber: z.string().min(1),
    productName: z.string().min(1),
    amount: z.number().nonnegative(),
    status: z.enum(["awaiting_payment", "pending_review", "completed", "rejected", "cancelled"]),
    purchasedAt: IsoTimestampSchema,
  })
  .strict();

/** Strict teacher student detail — never accepts phone, parentPhone, or email fields. */
export const TeacherStudentDetailSchema = z
  .object({
    id: IdSchema,
    displayName: z.string().min(1),
    track: z
      .object({ id: IdSchema, name: z.string().min(1) })
      .strict()
      .nullable(),
    activity: TeacherStudentActivitySchema,
    lastActivityAt: IsoTimestampSchema.nullable(),
    courses: z.array(TeacherStudentCourseProgressSchema),
    purchases: z.array(TeacherStudentPurchaseSummarySchema),
  })
  .strict();

export const TeacherGrantSchema = z
  .object({
    id: IdSchema,
    productId: IdSchema,
    productName: z.string().min(1),
    courseTitle: z.string().min(1),
    source: z.literal("teacher_grant"),
    reason: z.string().min(1),
    grantedAt: IsoTimestampSchema,
  })
  .strict();

export const TeacherGrantListSchema = z
  .object({
    items: z.array(TeacherGrantSchema),
  })
  .strict();

export const CreateTeacherGrantInputSchema = z
  .object({
    productId: IdSchema,
    reason: z.string().trim().min(3).max(500),
  })
  .strict();

/** Star-only rating record (1..5); comment fields are strictly rejected. */
export const MyTeacherRatingSchema = z
  .object({
    stars: z.number().int().min(1).max(5),
    updatedAt: IsoTimestampSchema,
  })
  .strict();

export const SubmitTeacherRatingInputSchema = z
  .object({
    stars: z.number().int().min(1).max(5),
  })
  .strict();

export const SubmitTeacherRatingResponseSchema = z
  .object({
    rating: MyTeacherRatingSchema,
    summary: z
      .object({
        ratingAverage: z.number().min(0).max(5).nullable(),
        ratingCount: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();

export type TeacherStudentActivity = z.infer<typeof TeacherStudentActivitySchema>;
export type TeacherStudentSummary = z.infer<typeof TeacherStudentSummarySchema>;
export type TeacherStudentListQuery = z.infer<typeof TeacherStudentListQuerySchema>;
export type TeacherStudentList = z.infer<typeof TeacherStudentListSchema>;
export type TeacherStudentDetail = z.infer<typeof TeacherStudentDetailSchema>;
export type TeacherGrant = z.infer<typeof TeacherGrantSchema>;
export type TeacherGrantList = z.infer<typeof TeacherGrantListSchema>;
export type CreateTeacherGrantInput = z.infer<typeof CreateTeacherGrantInputSchema>;
export type MyTeacherRating = z.infer<typeof MyTeacherRatingSchema>;
export type SubmitTeacherRatingInput = z.infer<typeof SubmitTeacherRatingInputSchema>;
export type SubmitTeacherRatingResponse = z.infer<typeof SubmitTeacherRatingResponseSchema>;
