import { useTranslation } from "react-i18next";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
  Stack,
  StatCard,
  StatGrid,
} from "@noldg/ui";
import type { TeacherEarnings } from "@noldg/api/contracts/finance";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";

/** Renders the teacher earnings KPI summary cards and per-sale table (no balances or payouts). */
export function TeacherEarningsBody({
  data,
  isError,
  isLoading,
  page,
  locale,
  onRetry,
  onPageChange,
}: {
  data: TeacherEarnings | undefined;
  isError: boolean;
  isLoading: boolean;
  page: number;
  locale: string;
  onRetry: () => void;
  onPageChange: (nextPage: number) => void;
}) {
  const { t } = useTranslation(["teacherEarnings", "common"]);
  if (isError) {
    return (
      <ErrorState
        action={
          <Button onClick={onRetry} variant="secondary">
            {t("common:retry")}
          </Button>
        }
        description={t("teacherEarnings:errorBody")}
        title={t("teacherEarnings:errorTitle")}
      />
    );
  }
  if (isLoading) return <Skeleton className="h-48 w-full rounded-md" />;
  if (!data) return null;

  return (
    <Stack spacing="lg">
      <StatGrid columns={3}>
        <StatCard
          label={t("teacherEarnings:summary.grossSales")}
          value={formatMoney(data.summary.grossSales)}
        />
        <StatCard
          label={t("teacherEarnings:summary.platformFee")}
          trend={t("teacherEarnings:summary.commissionApplied", {
            percent: formatNumber(data.summary.commissionPercentApplied),
          })}
          value={formatMoney(data.summary.platformFee)}
        />
        <StatCard
          label={t("teacherEarnings:summary.netAmount")}
          value={formatMoney(data.summary.netAmount)}
        />
      </StatGrid>

      <DataTable
        columns={[
          {
            id: "order",
            header: t("teacherEarnings:table.orderNumber"),
            render: (row) => <span className="font-latin">{row.orderNumber}</span>,
          },
          {
            id: "student",
            header: t("teacherEarnings:table.student"),
            render: (row) => row.studentDisplayName,
          },
          {
            id: "product",
            header: t("teacherEarnings:table.product"),
            render: (row) => row.productName,
          },
          {
            id: "amount",
            header: t("teacherEarnings:table.amount"),
            render: (row) => <span className="font-latin">{formatMoney(row.amount)}</span>,
          },
          {
            id: "fee",
            header: t("teacherEarnings:table.fee"),
            render: (row) => <span className="font-latin">{formatMoney(row.fee)}</span>,
          },
          {
            id: "net",
            header: t("teacherEarnings:table.net"),
            render: (row) => <span className="font-latin">{formatMoney(row.net)}</span>,
          },
          {
            id: "date",
            header: t("teacherEarnings:table.date"),
            render: (row) => (
              <span className="font-latin">{formatCairoDateTime(row.createdAt, locale)}</span>
            ),
          },
        ]}
        emptyContent={
          <EmptyState
            description={t("teacherEarnings:empty")}
            icon="wallet"
            title={t("teacherEarnings:empty")}
          />
        }
        getRowKey={(row) => row.orderId}
        label={t("teacherEarnings:table.label")}
        loading={false}
        loadingContent={<Skeleton className="h-40 w-full" />}
        rows={data.sales.items}
      />

      {data.sales.total > data.sales.pageSize ? (
        <Pagination
          nextLabel={t("common:pagination.next")}
          onPageChange={onPageChange}
          onPageSizeChange={() => undefined}
          page={page}
          pageLabel={t("common:pagination.label")}
          pageSize={data.sales.pageSize}
          pageSizeLabel={t("common:pagination.pageSize")}
          pageSizeOptions={[20]}
          pageSizePlaceholder={String(data.sales.pageSize)}
          pageStatus={(current, count) =>
            t("common:pagination.status", { page: current, pageCount: count })
          }
          previousLabel={t("common:pagination.previous")}
          total={data.sales.total}
        />
      ) : null}
    </Stack>
  );
}
