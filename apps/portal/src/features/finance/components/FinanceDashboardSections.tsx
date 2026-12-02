import { useTranslation } from "react-i18next";
import {
  BarChart,
  EmptyState,
  Grid,
  LineChart,
  Link,
  SectionHeader,
  StatCard,
  StatGrid,
} from "@noldg/ui";
import type {
  FinanceSeries,
  FinanceSummary,
  FinanceSystemBreakdown,
  FinanceTeacherBreakdown,
} from "@noldg/api/contracts/finance";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { buildStatementLink, type FinanceFilterState } from "../period-utils";

function LinkedStat({ label, value, to }: { label: string; value: string; to: string }) {
  const { t } = useTranslation("finance");
  return (
    <div className="flex flex-col justify-between bg-background">
      <StatCard label={label} value={value} />
      <div className="px-4 pb-4 sm:px-5">
        <Link className="border-b border-link pb-0.5 text-xs font-medium no-underline" to={to}>
          {t("dashboard.viewDetails")}
        </Link>
      </div>
    </div>
  );
}

/** Renders editorial hairline finance KPI summary cells with statement deep links. */
export function FinanceSummarySection({
  summary,
  filters,
}: {
  summary: FinanceSummary;
  filters: FinanceFilterState;
}) {
  const { t } = useTranslation("finance");
  return (
    <StatGrid columns={4}>
      <LinkedStat
        label={t("summary.grossSales")}
        to={buildStatementLink(filters, { tab: "ledger", type: "sale" })}
        value={formatMoney(summary.grossSales)}
      />
      <LinkedStat
        label={t("summary.platformFee")}
        to={buildStatementLink(filters, { tab: "ledger", type: "platform_fee" })}
        value={formatMoney(summary.platformFee)}
      />
      <LinkedStat
        label={t("summary.teachersShare")}
        to={buildStatementLink(filters, { tab: "ledger", type: "teacher_share" })}
        value={formatMoney(summary.teachersShare)}
      />
      <LinkedStat
        label={t("summary.ordersCount")}
        to={buildStatementLink(filters, { tab: "ledger" })}
        value={formatNumber(summary.ordersCount)}
      />
      <LinkedStat
        label={t("summary.averageOrderValue")}
        to={buildStatementLink(filters, { tab: "ledger", type: "sale" })}
        value={formatMoney(summary.averageOrderValue)}
      />
      <LinkedStat
        label={t("summary.approvalRate")}
        to={buildStatementLink(filters, { tab: "ledger" })}
        value={t("summary.percentValue", { value: formatNumber(summary.approvalRatePercent) })}
      />
      <LinkedStat
        label={t("summary.activeStudents")}
        to={buildStatementLink(filters, { tab: "students" })}
        value={formatNumber(summary.activeStudents)}
      />
    </StatGrid>
  );
}

/** Renders the four accessible SVG charts framed with editorial hairline section headers. */
export function FinanceChartsSection({
  salesSeries,
  registrationsSeries,
  teacherBreakdown,
  systemBreakdown,
  loadingSeries,
  loadingBreakdowns,
}: {
  salesSeries: FinanceSeries | undefined;
  registrationsSeries: FinanceSeries | undefined;
  teacherBreakdown: FinanceTeacherBreakdown | undefined;
  systemBreakdown: FinanceSystemBreakdown | undefined;
  loadingSeries: boolean;
  loadingBreakdowns: boolean;
}) {
  const { t } = useTranslation("finance");
  const emptyChart = (
    <EmptyState description={t("charts.empty")} icon="file" title={t("charts.empty")} />
  );
  const salesPoints = (salesSeries?.points ?? []).map((point) => ({
    id: point.date,
    label: point.date,
    value: point.value,
    formattedValue: formatMoney(point.value),
  }));
  const regPoints = (registrationsSeries?.points ?? []).map((point) => ({
    id: point.date,
    label: point.date,
    value: point.value,
    formattedValue: formatNumber(point.value),
  }));
  const teacherBars = (teacherBreakdown?.rows ?? []).slice(0, 8).map((row) => ({
    id: row.id,
    label: row.name,
    value: row.amount,
    formattedValue: formatMoney(row.amount),
  }));
  const systemBars = (systemBreakdown?.rows ?? []).map((row) => ({
    id: row.system,
    label: row.system,
    value: row.amount,
    formattedValue: formatMoney(row.amount),
  }));

  return (
    <Grid columns={2}>
      <section className="space-y-4">
        <SectionHeader title={t("charts.dailySalesTitle")} />
        <LineChart
          emptyContent={emptyChart}
          labelColumnHeader={t("charts.dateColumn")}
          legendLabel={t("charts.dailySalesLegend")}
          loading={loadingSeries}
          loadingLabel={t("charts.loading")}
          points={salesPoints}
          summaryLabel={t("charts.dailySalesSummary")}
          tone="primary"
          valueColumnHeader={t("charts.amountColumn")}
          viewAsChartLabel={t("charts.viewAsChart")}
          viewAsTableLabel={t("charts.viewAsTable")}
        />
      </section>
      <section className="space-y-4">
        <SectionHeader title={t("charts.registrationsTitle")} />
        <LineChart
          emptyContent={emptyChart}
          labelColumnHeader={t("charts.dateColumn")}
          legendLabel={t("charts.registrationsLegend")}
          loading={loadingSeries}
          loadingLabel={t("charts.loading")}
          points={regPoints}
          summaryLabel={t("charts.registrationsSummary")}
          tone="accent"
          valueColumnHeader={t("charts.countColumn")}
          viewAsChartLabel={t("charts.viewAsChart")}
          viewAsTableLabel={t("charts.viewAsTable")}
        />
      </section>
      <section className="space-y-4">
        <SectionHeader title={t("charts.topTeachersTitle")} />
        <BarChart
          emptyContent={emptyChart}
          items={teacherBars}
          labelColumnHeader={t("charts.teacherColumn")}
          legendLabel={t("charts.topTeachersLegend")}
          loading={loadingBreakdowns}
          loadingLabel={t("charts.loading")}
          summaryLabel={t("charts.topTeachersSummary")}
          tone="primary"
          valueColumnHeader={t("charts.amountColumn")}
          viewAsChartLabel={t("charts.viewAsChart")}
          viewAsTableLabel={t("charts.viewAsTable")}
        />
      </section>
      <section className="space-y-4">
        <SectionHeader title={t("charts.salesBySystemTitle")} />
        <BarChart
          emptyContent={emptyChart}
          items={systemBars}
          labelColumnHeader={t("charts.systemColumn")}
          legendLabel={t("charts.salesBySystemLegend")}
          loading={loadingBreakdowns}
          loadingLabel={t("charts.loading")}
          summaryLabel={t("charts.salesBySystemSummary")}
          tone="accent"
          valueColumnHeader={t("charts.amountColumn")}
          viewAsChartLabel={t("charts.viewAsChart")}
          viewAsTableLabel={t("charts.viewAsTable")}
        />
      </section>
    </Grid>
  );
}
