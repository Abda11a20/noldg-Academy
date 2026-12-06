import { useTranslation } from "react-i18next";
import {
  Button,
  Countdown,
  EditorialRow,
  Link,
  SearchField,
  SegmentTabs,
  StatusBadge,
  SurfacePanel,
} from "@noldg/ui";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney } from "../../../shared/i18n/formatting";
import { getAdminOrderPath } from "../../../shared/navigation/routes";
import { useServerCountdown } from "../../../shared/time/useServerCountdown";
import { AdminOrderFilters } from "./AdminOrderFilters";

/** Renders separated Mobile (SegmentTabs + underline search) and Desktop (SurfacePanel + advanced filters) order controls. */
export function AdminOrdersToolbar({
  isMobile,
  search,
  status,
  filters,
  filtersEnabled,
  onSearch,
  onStatusChange,
  onFiltersChange,
}: {
  isMobile: boolean;
  search: string;
  status: string;
  filters: Record<string, string>;
  filtersEnabled: boolean;
  onSearch: (value: string) => void;
  onStatusChange: (value: string) => void;
  onFiltersChange: (next: Record<string, string>) => void;
}) {
  const { t } = useTranslation("orders");
  const statusTabs = [
    { value: "all", label: t("allStatuses") },
    { value: "awaiting_payment", label: t("status.awaiting_payment") },
    { value: "completed", label: t("status.completed") },
    { value: "rejected", label: t("status.rejected") },
    { value: "closed", label: t("closed") },
  ];

  if (isMobile) {
    return (
      <div className="space-y-4">
        <SegmentTabs
          items={statusTabs}
          label={t("statusLabel")}
          onValueChange={onStatusChange}
          value={status}
        />
        <SearchField
          id="orders-search"
          label={t("search")}
          onChange={(event) => onSearch(event.currentTarget.value)}
          placeholder={t("search")}
          value={search}
          variant="underline"
        />
      </div>
    );
  }

  return (
    <SurfacePanel className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-64 flex-1">
          <SearchField
            id="orders-search"
            label={t("search")}
            onChange={(event) => onSearch(event.currentTarget.value)}
            placeholder={t("search")}
            value={search}
          />
        </div>
        <SegmentTabs
          items={statusTabs}
          label={t("statusLabel")}
          onValueChange={onStatusChange}
          value={status}
        />
      </div>
      {filtersEnabled ? <AdminOrderFilters filters={filters} onChange={onFiltersChange} /> : null}
    </SurfacePanel>
  );
}

type OrderStatusLabels = Readonly<Record<OrderSummary["status"], string>>;

function OrderRemainingCountdown({
  order,
  receivedAtMs,
  remainingLabel,
}: {
  order: OrderSummary;
  receivedAtMs: number;
  remainingLabel: string;
}) {
  const remaining = useServerCountdown(order.expiresAt ?? "", order.serverNow ?? "", receivedAtMs);
  if (order.status !== "awaiting_payment" || !order.expiresAt || !order.serverNow) return null;
  return <Countdown label={remainingLabel} remainingSeconds={remaining} />;
}

/** Mobile & APK hairline orders review queue matching `admin_1.html`. */
export function AdminOrdersMobileList({
  items,
  labels,
  receivedAtMs,
  remainingLabel,
}: {
  items: readonly OrderSummary[];
  labels: OrderStatusLabels;
  receivedAtMs: number;
  remainingLabel: string;
}) {
  return (
    <div>
      {items.map((order) => {
        const title = order.student
          ? `${order.orderNumber} · ${order.student.name}`
          : order.orderNumber;
        const subtitle = `${order.product.name} · ${formatMoney(order.priceSnapshot.amount)}`;
        return (
          <div key={order.id}>
            <EditorialRow
              subtitle={subtitle}
              title={title}
              to={getAdminOrderPath(order.id)}
              trailing={<StatusBadge labels={labels} status={order.status} />}
            />
            {order.status === "awaiting_payment" && order.expiresAt && order.serverNow ? (
              <div className="-mt-1 pb-2 text-xs text-foreground-muted">
                <OrderRemainingCountdown
                  order={order}
                  receivedAtMs={receivedAtMs}
                  remainingLabel={remainingLabel}
                />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/** Desktop elevated SurfacePanel orders review table. */
export function AdminOrdersDesktopTable({
  items,
  labels,
  receivedAtMs,
  remainingLabel,
}: {
  items: readonly OrderSummary[];
  labels: OrderStatusLabels;
  receivedAtMs: number;
  remainingLabel: string;
}) {
  const { t } = useTranslation("orders");

  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-muted/40 text-xs text-foreground-muted">
              <th className="px-5 py-3 text-start font-medium">{t("adminTable.orderCol")}</th>
              <th className="px-3 py-3 text-start font-medium">{t("adminTable.studentCol")}</th>
              <th className="px-3 py-3 text-start font-medium">{t("adminTable.productCol")}</th>
              <th className="px-3 py-3 text-start font-medium">{t("adminTable.paymentCol")}</th>
              <th className="px-3 py-3 text-start font-medium">{t("adminTable.amountCol")}</th>
              <th className="px-3 py-3 text-start font-medium">{t("adminTable.statusCol")}</th>
              <th className="px-5 py-3 text-end font-medium">{t("adminTable.actionCol")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((order) => (
              <tr className="hover:bg-surface-muted/30" key={order.id}>
                <td className="px-5 py-3.5 align-top">
                  <Link
                    className="font-mono text-xs font-semibold text-foreground no-underline hover:text-link"
                    to={getAdminOrderPath(order.id)}
                  >
                    {order.orderNumber}
                  </Link>
                  <div className="mt-1">
                    <OrderRemainingCountdown
                      order={order}
                      receivedAtMs={receivedAtMs}
                      remainingLabel={remainingLabel}
                    />
                  </div>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <div className="font-medium text-foreground">
                    {order.student?.name ?? t("notProvided")}
                  </div>
                  {order.student?.phone ? (
                    <div className="text-xs text-foreground-muted">{order.student.phone}</div>
                  ) : null}
                </td>
                <td className="max-w-56 px-3 py-3.5 align-top">
                  <div className="truncate font-medium text-foreground">{order.product.name}</div>
                  {order.teacher.name ? (
                    <div className="truncate text-xs text-foreground-muted">
                      {order.teacher.name}
                    </div>
                  ) : null}
                </td>
                <td className="px-3 py-3.5 align-top text-xs text-foreground-muted">
                  <div>
                    {order.paymentMethod ? t(`methods.${order.paymentMethod}`) : t("notProvided")}
                  </div>
                  {order.senderRef ? (
                    <div className="mt-0.5 font-mono text-foreground">{order.senderRef}</div>
                  ) : null}
                </td>
                <td className="px-3 py-3.5 align-top font-display font-bold tabular-nums text-foreground">
                  {formatMoney(order.priceSnapshot.amount)}
                </td>
                <td className="px-3 py-3.5 align-top">
                  <StatusBadge labels={labels} status={order.status} />
                </td>
                <td className="px-5 py-3.5 text-end align-top">
                  <Button size="sm" to={getAdminOrderPath(order.id)} variant="secondary">
                    {t("adminTable.review")}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SurfacePanel>
  );
}
