import { z } from "zod";
import { createCapabilityError } from "../adapters/auth/errors";
import {
  adaptFinanceBreakdown,
  adaptFinanceLedgerList,
  adaptFinanceSeries,
  adaptFinanceSummary,
  adaptFinanceTeacherStatement,
  adaptLiveLedgerList,
  adaptTeacherEarnings,
} from "../adapters/finance";
import { capabilities } from "../config/capabilities";
import {
  FinanceBreakdownDimensionSchema,
  FinanceDateFilterQuerySchema,
  FinanceLedgerQuerySchema,
  FinanceMetricSchema,
  TeacherEarningsQuerySchema,
  type FinanceBreakdown,
  type FinanceBreakdownDimension,
  type FinanceDateFilterQuery,
  type FinanceLedgerList,
  type FinanceLedgerQuery,
  type FinanceMetric,
  type FinanceSeries,
  type FinanceSummary,
  type FinanceTeacherStatement,
  type TeacherEarnings,
  type TeacherEarningsQuery,
} from "../contracts/finance";
import { request } from "../http/client";
import { apiMode } from "../mocks/mode";

const unknownSchema = z.unknown();

function appendOptional(params: URLSearchParams, entries: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(entries)) {
    if (value) params.set(key, value);
  }
}

/** Fetches server-computed super-admin finance summary for a Cairo date range. */
export async function getFinanceSummary(
  query?: FinanceDateFilterQuery,
  signal?: AbortSignal,
): Promise<FinanceSummary> {
  if (!capabilities.financeSummary) throw createCapabilityError("financeSummary");
  const parsed = FinanceDateFilterQuerySchema.parse(query ?? {});
  const params = new URLSearchParams();
  appendOptional(params, { from: parsed.from, to: parsed.to, teacherId: parsed.teacherId });
  const suffix = params.size > 0 ? `?${params.toString()}` : "";
  const raw = await request(`/admin/finance/summary${suffix}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptFinanceSummary(raw);
}

/** Fetches daily Cairo-date time series for sales or registrations. */
export async function getFinanceSeries(
  metric: FinanceMetric,
  query?: FinanceDateFilterQuery,
  signal?: AbortSignal,
): Promise<FinanceSeries> {
  if (!capabilities.financeSeries) throw createCapabilityError("financeSeries");
  const safeMetric = FinanceMetricSchema.parse(metric);
  const parsed = FinanceDateFilterQuerySchema.parse(query ?? {});
  const params = new URLSearchParams({ metric: safeMetric });
  appendOptional(params, { from: parsed.from, to: parsed.to, teacherId: parsed.teacherId });
  const raw = await request(`/admin/finance/series?${params.toString()}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptFinanceSeries(raw);
}

/** Fetches super-admin finance breakdown grouped by teacher or academic system. */
export async function getFinanceBreakdown(
  by: FinanceBreakdownDimension,
  query?: Pick<FinanceDateFilterQuery, "from" | "to">,
  signal?: AbortSignal,
): Promise<FinanceBreakdown> {
  if (!capabilities.financeBreakdown) throw createCapabilityError("financeBreakdown");
  const safeBy = FinanceBreakdownDimensionSchema.parse(by);
  const parsed = FinanceDateFilterQuerySchema.parse(query ?? {});
  const params = new URLSearchParams({ by: safeBy });
  appendOptional(params, { from: parsed.from, to: parsed.to });
  const raw = await request(`/admin/finance/breakdown?${params.toString()}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptFinanceBreakdown(raw);
}

/** Lists immutable append-only ledger entries with filters and pagination. */
export async function listFinanceLedger(
  query?: Partial<FinanceLedgerQuery>,
  signal?: AbortSignal,
): Promise<FinanceLedgerList> {
  if (!capabilities.financeLedger) throw createCapabilityError("financeLedger");
  const parsed = FinanceLedgerQuerySchema.parse(query ?? {});
  if (apiMode === "live") {
    const params = new URLSearchParams({
      page: String(parsed.page),
      limit: String(parsed.pageSize),
      type: "sale",
    });
    appendOptional(params, {
      from: parsed.from,
      to: parsed.to,
      teacherId: parsed.teacherId,
      studentId: parsed.studentId,
      referenceNumber: parsed.orderNumber,
    });
    const raw = await request(`/ledger?${params.toString()}`, unknownSchema, {
      ...(signal ? { signal } : {}),
    });
    return adaptLiveLedgerList(raw);
  }
  const params = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  appendOptional(params, {
    from: parsed.from,
    to: parsed.to,
    teacherId: parsed.teacherId,
    studentId: parsed.studentId,
    type: parsed.type,
    orderNumber: parsed.orderNumber,
  });
  const raw = await request(`/admin/finance/ledger?${params.toString()}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptFinanceLedgerList(raw);
}

/** Fetches per-student revenue breakdown for one teacher in the selected period. */
export async function getFinanceTeacherStatement(
  teacherId: string,
  query?: Pick<FinanceDateFilterQuery, "from" | "to">,
  signal?: AbortSignal,
): Promise<FinanceTeacherStatement> {
  if (!capabilities.financeBreakdown) throw createCapabilityError("financeBreakdown");
  const parsed = FinanceDateFilterQuerySchema.parse(query ?? {});
  const params = new URLSearchParams();
  appendOptional(params, { from: parsed.from, to: parsed.to });
  const suffix = params.size > 0 ? `?${params.toString()}` : "";
  const raw = await request(
    `/admin/finance/teachers/${encodeURIComponent(teacherId)}${suffix}`,
    unknownSchema,
    { ...(signal ? { signal } : {}) },
  );
  return adaptFinanceTeacherStatement(raw);
}

/** Fetches authenticated teacher's earnings summary and sales table (no balances or payouts). */
export async function getTeacherEarnings(
  query?: Partial<TeacherEarningsQuery>,
  signal?: AbortSignal,
): Promise<TeacherEarnings> {
  if (!capabilities.teacherEarnings) throw createCapabilityError("teacherEarnings");
  const parsed = TeacherEarningsQuerySchema.parse(query ?? {});
  const params = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  appendOptional(params, { from: parsed.from, to: parsed.to, courseId: parsed.courseId });
  const raw = await request(`/teacher/earnings?${params.toString()}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptTeacherEarnings(raw);
}
