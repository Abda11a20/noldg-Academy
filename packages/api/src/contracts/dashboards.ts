import { z } from "zod";
import { IdSchema, IsoTimestampSchema } from "./common";

const HttpsUrlOrEmptySchema = z.string().refine(
  (value) => {
    if (value === "") return true;
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  },
  { message: "must be an https URL" },
);

export const StudentDashboardStatsSchema = z
  .object({
    lessonsWatched: z.number().int().nonnegative(),
    lessonsAvailableNow: z.number().int().nonnegative(),
    avgQuizPercent: z.number().min(0).max(100).nullable(),
    avgExamPercent: z.number().min(0).max(100).nullable(),
    examsTaken: z.number().int().nonnegative(),
    examsNotTaken: z.number().int().nonnegative(),
  })
  .strict();

export const StudentDashboardLessonItemSchema = z.object({
  lessonId: IdSchema,
  title: z.string().min(1),
  teacherName: z.string().min(1),
  watchedPercent: z.number().min(0).max(100),
  windowEnd: IsoTimestampSchema,
  availability: z.enum(["upcoming", "available", "ending_soon", "ended"]),
});

export const StudentDashboardOrderItemSchema = z.object({
  orderId: IdSchema,
  orderNumber: z.string().min(1),
  productName: z.string().min(1),
  status: z.enum(["awaiting_payment", "pending_review", "completed", "rejected", "cancelled"]),
  amount: z.number().nonnegative(),
  expiresAt: IsoTimestampSchema.nullable(),
});

export const StudentDashboardAssessmentItemSchema = z.object({
  id: IdSchema,
  title: z.string().min(1),
  type: z.enum(["exam", "homework", "quiz"]),
  windowStart: IsoTimestampSchema,
  windowEnd: IsoTimestampSchema,
  availability: z.enum(["open", "upcoming", "submitted", "closed"]),
});

export const StudentDashboardResultItemSchema = z.object({
  attemptId: IdSchema,
  assessmentId: IdSchema,
  title: z.string().min(1),
  type: z.enum(["exam", "homework", "quiz"]),
  score: z.number().nonnegative(),
  total: z.number().positive(),
  percentage: z.number().min(0).max(100),
  submittedAt: IsoTimestampSchema,
});

export const StudentDashboardTeacherItemSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  photoUrl: HttpsUrlOrEmptySchema.nullable(),
  newLessonsCount: z.number().int().nonnegative(),
});

export const StudentDashboardSchema = z.object({
  serverNow: IsoTimestampSchema,
  generatedAt: IsoTimestampSchema,
  profile: z.object({
    name: z.string().min(1),
    track: z.object({ id: IdSchema, name: z.string().min(1) }).nullable(),
  }),
  stats: StudentDashboardStatsSchema.optional(),
  continueWatching: z.array(StudentDashboardLessonItemSchema).default([]),
  endingSoon: z.array(StudentDashboardLessonItemSchema).default([]),
  openOrders: z.array(StudentDashboardOrderItemSchema).default([]),
  upcomingAssessments: z.array(StudentDashboardAssessmentItemSchema).default([]),
  recentResults: z.array(StudentDashboardResultItemSchema).default([]),
  myTeachers: z.array(StudentDashboardTeacherItemSchema).default([]),
});

export const TeacherDashboardPeriodSchema = z.enum(["today", "7d", "30d"]);

export const TeacherDashboardQuerySchema = z.object({
  courseId: IdSchema.optional(),
  period: TeacherDashboardPeriodSchema.default("7d"),
});

export const TeacherDashboardStatsSchema = z
  .object({
    studentsCount: z.number().int().nonnegative(),
    newStudents: z.number().int().nonnegative(),
    grossSales: z.number().nonnegative(),
    platformFee: z.number().nonnegative(),
    netAmount: z.number().nonnegative(),
    publishedLessons: z.number().int().nonnegative(),
    examsCount: z.number().int().nonnegative(),
    homeworkCount: z.number().int().nonnegative(),
    ratingAverage: z.number().min(0).max(5).nullable(),
    ratingCount: z.number().int().nonnegative(),
  })
  .strict();

