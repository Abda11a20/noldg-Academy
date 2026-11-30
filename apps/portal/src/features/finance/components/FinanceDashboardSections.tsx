import { useTranslation } from "react-i18next";
import {
  BarChart,
  Card,
  CardBody,
  EmptyState,
  Grid,
  Heading,
  LineChart,
  Link,
  Stack,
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
    <Stack spacing="sm">
      <StatCard label={label} value={value} />
      <Link className="text-xs font-medium" to={to}>
        {t("dashboard.viewDetails")}
      </Link>
    </Stack>
  );
}

/** Renders the server-computed finance KPI summary cards with statement deep links. */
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

/** Renders the four accessible SVG charts (sales, registrations, top teachers, systems). */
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
      <Card>
        <CardBody>
          <Stack spacing="md">
            <Heading level={2} size="md">
              {t("charts.dailySalesTitle")}
            </Heading>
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
          </Stack>
        </CardBody>
      </Card>
      <Card>
        <CardBody>
          <Stack spacing="md">
            <Heading level={2} size="md">
              {t("charts.registrationsTitle")}
            </Heading>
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
          </Stack>
        </CardBody>
      </Card>
      <Card>
        <CardBody>
          <Stack spacing="md">
            <Heading level={2} size="md">
              {t("charts.topTeachersTitle")}
            </Heading>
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
          </Stack>
        </CardBody>
      </Card>
      <Card>
        <CardBody>
          <Stack spacing="md">
            <Heading level={2} size="md">
              {t("charts.salesBySystemTitle")}
            </Heading>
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
          </Stack>
        </CardBody>
      </Card>
    </Grid>
  );
}
