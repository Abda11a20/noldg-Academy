import { useTranslation } from "react-i18next";
import {
  Button,
  DataTable,
  EditorialRow,
  EmptyState,
  ErrorState,
  Icon,
  Pagination,
  SectionHeader,
  Skeleton,
  Stack,
  SurfacePanel,
  type IconName,
} from "@noldg/ui";
import type { TeacherEarnings } from "@noldg/api/contracts/finance";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";

function EarningsDesktopSummary({ summary }: { summary: TeacherEarnings["summary"] }) {
  const { t } = useTranslation("teacherEarnings");
  const cells: Array<{
    id: string;
    icon: IconName;
    value: string;
    label: string;
    caption?: string;
  }> = [
    {
      id: "gross",
      icon: "wallet",
      value: formatMoney(summary.grossSales),
      label: t("summary.grossSales"),
    },
    {
      id: "fee",
      icon: "info",
      value: formatMoney(summary.platformFee),
      label: t("summary.platformFee"),
      caption: t("summary.commissionApplied", {
        percent: formatNumber(summary.commissionPercentApplied),
      }),
    },
    {
      id: "net",
      icon: "award",
      value: formatMoney(summary.netAmount),
      label: t("summary.netAmount"),
    },
  ];

  return (
    <SurfacePanel
      className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      padded={false}
    >
      {cells.map((cell) => (
        <div className="flex items-start gap-3.5 px-5 py-4" key={cell.id}>
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-foreground">
            <Icon name={cell.icon} size="sm" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-2xl font-bold leading-snug tabular-nums text-foreground">
              {cell.value}
            </div>
            <div className="mt-0.5 text-xs font-medium text-foreground-muted">{cell.label}</div>
            {cell.caption ? (
              <div className="mt-0.5 text-xs text-foreground-muted">{cell.caption}</div>
            ) : null}
          </div>
        </div>
      ))}
    </SurfacePanel>
  );
}

function EarningsMobileBody({ data, locale }: { data: TeacherEarnings; locale: string }) {
  const { t } = useTranslation("teacherEarnings");
  return (
    <div className="space-y-5">
      <div className="space-y-3 border-y border-border-strong py-4">
        <div>
          <p className="text-xs text-foreground-muted">{t("summary.netAmount")}</p>
          <p className="mt-1 font-display text-4xl font-bold leading-none tabular-nums text-foreground">
            {formatMoney(data.summary.netAmount)}
          </p>
        </div>
        <div className="grid grid-cols-2 divide-x divide-border border-t border-border pt-3">
          <div className="pe-3">
            <p className="font-display text-lg font-bold tabular-nums text-foreground">
              {formatMoney(data.summary.grossSales)}
            </p>
            <p className="mt-0.5 text-xs text-foreground-muted">{t("summary.grossSales")}</p>
          </div>
          <div className="ps-3">
            <p className="font-display text-lg font-bold tabular-nums text-foreground">
              {formatMoney(data.summary.platformFee)}
            </p>
            <p className="mt-0.5 text-xs text-foreground-muted">
              {t("summary.commissionApplied", {
                percent: formatNumber(data.summary.commissionPercentApplied),
              })}
            </p>
          </div>
        </div>
      </div>
      <section>
        <SectionHeader level={3} title={t("table.label")} />
        {data.sales.items.length === 0 ? (
          <EmptyState description={t("empty")} icon="wallet" title={t("empty")} />
        ) : (
          <div>
            {data.sales.items.map((row) => (
              <EditorialRow
                key={row.orderId}
                subtitle={`${row.productName} · ${formatCairoDateTime(row.createdAt, locale)}`}
                title={row.studentDisplayName}
                trailing={
                  <span className="font-display text-sm font-bold tabular-nums text-foreground">
                    {formatMoney(row.net)}
                  </span>
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** Renders teacher earnings KPI summary and per-sale table across Mobile and Desktop (no payouts/balances). */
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
  const layoutMode = useLayoutMode();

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

  const pagination =
    data.sales.total > data.sales.pageSize ? (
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
    ) : null;

  if (layoutMode === "mobile") {
    return (
      <Stack spacing="md">
        <EarningsMobileBody data={data} locale={locale} />
        {pagination}
      </Stack>
    );
  }

  return (
    <Stack spacing="lg">
      <EarningsDesktopSummary summary={data.summary} />
      <SurfacePanel className="overflow-hidden" padded={false}>
        <div className="p-5">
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
                render: (row) => (
                  <span className="font-latin font-semibold text-foreground">
                    {formatMoney(row.net)}
                  </span>
                ),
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
        </div>
        {pagination ? (
          <div className="border-t border-border bg-surface-muted/40 px-5 py-3">{pagination}</div>
        ) : null}
      </SurfacePanel>
    </Stack>
  );
}