export const TeacherDashboardCurrentLessonSchema = z.object({
  lessonId: IdSchema,
  courseId: IdSchema,
  title: z.string().min(1),
  windowStart: IsoTimestampSchema,
  windowEnd: IsoTimestampSchema,
  availability: z.enum(["upcoming", "available", "ending_soon", "ended"]),
  viewersCount: z.number().int().nonnegative(),
});

/** Strict teacher sale row: display name only, never phone or email. */
export const TeacherDashboardSaleItemSchema = z
  .object({
    orderId: IdSchema,
    studentDisplayName: z.string().min(1),
    productName: z.string().min(1),
    amount: z.number().nonnegative(),
    fee: z.number().nonnegative(),
    net: z.number().nonnegative(),
    createdAt: IsoTimestampSchema,
  })
  .strict();

export const TeacherDashboardAlertTypeSchema = z.enum([
  "video_failed",
  "video_purge_soon",
  "assessment_closing_soon",
  "orders_pending",
]);

export const TeacherDashboardAlertItemSchema = z.object({
  id: IdSchema,
  type: TeacherDashboardAlertTypeSchema,
  messageKey: z.string().min(1),
  entityId: IdSchema,
  courseId: IdSchema.optional(),
  title: z.string().optional(),
});

export const TeacherDashboardLessonPerfSchema = z.object({
  lessonId: IdSchema,
  courseId: IdSchema,
  title: z.string().min(1),
  reachedThresholdPercent: z.number().min(0).max(100),
  quizAverage: z.number().min(0).max(100).nullable(),
});

export const TeacherDashboardAssessmentResultSchema = z.object({
  assessmentId: IdSchema,
  courseId: IdSchema,
  title: z.string().min(1),
  type: z.enum(["exam", "homework", "quiz"]),
  submittedCount: z.number().int().nonnegative(),
  averagePercent: z.number().min(0).max(100).nullable(),
});

export const TeacherDashboardSchema = z.object({
  serverNow: IsoTimestampSchema,
  generatedAt: IsoTimestampSchema,
  period: TeacherDashboardPeriodSchema,
  courseId: IdSchema.nullable(),
  courses: z.array(z.object({ id: IdSchema, title: z.string().min(1) })).default([]),
  stats: TeacherDashboardStatsSchema.optional(),
  currentLessons: z.array(TeacherDashboardCurrentLessonSchema).default([]),
  latestSales: z.array(TeacherDashboardSaleItemSchema).default([]),
  alerts: z.array(TeacherDashboardAlertItemSchema).default([]),
  lessonPerformance: z.array(TeacherDashboardLessonPerfSchema).default([]),
  recentAssessmentResults: z.array(TeacherDashboardAssessmentResultSchema).default([]),
});

/** Strict admin dashboard schema: operational queue metrics only (no money or study fields). */
export const AdminDashboardSchema = z
  .object({
    serverNow: IsoTimestampSchema,
    generatedAt: IsoTimestampSchema,
    counters: z
      .object({
        ordersAwaiting: z.number().int().nonnegative(),
        oldestAwaitingAgeSeconds: z.number().int().nonnegative().nullable(),
        ordersExpiringSoon: z.number().int().nonnegative(),
        teacherApplicationsPending: z.number().int().nonnegative(),
        deviceRequestsPending: z.number().int().nonnegative(),
      })
      .strict()
      .optional(),
    today: z
      .object({
        registrations: z.number().int().nonnegative(),
        ordersCreated: z.number().int().nonnegative(),
        ordersApproved: z.number().int().nonnegative(),
        ordersRejected: z.number().int().nonnegative(),
      })
      .strict()
      .optional(),
    averageReviewSeconds: z.number().int().nonnegative().nullable().optional(),
  })
  .strict();

export type StudentDashboard = z.infer<typeof StudentDashboardSchema>;
export type StudentDashboardLessonItem = z.infer<typeof StudentDashboardLessonItemSchema>;
export type TeacherDashboardPeriod = z.infer<typeof TeacherDashboardPeriodSchema>;
export type TeacherDashboardQuery = z.infer<typeof TeacherDashboardQuerySchema>;
export type TeacherDashboard = z.infer<typeof TeacherDashboardSchema>;
export type TeacherDashboardAlertItem = z.infer<typeof TeacherDashboardAlertItemSchema>;
export type AdminDashboard = z.infer<typeof AdminDashboardSchema>;
