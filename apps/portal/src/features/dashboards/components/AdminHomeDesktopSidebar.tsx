import { useTranslation } from "react-i18next";
import { Icon, Link, SurfacePanel, type IconName } from "@noldg/ui";
import type { AdminDashboard } from "@noldg/api/contracts/dashboards";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatDurationFromSeconds } from "../../../shared/time/time";

interface ActivityRow {
  id: string;
  icon: IconName;
  label: string;
  value: string;
}

function TodayActivityPanel({ data, locale }: { data: AdminDashboard; locale: "ar-EG" | "en-EG" }) {
  const { t } = useTranslation("dashboards");
  const { today, averageReviewSeconds } = data;
  const rows: ActivityRow[] = [
    ...(today
      ? [
          {
            id: "reg",
            icon: "users" as const,
            label: t("admin.today.registrations"),
            value: formatNumber(today.registrations),
          },
          {
            id: "created",
            icon: "shoppingBag" as const,
            label: t("admin.today.ordersCreated"),
            value: formatNumber(today.ordersCreated),
          },
          {
            id: "approved",
            icon: "check" as const,
            label: t("admin.today.ordersApproved"),
            value: formatNumber(today.ordersApproved),
          },
          {
            id: "rejected",
            icon: "alert" as const,
            label: t("admin.today.ordersRejected"),
            value: formatNumber(today.ordersRejected),
          },
        ]
      : []),
    ...(averageReviewSeconds !== undefined
      ? [
          {
            id: "avgReview",
            icon: "clock" as const,
            label: t("admin.today.averageReview"),
            value:
              averageReviewSeconds !== null
                ? formatDurationFromSeconds(averageReviewSeconds, locale)
                : t("common.notAvailableShort"),
          },
        ]
      : []),
  ];

  if (rows.length === 0) return null;

  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="border-b border-border px-5 py-4">
        <h2 className="font-display text-lg font-bold text-foreground">{t("admin.today.title")}</h2>
      </div>
      <div className="divide-y divide-border">
        {rows.map((row) => (
          <div className="flex items-center justify-between gap-3 px-5 py-3" key={row.id}>
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-foreground">
                <Icon name={row.icon} size="sm" />
              </span>
              <span className="truncate text-sm text-foreground">{row.label}</span>
            </div>
            <span className="shrink-0 font-display text-base font-bold tabular-nums text-foreground">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </SurfacePanel>
  );
}

function QuickShortcutsPanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const { t } = useTranslation(["dashboards", "common"]);
  const shortcuts: Array<{ to: string; icon: IconName; label: string }> = [
    { to: ROUTE_PATHS.adminOrders, icon: "wallet", label: t("dashboards:admin.shortcuts.orders") },
    {
      to: ROUTE_PATHS.adminTeachers,
      icon: "users",
      label: t("dashboards:admin.shortcuts.teachers"),
    },
    {
      to: ROUTE_PATHS.adminStudents,
      icon: "graduationCap",
      label: t("dashboards:admin.shortcuts.students"),
    },
    {
      to: ROUTE_PATHS.adminDeviceRequests,
      icon: "lock",
      label: t("dashboards:admin.shortcuts.deviceRequests"),
    },
    {
      to: ROUTE_PATHS.adminAcademic,
      icon: "book",
      label: t("dashboards:admin.shortcuts.academic"),
    },
    ...(isSuperAdmin
      ? [
          {
            to: ROUTE_PATHS.adminFinance,
            icon: "wallet" as const,
            label: t("common:navigation.adminFinance"),
          },
          {
            to: ROUTE_PATHS.adminSettings,
            icon: "settings" as const,
            label: t("common:navigation.adminSettings"),
          },
          {
            to: ROUTE_PATHS.adminAdmins,
            icon: "users" as const,
            label: t("common:navigation.adminAdmins"),
          },
          {
            to: ROUTE_PATHS.adminAudit,
            icon: "fileText" as const,
            label: t("common:navigation.adminAudit"),
          },
        ]
      : []),
  ];

  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="border-b border-border px-5 py-4">
        <h2 className="font-display text-lg font-bold text-foreground">
          {t("dashboards:admin.shortcuts.title")}
        </h2>
      </div>
      <nav aria-label={t("dashboards:admin.shortcuts.title")} className="divide-y divide-border">
        {shortcuts.map((item) => (
          <Link
            className="flex items-center justify-between gap-3 px-5 py-3 text-sm font-medium text-foreground no-underline hover:bg-surface-muted/40"
            key={item.to}
            to={item.to}
            tone="inherit"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Icon color="muted" name={item.icon} size="sm" />
              <span className="truncate">{item.label}</span>
            </span>
            <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />
          </Link>
        ))}
      </nav>
    </SurfacePanel>
  );
}

/** Renders the desktop right/end column: today's activity metrics and operational queue shortcuts. */
export function AdminHomeDesktopSidebar({
  data,
  isSuperAdmin,
  locale,
}: {
  data: AdminDashboard;
  isSuperAdmin: boolean;
  locale: "ar-EG" | "en-EG";
}) {
  return (
    <div className="space-y-6">
      <TodayActivityPanel data={data} locale={locale} />
      <QuickShortcutsPanel isSuperAdmin={isSuperAdmin} />
    </div>
  );
}
