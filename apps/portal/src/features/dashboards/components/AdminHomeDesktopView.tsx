import { useTranslation } from "react-i18next";
import {
  Button,
  EditorialHighlight,
  Heading,
  Icon,
  Link,
  SurfacePanel,
  type IconName,
} from "@noldg/ui";
import type { TeacherApplication } from "@noldg/api/contracts/admin";
import type { AdminDashboard } from "@noldg/api/contracts/dashboards";
import type { FinanceTeacherBreakdown } from "@noldg/api/contracts/finance";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatDurationFromSeconds } from "../../../shared/time/time";
import {
  AdminAwaitingOrdersPanel,
  AdminPendingApplicationsPanel,
  SuperAdminSalesByTeacherPanel,
} from "./AdminHomeDesktopPanels";
import { AdminHomeDesktopSidebar } from "./AdminHomeDesktopSidebar";

function DesktopAdminCounterStrip({
  counters,
  locale,
}: {
  counters: NonNullable<AdminDashboard["counters"]>;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const oldestAge =
    counters.oldestAwaitingAgeSeconds !== null
      ? t("admin.counters.oldestAge", {
          duration: formatDurationFromSeconds(counters.oldestAwaitingAgeSeconds, locale),
        })
      : undefined;

  const cells: Array<{
    id: string;
    icon: IconName;
    value: string;
    label: string;
    caption?: string;
    to: string;
  }> = [
    {
      id: "ordersAwaiting",
      icon: "wallet",
      value: formatNumber(counters.ordersAwaiting),
      label: t("admin.counters.ordersAwaiting"),
      ...(oldestAge ? { caption: oldestAge } : {}),
      to: `${ROUTE_PATHS.adminOrders}?status=awaiting_payment`,
    },
    {
      id: "ordersExpiringSoon",
      icon: "clock",
      value: formatNumber(counters.ordersExpiringSoon),
      label: t("admin.counters.ordersExpiringSoon"),
      to: `${ROUTE_PATHS.adminOrders}?status=awaiting_payment&expiringSoon=true`,
    },
    {
      id: "teacherApps",
      icon: "users",
      value: formatNumber(counters.teacherApplicationsPending),
      label: t("admin.counters.teacherApplicationsPending"),
      to: `${ROUTE_PATHS.adminTeachers}?tab=applications`,
    },
    {
      id: "deviceRequests",
      icon: "lock",
      value: formatNumber(counters.deviceRequestsPending),
      label: t("admin.counters.deviceRequestsPending"),
      to: `${ROUTE_PATHS.adminDeviceRequests}?status=pending`,
    },
  ];

  return (
    <SurfacePanel className="grid grid-cols-2 divide-x divide-border lg:grid-cols-4" padded={false}>
      {cells.map((cell) => (
        <div className="flex flex-col justify-between gap-3 px-5 py-4" key={cell.id}>
          <div className="flex items-start gap-3">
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
          <div>
            <Link
              className="border-b border-link pb-0.5 text-xs font-semibold no-underline"
              to={cell.to}
            >
              {t("admin.counters.openQueue")}
            </Link>
          </div>
        </div>
      ))}
    </SurfacePanel>
  );
}

/** Desktop Admin & Super Admin dashboard matching the desktop reference screenshots. */
export function AdminHomeDesktopView({
  data,
  isSuperAdmin,
  dateLabel,
  locale,
  refreshing,
  pendingApplications,
  awaitingOrders,
  salesByTeacher,
  onRefresh,
}: {
  data: AdminDashboard;
  isSuperAdmin: boolean;
  dateLabel: string;
  locale: "ar-EG" | "en-EG";
  refreshing: boolean;
  pendingApplications: readonly TeacherApplication[];
  awaitingOrders: readonly OrderSummary[];
  salesByTeacher: readonly FinanceTeacherBreakdown["rows"][number][];
  onRefresh: () => void;
}) {
  const { t } = useTranslation("dashboards");

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{t("admin.title")}</EditorialHighlight>
          </Heading>
          <p className="mt-1 text-sm text-foreground-muted">
            {`${dateLabel} · ${t("admin.subtitle")}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            className="rounded-xl border border-border bg-surface shadow-none"
            loading={refreshing}
            onClick={onRefresh}
            size="sm"
            variant="secondary"
          >
            {t("common.refresh")}
          </Button>
          <Button size="sm" to={isSuperAdmin ? ROUTE_PATHS.adminFinance : ROUTE_PATHS.adminOrders}>
            {isSuperAdmin ? t("admin.desktop.financeAction") : t("admin.desktop.ordersAction")}
          </Button>
        </div>
      </header>

      {data.counters ? <DesktopAdminCounterStrip counters={data.counters} locale={locale} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <AdminPendingApplicationsPanel applications={pendingApplications} />
          <AdminAwaitingOrdersPanel orders={awaitingOrders} />
          {isSuperAdmin ? <SuperAdminSalesByTeacherPanel rows={salesByTeacher} /> : null}
        </div>
        <AdminHomeDesktopSidebar data={data} isSuperAdmin={isSuperAdmin} locale={locale} />
      </div>
    </div>
  );
}
