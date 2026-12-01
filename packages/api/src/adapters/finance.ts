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

/** Validates per-teacher student statement response. */
export function adaptFinanceTeacherStatement(payload: unknown): FinanceTeacherStatement {
  return parseStrict(FinanceTeacherStatementSchema, payload);
}

/** Validates teacher earnings response (rejecting balances, payouts, and student contact PII). */
export function adaptTeacherEarnings(payload: unknown): TeacherEarnings {
  return parseStrict(TeacherEarningsSchema, payload);
}
