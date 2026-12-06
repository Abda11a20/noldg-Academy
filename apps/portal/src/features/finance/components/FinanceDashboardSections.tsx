import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  BarChart,
  EmptyState,
  Grid,
  LineChart,
  Link,
  SectionHeader,
  SurfacePanel,
} from "@noldg/ui";
import type {
  FinanceSeries,
  FinanceSummary,
  FinanceSystemBreakdown,
  FinanceTeacherBreakdown,
} from "@noldg/api/contracts/finance";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { buildStatementLink, type FinanceFilterState } from "../period-utils";

interface FinanceKpiCell {
  id: string;
  label: string;
  value: string;
  to: string;
}

function ChartFrame({
  isMobile,
  title,
  children,
}: {
  isMobile: boolean;
  title: string;
  children: ReactNode;
}) {
  if (isMobile) {
    return (
      <section className="space-y-3">
        <SectionHeader level={3} title={title} />
        {children}
      </section>
    );
  }
  return (
    <SurfacePanel className="space-y-4">
      <SectionHeader title={title} />
      {children}
    </SurfacePanel>
  );
}

/** Renders separated Mobile (hero total + 2-col compact grid) and Desktop (elevated SurfacePanel grid) finance KPIs. */
export function FinanceSummarySection({
  summary,
  filters,
}: {
  summary: FinanceSummary;
  filters: FinanceFilterState;
}) {
  const { t } = useTranslation("finance");
  const isMobile = useLayoutMode() === "mobile";

  const secondaryCells: readonly FinanceKpiCell[] = [
    {
      id: "platformFee",
      label: t("summary.platformFee"),
      to: buildStatementLink(filters, { tab: "ledger", type: "platform_fee" }),
      value: formatMoney(summary.platformFee),
    },
    {
      id: "teachersShare",
      label: t("summary.teachersShare"),
      to: buildStatementLink(filters, { tab: "ledger", type: "teacher_share" }),
      value: formatMoney(summary.teachersShare),
    },
    {
      id: "ordersCount",
      label: t("summary.ordersCount"),
      to: buildStatementLink(filters, { tab: "ledger" }),
      value: formatNumber(summary.ordersCount),
    },
    {
      id: "averageOrderValue",
      label: t("summary.averageOrderValue"),
      to: buildStatementLink(filters, { tab: "ledger", type: "sale" }),
      value: formatMoney(summary.averageOrderValue),
    },
    {
      id: "approvalRate",
      label: t("summary.approvalRate"),
      to: buildStatementLink(filters, { tab: "ledger" }),
      value: t("summary.percentValue", { value: formatNumber(summary.approvalRatePercent) }),
    },
    {
      id: "activeStudents",
      label: t("summary.activeStudents"),
      to: buildStatementLink(filters, { tab: "students" }),
      value: formatNumber(summary.activeStudents),
    },
  ];

  const grossCell: FinanceKpiCell = {
    id: "grossSales",
    label: t("summary.grossSales"),
    to: buildStatementLink(filters, { tab: "ledger", type: "sale" }),
    value: formatMoney(summary.grossSales),
  };

  if (isMobile) {
    return (
      <div className="space-y-4 border-y border-border-strong py-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-foreground-muted">{grossCell.label}</div>
            <div className="mt-1 font-display text-3xl font-bold tabular-nums text-foreground">
              {grossCell.value}
            </div>
          </div>
          <Link
            className="shrink-0 border-b border-link pb-0.5 text-xs font-medium no-underline"
            to={grossCell.to}
          >
            {t("dashboard.viewDetails")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
          {secondaryCells.map((cell) => (
            <div className="min-w-0 space-y-1" key={cell.id}>
              <div className="text-xs text-foreground-muted">{cell.label}</div>
              <div className="truncate font-display text-base font-bold tabular-nums text-foreground">
                {cell.value}
              </div>
              <Link
                className="inline-block border-b border-link pb-0.5 text-[11px] font-medium no-underline"
                to={cell.to}
              >
                {t("dashboard.viewDetails")}
              </Link>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const allCells = [grossCell, ...secondaryCells];
  return (
    <SurfacePanel
      className="grid grid-cols-2 divide-x divide-y divide-border lg:grid-cols-4"
      padded={false}
    >
      {allCells.map((cell) => (
        <div className="flex flex-col justify-between gap-3 px-5 py-4" key={cell.id}>
          <div className="space-y-1">
            <div className="text-xs font-medium text-foreground-muted">{cell.label}</div>
            <div className="font-display text-2xl font-bold leading-snug tabular-nums text-foreground">
              {cell.value}
            </div>
          </div>
          <div>
            <Link
              className="border-b border-link pb-0.5 text-xs font-medium no-underline"
              to={cell.to}
            >
              {t("dashboard.viewDetails")}
            </Link>
          </div>
        </div>
      ))}
    </SurfacePanel>
  );
}

/** Renders the four accessible SVG charts framed inside elevated SurfacePanels on Desktop. */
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
  const isMobile = useLayoutMode() === "mobile";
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
      <ChartFrame isMobile={isMobile} title={t("charts.dailySalesTitle")}>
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
      </ChartFrame>
      <ChartFrame isMobile={isMobile} title={t("charts.registrationsTitle")}>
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
      </ChartFrame>
      <ChartFrame isMobile={isMobile} title={t("charts.topTeachersTitle")}>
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
      </ChartFrame>
      <ChartFrame isMobile={isMobile} title={t("charts.salesBySystemTitle")}>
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
      </ChartFrame>
    </Grid>
  );
}
