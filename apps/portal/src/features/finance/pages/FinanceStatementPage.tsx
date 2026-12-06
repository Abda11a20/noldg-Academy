import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import {
  Container,
  EditorialHighlight,
  EmptyState,
  ErrorState,
  Heading,
  Link,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { getFinanceBreakdown, listFinanceLedger } from "@noldg/api/endpoints/finance";
import type { FinanceLedgerEntryType, FinanceLedgerQuery } from "@noldg/api/contracts/finance";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { FinancePeriodBar } from "../components/FinancePeriodBar";
import { FinanceStatementTabs, type StatementTab } from "../components/FinanceStatementTabs";
import { FinanceLedgerPanel } from "../components/FinanceLedgerPanel";
import { FINANCE_QUERY_KEYS } from "../finance-query-keys";
import { isInvalidDateRange, parseFinanceFilters, type FinanceFilterState } from "../period-utils";

function parseTab(raw: string | null): StatementTab {
  return raw === "teachers" || raw === "students" || raw === "ledger" ? raw : "teachers";
}

function parseEntryType(raw: string | null): FinanceLedgerEntryType | undefined {
  return raw === "sale" || raw === "platform_fee" || raw === "teacher_share" ? raw : undefined;
}

function parseStatementParams(searchParams: URLSearchParams) {
  return {
    filters: parseFinanceFilters(searchParams),
    tab: parseTab(searchParams.get("tab")),
    entryType: parseEntryType(searchParams.get("type")),
    studentId: searchParams.get("studentId") ?? "",
    orderNumber: searchParams.get("orderNumber") ?? "",
    page: Math.max(1, Number(searchParams.get("page") ?? "1") || 1),
  };
}

function isForbidden(error: unknown): boolean {
  return error instanceof AppError && error.status === 403;
}

function buildLedgerQuery(
  params: ReturnType<typeof parseStatementParams>,
): Partial<FinanceLedgerQuery> {
  const { filters, studentId, entryType, orderNumber, page } = params;
  return {
    from: filters.from,
    to: filters.to,
    ...(filters.teacherId ? { teacherId: filters.teacherId } : {}),
    ...(studentId ? { studentId } : {}),
    ...(entryType ? { type: entryType } : {}),
    ...(orderNumber ? { orderNumber } : {}),
    page,
    pageSize: 20,
  };
}

function applyParamUpdates(
  current: URLSearchParams,
  updates: Record<string, string | undefined>,
): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(updates)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}

function buildPeriodUpdates(next: FinanceFilterState): Record<string, string | undefined> {
  return {
    preset: next.preset,
    from: next.preset === "custom" ? next.from : undefined,
    to: next.preset === "custom" ? next.to : undefined,
    teacherId: next.teacherId || undefined,
    page: "1",
  };
}

function useStatementQueries(parsed: ReturnType<typeof parseStatementParams>) {
  const { filters, tab } = parsed;
  const rangeInvalid = isInvalidDateRange(filters.from, filters.to);
  const ledgerQueryParams = buildLedgerQuery(parsed);

  const teacherBreakdownQuery = useQuery({
    queryKey: FINANCE_QUERY_KEYS.breakdown("teacher", { from: filters.from, to: filters.to }),
    queryFn: ({ signal }) =>
      getFinanceBreakdown("teacher", { from: filters.from, to: filters.to }, signal),
    enabled: !rangeInvalid && capabilities.financeBreakdown,
  });

  const ledgerQuery = useQuery({
    queryKey: FINANCE_QUERY_KEYS.ledger(ledgerQueryParams),
    queryFn: ({ signal }) => listFinanceLedger(ledgerQueryParams, signal),
    enabled: !rangeInvalid && capabilities.financeLedger && tab !== "teachers",
  });

  const teacherData = teacherBreakdownQuery.data;
  const teacherRows = teacherData && teacherData.by === "teacher" ? teacherData.rows : [];
  const ledgerData = ledgerQuery.data;

  return {
    teacherBreakdownQuery,
    ledgerQuery,
    teacherRows,
    ledgerItems: ledgerData ? ledgerData.items : [],
    ledgerTotal: ledgerData ? ledgerData.total : 0,
    ledgerPageSize: ledgerData ? ledgerData.pageSize : 20,
    forbidden: isForbidden(ledgerQuery.error) || isForbidden(teacherBreakdownQuery.error),
  };
}

function FinanceStatementContent() {
  const { t } = useTranslation(["finance", "common", "errors"]);
  const isMobile = useLayoutMode() === "mobile";
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = parseStatementParams(searchParams);
  const { filters, tab, entryType, studentId, orderNumber, page } = parsed;
  const {
    teacherBreakdownQuery,
    ledgerQuery,
    teacherRows,
    ledgerItems,
    ledgerTotal,
    ledgerPageSize,
    forbidden,
  } = useStatementQueries(parsed);

  const patchParams = (updates: Record<string, string | undefined>) =>
    setSearchParams(applyParamUpdates(searchParams, updates));

  if (!capabilities.financeLedger && !capabilities.financeBreakdown) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading level={1} size="lg">
            {t("finance:statement.title")}
          </Heading>
          <EmptyState
            description={t("finance:dashboard.unavailable")}
            icon="wallet"
            title={t("finance:dashboard.unavailable")}
          />
        </Stack>
      </Container>
    );
  }

  if (forbidden) {
    return (
      <Container size="md">
        <ErrorState description={t("errors:forbidden")} title={t("errors:forbidden")} />
      </Container>
    );
  }

  const periodSearch = new URLSearchParams({ from: filters.from, to: filters.to }).toString();

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Stack spacing="sm">
            <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
              {isMobile ? (
                t("finance:statement.title")
              ) : (
                <EditorialHighlight>{t("finance:statement.title")}</EditorialHighlight>
              )}
            </Heading>
            <Text size="sm" tone="muted">
              {t("finance:statement.subtitle")}
            </Text>
          </Stack>
          <Link to={ROUTE_PATHS.adminFinance}>{t("finance:statement.backToDashboard")}</Link>
        </div>

        <FinancePeriodBar
          filters={filters}
          onChange={(next) => patchParams(buildPeriodUpdates(next))}
          showTeacherFilter={tab !== "teachers"}
          teachers={teacherRows.map((row) => ({ id: row.id, name: row.name }))}
        />

        <FinanceStatementTabs
          entryType={entryType}
          ledgerPanel={
            <FinanceLedgerPanel
              isError={ledgerQuery.isError}
              isLoading={ledgerQuery.isLoading}
              items={ledgerItems}
              onPageChange={(nextPage) => patchParams({ page: String(nextPage) })}
              onRetry={() => void ledgerQuery.refetch()}
              page={page}
              pageSize={ledgerPageSize}
              periodSearch={periodSearch}
              total={ledgerTotal}
            />
          }
          loadingTeachers={teacherBreakdownQuery.isLoading}
          onPatch={patchParams}
          orderNumber={orderNumber}
          periodSearch={periodSearch}
          studentId={studentId}
          tab={tab}
          teacherRows={teacherRows}
        />
      </Stack>
    </Container>
  );
}

/** Super-admin finance statement page with by-teacher, by-student, and read-only ledger tabs. */
export function FinanceStatementPage() {
  return (
    <SuperAdminGuard>
      <FinanceStatementContent />
    </SuperAdminGuard>
  );
}
