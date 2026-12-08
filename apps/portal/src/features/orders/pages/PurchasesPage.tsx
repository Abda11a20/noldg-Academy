import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  EditorialHighlight,
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  Pagination,
  SegmentTabs,
  Select,
  Skeleton,
  SurfacePanel,
} from "@noldg/ui";
import { AppError } from "@noldg/api/errors";
import type { OrderListQuery, OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney } from "../../../shared/i18n/formatting";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { getStudentPurchasePath } from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { OrderCard } from "../components/OrderCard";
import { useStudentOrders } from "../hooks/useOrders";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const STUDENT_ORDER_STATUSES = [
  "awaiting_payment",
  "completed",
  "rejected",
  "expired",
  "cancelled",
  "closed",
] as const;

function parseStudentOrderStatus(value: string | undefined): OrderListQuery["status"] {
  return STUDENT_ORDER_STATUSES.find((status) => status === value);
}

function mobileStatusTone(
  status: OrderSummary["status"],
): "warning" | "primary" | "danger" | "neutral" {
  if (status === "awaiting_payment") return "warning";
  if (status === "completed") return "primary";
  if (status === "rejected") return "danger";
  return "neutral";
}

function MobilePurchasesList({
  items,
  status,
  onStatusChange,
}: {
  items: readonly OrderSummary[];
  status: OrderListQuery["status"];
  onStatusChange: (value: string) => void;
}) {
  const { t } = useTranslation("orders");
  const activeTab = status === "awaiting_payment" || status === "completed" ? status : "all";

  return (
    <div className="space-y-4">
      <SegmentTabs
        className="-mx-5 px-5"
        items={[
          { value: "all", label: t("mobileTabs.all") },
          { value: "awaiting_payment", label: t("mobileTabs.awaiting") },
          { value: "completed", label: t("mobileTabs.completed") },
        ]}
        label={t("statusLabel")}
        onValueChange={onStatusChange}
        value={activeTab}
      />
      {items.length > 0 ? (
        <div>
          {items.map((order) => (
            <EditorialRow
              key={order.id}
              subtitle={`${order.orderNumber} · ${formatMoney(order.priceSnapshot.amount)}`}
              title={order.product.name}
              to={getStudentPurchasePath(order.id)}
              trailing={
                <Badge size="sm" tone={mobileStatusTone(order.status)}>
                  {t(`status.${order.status}`)}
                </Badge>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState icon="book" title={t("emptyTitle")} description={t("emptyDescription")} />
      )}
    </div>
  );
}

function PurchasesContent() {
  const { t } = useTranslation("orders");
  const layoutMode = useLayoutMode();
  const list = useListUrlState();
  const status = parseStudentOrderStatus(list.state.filters.status);
  const query = useMemo(
    () => ({
      page: list.state.page,
      pageSize: list.state.pageSize,
      ...(status ? { status } : {}),
    }),
    [list.state.page, list.state.pageSize, status],
  );
  const result = useStudentOrders(query);
  const handleStatusChange = (value: string) =>
    list.setFilters(value === "all" ? {} : { status: value });

  if (result.isPending)
    return (
      <section className="mx-auto max-w-5xl space-y-4">
        {layoutMode === "desktop" ? <Heading level={1}>{t("listTitle")}</Heading> : null}
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </section>
    );
  if (result.isError)
    return (
      <ErrorState
        title={t("loadError")}
        description={
          result.error instanceof AppError && result.error.status === 403
            ? t("403")
            : t("loadError")
        }
        retryLabel={t("retry")}
        onRetry={() => void result.refetch()}
      />
    );

  if (layoutMode === "mobile") {
    return (
      <section className="pb-6">
        <MobilePurchasesList
          items={result.data.items}
          onStatusChange={handleStatusChange}
          status={status}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{t("listTitle")}</EditorialHighlight>
        </Heading>
        <Button size="sm" variant="secondary" onClick={() => void result.refetch()}>
          {t("refresh")}
        </Button>
      </header>

      <SurfacePanel className="space-y-5">
        <div className="max-w-xs">
          <Select
            id="purchase-status"
            label={t("statusLabel")}
            placeholder={t("allStatuses")}
            value={status ?? "all"}
            onValueChange={handleStatusChange}
            options={[
              { value: "all", label: t("allStatuses") },
              { value: "awaiting_payment", label: t("status.awaiting_payment") },
              { value: "completed", label: t("status.completed") },
              { value: "rejected", label: t("status.rejected") },
              { value: "expired", label: t("status.expired") },
              { value: "cancelled", label: t("status.cancelled") },
            ]}
          />
        </div>
        {result.data.items.length ? (
          <div className="border-t border-border">
            {result.data.items.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                href={getStudentPurchasePath(order.id)}
                labels={{
                  awaiting_payment: t("status.awaiting_payment"),
                  completed: t("status.completed"),
                  rejected: t("status.rejected"),
                  expired: t("status.expired"),
                  cancelled: t("status.cancelled"),
                }}
                remainingLabel={t("remainingTime")}
                receivedAtMs={result.dataUpdatedAt}
              />
            ))}
          </div>
        ) : (
          <EmptyState icon="book" title={t("emptyTitle")} description={t("emptyDescription")} />
        )}
        <Pagination
          page={result.data.page}
          pageSize={result.data.pageSize}
          total={result.data.total}
          pageLabel={t("listTitle")}
          pageSizeLabel={t("pageSize")}
          pageSizePlaceholder={t("pageSize")}
          previousLabel={t("previous")}
          nextLabel={t("next")}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          pageStatus={(page, pages) => t("page", { page, pages })}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </SurfacePanel>
    </section>
  );
}

/** Renders separated Mobile (`SegmentTabs` + hairline rows) and Desktop (`SurfacePanel`) purchase history. */
export function PurchasesPage() {
  const { t } = useTranslation("orders");
  if (isPlayStoreApp()) {
    return (
      <EmptyState
        description={t("playStorePurchasesDescription")}
        icon="book"
        title={t("playStorePurchasesTitle")}
      />
    );
  }
  return <PurchasesContent />;
}
