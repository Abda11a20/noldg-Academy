import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import {
  Button,
  Container,
  EditorialHighlight,
  EmptyState,
  ErrorState,
  Heading,
  Link,
  Skeleton,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  getFinanceBreakdown,
  getFinanceSeries,
  getFinanceSummary,
  listFinanceLedger,
} from "@noldg/api/endpoints/finance";
import type { FinanceDateFilterQuery } from "@noldg/api/contracts/finance";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { FinancePeriodBar } from "../components/FinancePeriodBar";
import {
  FinanceChartsSection,
  FinanceSummarySection,
} from "../components/FinanceDashboardSections";
import { FinanceTablesSection } from "../components/FinanceTablesSection";
import { FINANCE_QUERY_KEYS } from "../finance-query-keys";
import {
  buildStatementLink,
  isInvalidDateRange,
  parseFinanceFilters,
  type FinanceFilterState,
} from "../period-utils";

function useFinanceDashboardQueries(filters: FinanceFilterState) {
  const baseEnabled = !isInvalidDateRange(filters.from, filters.to);
  const queryFilter: FinanceDateFilterQuery = {
    from: filters.from,
    to: filters.to,
    ...(filters.teacherId ? { teacherId: filters.teacherId } : {}),
  };
  const dateOnly = { from: filters.from, to: filters.to };

  const summary = useQuery({
    queryKey: FINANCE_QUERY_KEYS.summary(queryFilter),
    queryFn: ({ signal }) => getFinanceSummary(queryFilter, signal),
    enabled: baseEnabled && capabilities.financeSummary,
  });
  const salesSeries = useQuery({
    queryKey: FINANCE_QUERY_KEYS.series("sales", queryFilter),
    queryFn: ({ signal }) => getFinanceSeries("sales", queryFilter, signal),
    enabled: baseEnabled && capabilities.financeSeries,
  });
  const regSeries = useQuery({
    queryKey: FINANCE_QUERY_KEYS.series("registrations", queryFilter),
    queryFn: ({ signal }) => getFinanceSeries("registrations", queryFilter, signal),
    enabled: baseEnabled && capabilities.financeSeries,
  });
  const teacherBreakdown = useQuery({
    queryKey: FINANCE_QUERY_KEYS.breakdown("teacher", dateOnly),
    queryFn: ({ signal }) => getFinanceBreakdown("teacher", dateOnly, signal),
    enabled: baseEnabled && capabilities.financeBreakdown,
  });
  const systemBreakdown = useQuery({
    queryKey: FINANCE_QUERY_KEYS.breakdown("system", dateOnly),
    queryFn: ({ signal }) => getFinanceBreakdown("system", dateOnly, signal),
    enabled: baseEnabled && capabilities.financeBreakdown,
  });
  const ledger = useQuery({
    queryKey: FINANCE_QUERY_KEYS.ledger({ ...queryFilter, page: 1, pageSize: 10 }),
    queryFn: ({ signal }) => listFinanceLedger({ ...queryFilter, page: 1, pageSize: 10 }, signal),
    enabled: baseEnabled && capabilities.financeLedger,
  });

  return { summary, salesSeries, regSeries, teacherBreakdown, systemBreakdown, ledger };
}

function FinanceSummarySlot({
  filters,
  isError,
  isLoading,
  data,
  onRetry,
}: {
  filters: FinanceFilterState;
  isError: boolean;
  isLoading: boolean;
  data: ReturnType<typeof useFinanceDashboardQueries>["summary"]["data"];
  onRetry: () => void;
}) {
  const { t } = useTranslation(["finance", "common", "errors"]);
  if (isError) {
    return (
      <ErrorState
        action={
          <Button onClick={onRetry} variant="secondary">
            {t("common:retry")}
          </Button>
        }
        description={t("finance:dashboard.errorBody")}
        title={t("finance:dashboard.errorTitle")}
      />
    );
  }
  if (isLoading) return <Skeleton className="h-36 w-full rounded-md" />;
  return data ? <FinanceSummarySection filters={filters} summary={data} /> : null;
}

