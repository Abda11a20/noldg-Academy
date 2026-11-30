import { z } from "zod";
import { AppError } from "../errors/app-error";
import {
  FinanceBreakdownSchema,
  FinanceLedgerListSchema,
  FinanceSeriesSchema,
  FinanceSummarySchema,
  FinanceTeacherStatementSchema,
  TeacherEarningsSchema,
  type FinanceBreakdown,
  type FinanceLedgerEntry,
  type FinanceLedgerList,
  type FinanceSeries,
  type FinanceSummary,
  type FinanceTeacherStatement,
  type TeacherEarnings,
} from "../contracts/finance";

const INVALID_RESPONSE = {
  code: "RESPONSE_VALIDATION_FAILED",
  status: 502,
  message_key: "errors:invalidResponse",
} as const;

function parseStrict<T>(schema: z.ZodType<T>, payload: unknown): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError({ ...INVALID_RESPONSE, details: parsed.error.issues });
  }
  return parsed.data;
}

const LegacyLedgerRowSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  amount: z.union([z.number(), z.string()]),
  referenceNumber: z.string().min(1),
  teacher: z.object({ id: z.string().min(1), name: z.string().min(1) }).optional(),
  teacherId: z.string().min(1).optional(),
  student: z.object({ id: z.string().min(1), name: z.string().min(1) }).optional(),
  occurredAt: z.string().min(1),
});

const LegacyLedgerEnvelopeSchema = z.object({
  data: z.array(LegacyLedgerRowSchema),
  pagination: z
    .object({
      page: z.number().int().positive(),
      limit: z.number().int().positive(),
      total: z.number().int().nonnegative(),
    })
    .optional(),
});

/** Validates server-computed super-admin finance summary response. */
export function adaptFinanceSummary(payload: unknown): FinanceSummary {
  return parseStrict(FinanceSummarySchema, payload);
}

/** Validates daily Cairo-date finance time series response. */
export function adaptFinanceSeries(payload: unknown): FinanceSeries {
  return parseStrict(FinanceSeriesSchema, payload);
}

/** Validates teacher or academic-system finance breakdown response. */
export function adaptFinanceBreakdown(payload: unknown): FinanceBreakdown {
  return parseStrict(FinanceBreakdownSchema, payload);
}

/** Validates target append-only ledger list response. */
export function adaptFinanceLedgerList(payload: unknown): FinanceLedgerList {
  return parseStrict(FinanceLedgerListSchema, payload);
}

function adaptLegacyLedgerRow(
  row: z.infer<typeof LegacyLedgerRowSchema>,
): FinanceLedgerEntry | null {
  if (row.type !== "sale") return null;
  const numericAmount = typeof row.amount === "number" ? row.amount : Number(row.amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 0) return null;
  return {
    id: row.id,
    type: "sale",
    amount: numericAmount,
    orderNumber: row.referenceNumber,
    teacher: row.teacher ?? { id: row.teacherId ?? "unknown", name: "—" },
    studentDisplayName: row.student?.name ?? "—",
    createdAt: row.occurredAt,
  };
}

/** Adapts legacy `GET /api/ledger` rows, filtering out out-of-scope `teacher_payout` movements. */
export function adaptLiveLedgerList(payload: unknown): FinanceLedgerList {
  const legacy = parseStrict(LegacyLedgerEnvelopeSchema, payload);
  const items = legacy.data
    .map(adaptLegacyLedgerRow)
    .filter((entry): entry is FinanceLedgerEntry => entry !== null);
  const pagination = legacy.pagination;
  return parseStrict(FinanceLedgerListSchema, {
    items,
    page: pagination?.page ?? 1,
    pageSize: pagination?.limit ?? 20,
    total: pagination?.total ?? items.length,
  });
}

/** Validates per-teacher student statement response. */
export function adaptFinanceTeacherStatement(payload: unknown): FinanceTeacherStatement {
  return parseStrict(FinanceTeacherStatementSchema, payload);
}

/** Validates teacher earnings response (rejecting balances, payouts, and student contact PII). */
export function adaptTeacherEarnings(payload: unknown): TeacherEarnings {
  return parseStrict(TeacherEarningsSchema, payload);
}
