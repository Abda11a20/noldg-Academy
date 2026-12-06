import { useTranslation } from "react-i18next";
import { Badge, Button, Link, SurfacePanel, Text } from "@noldg/ui";
import type { TeacherApplication } from "@noldg/api/contracts/admin";
import type { FinanceTeacherBreakdown } from "@noldg/api/contracts/finance";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney } from "../../../shared/i18n/formatting";
import {
  getAdminFinanceTeacherPath,
  getAdminOrderPath,
  getAdminTeacherApplicationPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";

type TeacherSalesRow = FinanceTeacherBreakdown["rows"][number];

function MonogramCircle({ name }: { name: string }) {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim() || name;
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
    >
      {cleaned.slice(0, 1)}
    </span>
  );
}

function summarizeOfferings(app: TeacherApplication, fallback: string): string {
  const names = app.offerings
    .map((item) => item.subject?.name)
    .filter((name): name is string => Boolean(name));
  const unique = [...new Set(names)];
  return unique.length > 0 ? unique.slice(0, 2).join(" · ") : fallback;
}

/** Renders the desktop pending teacher applications panel matching the admin dashboard screenshot. */
export function AdminPendingApplicationsPanel({
  applications,
}: {
  applications: readonly TeacherApplication[];
}) {
  const { t } = useTranslation("dashboards");
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="font-display text-lg font-bold text-foreground">
          {t("admin.desktop.applicationsTitle")}
        </h2>
        <Link
          className="text-xs font-medium text-foreground-muted no-underline hover:text-link"
          to={`${ROUTE_PATHS.adminTeachers}?tab=applications`}
        >
          {t("common.viewAll")}
        </Link>
      </div>
      {applications.length === 0 ? (
        <div className="px-5 py-6">
          <Text size="sm" tone="muted">
            {t("admin.desktop.applicationsEmpty")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {applications.map((app) => (
            <div className="flex items-center justify-between gap-3 px-5 py-3.5" key={app.id}>
              <div className="flex min-w-0 items-center gap-3">
                <MonogramCircle name={app.name} />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-foreground">{app.name}</div>
                  <div className="truncate text-xs text-foreground-muted">
                    {`${summarizeOfferings(app, t("admin.desktop.offeringsFallback"))} · ${app.phone}`}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <Badge size="sm" tone="warning">
                  {t("admin.desktop.statusPending")}
                </Badge>
                <Button size="sm" to={getAdminTeacherApplicationPath(app.id)} variant="secondary">
                  {t("admin.desktop.reviewAction")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SurfacePanel>
  );
}

/** Renders the desktop latest awaiting-payment orders table panel. */
export function AdminAwaitingOrdersPanel({ orders }: { orders: readonly OrderSummary[] }) {
  const { t } = useTranslation("dashboards");
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="font-display text-lg font-bold text-foreground">
          {t("admin.desktop.ordersTitle")}
        </h2>
        <Link
          className="text-xs font-medium text-foreground-muted no-underline hover:text-link"
          to={`${ROUTE_PATHS.adminOrders}?status=awaiting_payment`}
        >
          {t("common.viewAll")}
        </Link>
      </div>
      {orders.length === 0 ? (
        <div className="px-5 py-6">
          <Text size="sm" tone="muted">
            {t("admin.desktop.ordersEmpty")}
          </Text>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted/40 text-xs text-foreground-muted">
                <th className="px-5 py-2.5 text-start font-medium">
                  {t("admin.desktop.orderCol")}
                </th>
                <th className="px-3 py-2.5 text-start font-medium">
                  {t("admin.desktop.studentCol")}
                </th>
                <th className="px-3 py-2.5 text-start font-medium">
                  {t("admin.desktop.productCol")}
                </th>
                <th className="px-3 py-2.5 text-start font-medium">
                  {t("admin.desktop.amountCol")}
                </th>
                <th className="px-5 py-2.5 text-end font-medium">{t("admin.desktop.statusCol")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((order) => (
                <tr className="hover:bg-surface-muted/30" key={order.id}>
                  <td className="px-5 py-3 font-mono text-xs font-semibold">
                    <Link
                      className="text-foreground no-underline hover:text-link"
                      to={getAdminOrderPath(order.id)}
                    >
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-foreground">
                    {order.student?.name ?? t("common.notAvailableShort")}
                  </td>
                  <td className="max-w-48 truncate px-3 py-3 text-foreground-muted">
                    {order.product.name}
                  </td>
                  <td className="px-3 py-3 font-medium tabular-nums text-foreground">
                    {formatMoney(order.priceSnapshot.amount)}
                  </td>
                  <td className="px-5 py-3 text-end">
                    <Link className="no-underline" to={getAdminOrderPath(order.id)}>
                      <Badge size="sm" tone="warning">
                        {t("admin.desktop.statusAwaiting")}
                      </Badge>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SurfacePanel>
  );
}

/** Renders the super-admin server-computed sales-by-teacher leaderboard panel. */
export function SuperAdminSalesByTeacherPanel({ rows }: { rows: readonly TeacherSalesRow[] }) {
  const { t } = useTranslation("dashboards");
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="font-display text-lg font-bold text-foreground">
          {t("admin.desktop.salesByTeacherTitle")}
        </h2>
        <Link
          className="text-xs font-medium text-foreground-muted no-underline hover:text-link"
          to={ROUTE_PATHS.adminFinance}
        >
          {t("admin.desktop.financeAction")}
        </Link>
      </div>
      {rows.length === 0 ? (
        <div className="px-5 py-6">
          <Text size="sm" tone="muted">
            {t("admin.desktop.salesByTeacherEmpty")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {rows.slice(0, 5).map((row) => (
            <Link
              className="flex items-center justify-between gap-3 px-5 py-3.5 no-underline hover:bg-surface-muted/40"
              key={row.id}
              to={getAdminFinanceTeacherPath(row.id)}
              tone="inherit"
            >
              <div className="flex min-w-0 items-center gap-3">
                <MonogramCircle name={row.name} />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-foreground">{row.name}</div>
                  <div className="text-xs text-foreground-muted">
                    {t("admin.desktop.studentsCount", { count: row.studentsCount })}
                  </div>
                </div>
              </div>
              <span className="shrink-0 font-display text-sm font-bold tabular-nums text-foreground">
                {formatMoney(row.amount)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </SurfacePanel>
  );
}
