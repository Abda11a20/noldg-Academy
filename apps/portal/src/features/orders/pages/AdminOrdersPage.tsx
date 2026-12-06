import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AppError } from "@noldg/api/errors";
import {
  Button,
  Container,
  EditorialHighlight,
  EmptyState,
  ErrorState,
  Heading,
  Pagination,
  Skeleton,
  SurfacePanel,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { OrderListQuery } from "@noldg/api/contracts/orders";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import {
  AdminOrdersDesktopTable,
  AdminOrdersMobileList,
  AdminOrdersToolbar,
} from "../components/AdminOrdersViews";
import { useAdminOrders } from "../hooks/useOrders";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const ORDER_STATUSES = ["awaiting_payment", "completed", "rejected", "closed"] as const;

function getOrderStatus(value: string | undefined): OrderListQuery["status"] {
  return value && ORDER_STATUSES.includes(value as (typeof ORDER_STATUSES)[number])
    ? (value as OrderListQuery["status"])
    : undefined;
}

function getAdvancedFilters(filters: Record<string, string>, enabled: boolean) {
  if (!enabled) return {};
  return {
    ...(filters.teacherId ? { teacherId: filters.teacherId } : {}),
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(filters.expiringSoon === "true" ? { expiringSoon: true } : {}),
  };
}

function buildOrderQuery(
  page: number,
  pageSize: number,
  search: string,
  filters: Record<string, string>,
  filtersEnabled: boolean,
): OrderListQuery {
  const status = filters.status;
  return {
    page,
    pageSize,
    search,
    ...(getOrderStatus(status) ? { status: getOrderStatus(status) } : {}),
    ...getAdvancedFilters(filters, filtersEnabled),
  };
}

function AdminOrdersBody({
  isMobile,
  data,
  dataUpdatedAt,
  onPageChange,
  onPageSizeChange,
}: {
  isMobile: boolean;
  data: {
    items: Parameters<typeof AdminOrdersMobileList>[0]["items"];
    page: number;
    pageSize: number;
    total: number;
  };
  dataUpdatedAt: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}) {
  const { t } = useTranslation("orders");
  const statusLabels = {
    awaiting_payment: t("status.awaiting_payment"),
    completed: t("status.completed"),
    rejected: t("status.rejected"),
    expired: t("status.expired"),
    cancelled: t("status.cancelled"),
  } as const;

  const listContent = !data.items.length ? (
    <EmptyState description={t("emptyDescription")} icon="book" title={t("emptyTitle")} />
  ) : isMobile ? (
    <AdminOrdersMobileList
      items={data.items}
      labels={statusLabels}
      receivedAtMs={dataUpdatedAt}
      remainingLabel={t("remainingTime")}
    />
  ) : (
    <AdminOrdersDesktopTable
      items={data.items}
      labels={statusLabels}
      receivedAtMs={dataUpdatedAt}
      remainingLabel={t("remainingTime")}
    />
  );

  const pagination = (
    <Pagination
      nextLabel={t("next")}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      page={data.page}
      pageLabel={t("ordersTitle")}
      pageSize={data.pageSize}
      pageSizeLabel={t("pageSize")}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      pageSizePlaceholder={t("pageSize")}
      pageStatus={(page, pages) => t("page", { page, pages })}
      previousLabel={t("previous")}
      total={data.total}
    />
  );

  return (
    <>
      {listContent}
      {isMobile ? (
        data.total > data.pageSize ? (
          pagination
        ) : null
      ) : (
        <SurfacePanel className="py-3">{pagination}</SurfacePanel>
      )}
    </>
  );
}

/** Renders the separated Desktop and Mobile admin orders review queue with URL-backed filters and pagination. */
export function AdminOrdersPage() {
  const { t } = useTranslation("orders");
  const isMobile = useLayoutMode() === "mobile";
  const list = useListUrlState();
  const status = list.state.filters.status ?? "all";
  const filtersEnabled = capabilities.orderAdminFilters;
  const query = useMemo(
    () =>
      buildOrderQuery(
        list.state.page,
        list.state.pageSize,
        list.state.search,
        list.state.filters,
        filtersEnabled,
      ),
    [list.state, filtersEnabled],
  );
  const result = useAdminOrders(query);

  const handleStatusChange = (value: string) => {
    const nextFilters = { ...list.state.filters };
    if (value === "all") delete nextFilters.status;
    else nextFilters.status = value;
    list.setFilters(nextFilters);
  };

  if (result.isPending) {
    return (
      <Container size="lg">
        <section className="space-y-4">
          <Heading level={1}>{t("ordersTitle")}</Heading>
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </section>
      </Container>
    );
  }

  if (result.isError) {
    const isForbidden = result.error instanceof AppError && result.error.status === 403;
    return (
      <Container size="lg">
        <ErrorState
          description={isForbidden ? t("403") : t("loadError")}
          onRetry={() => void result.refetch()}
          retryLabel={t("retry")}
          title={t("loadError")}
        />
      </Container>
    );
  }

  return (
    <Container size="lg">
      <section className="space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
            {isMobile ? (
              t("ordersTitle")
            ) : (
              <EditorialHighlight>{t("ordersTitle")}</EditorialHighlight>
            )}
          </Heading>
          <Button size={isMobile ? "sm" : "md"} to={ROUTE_PATHS.adminManualOrder}>
            {isMobile ? t("newManualShort") : t("manualTitle")}
          </Button>
        </header>

        <AdminOrdersToolbar
          filters={list.state.filters}
          filtersEnabled={filtersEnabled}
          isMobile={isMobile}
          onFiltersChange={list.setFilters}
          onSearch={list.setSearch}
          onStatusChange={handleStatusChange}
          search={list.state.search}
          status={status}
        />

        <AdminOrdersBody
          data={result.data}
          dataUpdatedAt={result.dataUpdatedAt}
          isMobile={isMobile}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </section>
    </Container>
  );
}