function buildFilterParams(next: FinanceFilterState): URLSearchParams {
  const params = new URLSearchParams({ preset: next.preset });
  if (next.preset === "custom") {
    params.set("from", next.from);
    params.set("to", next.to);
  }
  if (next.teacherId) params.set("teacherId", next.teacherId);
  return params;
}

function isForbiddenError(error: unknown): boolean {
  return error instanceof AppError && error.status === 403;
}

function extractDashboardBreakdowns(queries: ReturnType<typeof useFinanceDashboardQueries>) {
  const teacherData = queries.teacherBreakdown.data;
  const systemData = queries.systemBreakdown.data;
  const teacherBreakdown = teacherData && teacherData.by === "teacher" ? teacherData : undefined;
  const systemBreakdown = systemData && systemData.by === "system" ? systemData : undefined;
  return {
    teacherBreakdown,
    systemBreakdown,
    teacherRows: teacherBreakdown ? teacherBreakdown.rows : [],
    loadingBreakdowns: queries.teacherBreakdown.isLoading || queries.systemBreakdown.isLoading,
    loadingSeries: queries.salesSeries.isLoading || queries.regSeries.isLoading,
    ledgerEntries: queries.ledger.data ? queries.ledger.data.items : [],
  };
}

function FinanceDashboardContent() {
  const { t } = useTranslation(["finance", "common", "errors"]);
  const isMobile = useLayoutMode() === "mobile";
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFinanceFilters(searchParams);
  const queries = useFinanceDashboardQueries(filters);

  if (!capabilities.financeSummary) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading level={1} size="lg">
            {t("finance:dashboard.title")}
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

  if (isForbiddenError(queries.summary.error)) {
    return (
      <Container size="md">
        <ErrorState description={t("errors:forbidden")} title={t("errors:forbidden")} />
      </Container>
    );
  }

  const {
    teacherBreakdown,
    systemBreakdown,
    teacherRows,
    loadingBreakdowns,
    loadingSeries,
    ledgerEntries,
  } = extractDashboardBreakdowns(queries);

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Stack spacing="sm">
            <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
              {isMobile ? (
                t("finance:dashboard.title")
              ) : (
                <EditorialHighlight>{t("finance:dashboard.title")}</EditorialHighlight>
              )}
            </Heading>
            <Text size="sm" tone="muted">
              {t("finance:dashboard.subtitle")}
            </Text>
          </Stack>
          <Link to={buildStatementLink(filters, { tab: "ledger" })}>
            {t("finance:dashboard.openStatement")}
          </Link>
        </div>

        <FinancePeriodBar
          filters={filters}
          onChange={(next) => setSearchParams(buildFilterParams(next))}
          teachers={teacherRows.map((row) => ({ id: row.id, name: row.name }))}
        />

        <FinanceSummarySlot
          data={queries.summary.data}
          filters={filters}
          isError={queries.summary.isError}
          isLoading={queries.summary.isLoading}
          onRetry={() => void queries.summary.refetch()}
        />

        <FinanceChartsSection
          loadingBreakdowns={loadingBreakdowns}
          loadingSeries={loadingSeries}
          registrationsSeries={queries.regSeries.data}
          salesSeries={queries.salesSeries.data}
          systemBreakdown={systemBreakdown}
          teacherBreakdown={teacherBreakdown}
        />

        <FinanceTablesSection
          filters={filters}
          ledgerEntries={ledgerEntries}
          loadingLedger={queries.ledger.isLoading}
          loadingTeachers={queries.teacherBreakdown.isLoading}
          teacherRows={teacherRows}
        />
      </Stack>
    </Container>
  );
}

/** Super-admin finance overview page with period presets, SVG charts, KPIs, and statement links. */
export function FinanceDashboardPage() {
  return (
    <SuperAdminGuard>
      <FinanceDashboardContent />
    </SuperAdminGuard>
  );
}
