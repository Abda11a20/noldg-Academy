import { z } from "zod";
import { IdSchema, IsoTimestampSchema } from "./common";

export const CairoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");

export const FinanceMetricSchema = z.enum(["sales", "registrations"]);
export const FinanceBreakdownDimensionSchema = z.enum(["teacher", "system"]);
export const FinanceLedgerEntryTypeSchema = z.enum(["sale", "platform_fee", "teacher_share"]);

/** Server-computed super-admin finance summary (no balances or payouts). */
export const FinanceSummarySchema = z
  .object({
    grossSales: z.number().nonnegative(),
    platformFee: z.number().nonnegative(),
    teachersShare: z.number().nonnegative(),
    ordersCount: z.number().int().nonnegative(),
    averageOrderValue: z.number().nonnegative(),
    approvalRatePercent: z.number().min(0).max(100),
    activeStudents: z.number().int().nonnegative(),
    generatedAt: IsoTimestampSchema,
    serverNow: IsoTimestampSchema,
  })
  .strict();

export const FinanceSeriesPointSchema = z
  .object({
    date: CairoDateSchema,
    value: z.number().nonnegative(),
  })
  .strict();

export const FinanceSeriesSchema = z
  .object({
    metric: FinanceMetricSchema,
    from: CairoDateSchema,
    to: CairoDateSchema,
    points: z.array(FinanceSeriesPointSchema),
  })
  .strict();

export const FinanceTeacherBreakdownRowSchema = z
  .object({
    id: IdSchema,
    name: z.string().min(1),
    studentsCount: z.number().int().nonnegative(),
    amount: z.number().nonnegative(),
  })
  .strict();

export const FinanceSystemBreakdownRowSchema = z
  .object({
    system: z.string().min(1),
    amount: z.number().nonnegative(),
  })
  .strict();

export const FinanceTeacherBreakdownSchema = z
  .object({
    by: z.literal("teacher"),
    rows: z.array(FinanceTeacherBreakdownRowSchema),
  })
  .strict();

export const FinanceSystemBreakdownSchema = z
  .object({
    by: z.literal("system"),
    rows: z.array(FinanceSystemBreakdownRowSchema),
  })
  .strict();

export const FinanceBreakdownSchema = z.discriminatedUnion("by", [
  FinanceTeacherBreakdownSchema,
  FinanceSystemBreakdownSchema,
]);

export const FinanceLedgerEntrySchema = z
  .object({
    id: IdSchema,
    type: FinanceLedgerEntryTypeSchema,
    amount: z.number().nonnegative(),
    orderNumber: z.string().min(1),
    teacher: z.object({ id: IdSchema, name: z.string().min(1) }).strict(),
    studentDisplayName: z.string().min(1),
    createdAt: IsoTimestampSchema,
  })
  .strict();

export const FinanceLedgerListSchema = z
  .object({
    items: z.array(FinanceLedgerEntrySchema),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const FinanceTeacherStudentRowSchema = z
  .object({
    studentId: IdSchema,
    studentDisplayName: z.string().min(1),
    ordersCount: z.number().int().nonnegative(),
    amount: z.number().nonnegative(),
  })
  .strict();

export const FinanceTeacherStatementSchema = z
  .object({
    teacher: z.object({ id: IdSchema, name: z.string().min(1) }).strict(),
    grossSales: z.number().nonnegative(),
    platformFee: z.number().nonnegative(),
    teachersShare: z.number().nonnegative(),
    students: z.array(FinanceTeacherStudentRowSchema),
  })
  .strict();

export const TeacherEarningsSaleRowSchema = z
  .object({
    orderId: IdSchema,
    orderNumber: z.string().min(1),
    studentDisplayName: z.string().min(1),
    productName: z.string().min(1),
    amount: z.number().nonnegative(),
    fee: z.number().nonnegative(),
    net: z.number().nonnegative(),
    createdAt: IsoTimestampSchema,
  })
  .strict();

/** Teacher earnings response (strictly no balances, payouts, or student contact PII). */
export const TeacherEarningsSchema = z
  .object({
    summary: z
      .object({
        grossSales: z.number().nonnegative(),
        platformFee: z.number().nonnegative(),
        netAmount: z.number().nonnegative(),
        commissionPercentApplied: z.number().min(0).max(100),
      })
      .strict(),
    courses: z.array(z.object({ id: IdSchema, title: z.string().min(1) }).strict()),
    sales: z
      .object({
        items: z.array(TeacherEarningsSaleRowSchema),
        page: z.number().int().positive(),
        pageSize: z.number().int().positive(),
        total: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();

export const FinanceDateFilterQuerySchema = z.object({
  from: CairoDateSchema.optional(),
  to: CairoDateSchema.optional(),
  teacherId: IdSchema.optional(),
});

export const FinanceLedgerQuerySchema = FinanceDateFilterQuerySchema.extend({
  studentId: IdSchema.optional(),
  type: FinanceLedgerEntryTypeSchema.optional(),
  orderNumber: z.string().trim().max(64).optional(),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export const TeacherEarningsQuerySchema = z.object({
  from: CairoDateSchema.optional(),
  to: CairoDateSchema.optional(),
  courseId: IdSchema.optional(),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export type FinanceMetric = z.infer<typeof FinanceMetricSchema>;
export type FinanceBreakdownDimension = z.infer<typeof FinanceBreakdownDimensionSchema>;
export type FinanceLedgerEntryType = z.infer<typeof FinanceLedgerEntryTypeSchema>;
export type FinanceSummary = z.infer<typeof FinanceSummarySchema>;
export type FinanceSeries = z.infer<typeof FinanceSeriesSchema>;
export type FinanceTeacherBreakdown = z.infer<typeof FinanceTeacherBreakdownSchema>;
export type FinanceSystemBreakdown = z.infer<typeof FinanceSystemBreakdownSchema>;
export type FinanceBreakdown = z.infer<typeof FinanceBreakdownSchema>;
export type FinanceLedgerEntry = z.infer<typeof FinanceLedgerEntrySchema>;
export type FinanceLedgerList = z.infer<typeof FinanceLedgerListSchema>;
export type FinanceTeacherStatement = z.infer<typeof FinanceTeacherStatementSchema>;
export type TeacherEarnings = z.infer<typeof TeacherEarningsSchema>;
export type FinanceDateFilterQuery = z.infer<typeof FinanceDateFilterQuerySchema>;
export type FinanceLedgerQuery = z.infer<typeof FinanceLedgerQuerySchema>;
export type TeacherEarningsQuery = z.infer<typeof TeacherEarningsQuerySchema>;
