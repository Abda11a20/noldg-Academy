import type {
  FinanceBreakdownDimension,
  FinanceDateFilterQuery,
  FinanceLedgerQuery,
  FinanceMetric,
} from "@noldg/api/contracts/finance";

export const FINANCE_QUERY_KEYS = {
  summary: (query: FinanceDateFilterQuery) => ["finance", "summary", query] as const,
  series: (metric: FinanceMetric, query: FinanceDateFilterQuery) =>
    ["finance", "series", metric, query] as const,
  breakdown: (by: FinanceBreakdownDimension, query: FinanceDateFilterQuery) =>
    ["finance", "breakdown", by, query] as const,
  ledger: (query: Partial<FinanceLedgerQuery>) => ["finance", "ledger", query] as const,
  teacherDetail: (teacherId: string, query: Pick<FinanceDateFilterQuery, "from" | "to">) =>
    ["finance", "teacher-detail", teacherId, query] as const,
} as const;
