import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Container, Icon, Link, SectionHeader, Stack } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { listTeacherApplications } from "@noldg/api/endpoints/admin";
import { getAdminDashboard } from "@noldg/api/endpoints/dashboards";
import { getFinanceBreakdown, getFinanceSummary } from "@noldg/api/endpoints/finance";
import { getAdminOrders } from "@noldg/api/endpoints/orders";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDate } from "../../../shared/time/time";
import { AdminHomeDesktopView } from "../components/AdminHomeDesktopView";
import { AdminHomeMobileView } from "../components/AdminHomeMobileView";
import { DashboardStateGuard } from "../components/DashboardHeader";

const DASHBOARD_STALE_MS = 30_000;
const PREVIEW_PAGE_SIZE = 5;

function AdminFallbackShortcuts({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const { t } = useTranslation(["dashboards", "common"]);
  const links = [
    { to: ROUTE_PATHS.adminOrders, label: t("dashboards:admin.shortcuts.orders") },
    { to: ROUTE_PATHS.adminTeachers, label: t("dashboards:admin.shortcuts.teachers") },
    { to: ROUTE_PATHS.adminStudents, label: t("dashboards:admin.shortcuts.students") },
    { to: ROUTE_PATHS.adminDeviceRequests, label: t("dashboards:admin.shortcuts.deviceRequests") },
    { to: ROUTE_PATHS.adminAcademic, label: t("dashboards:admin.shortcuts.academic") },
    ...(isSuperAdmin
      ? [
          { to: ROUTE_PATHS.adminFinance, label: t("common:navigation.adminFinance") },
          { to: ROUTE_PATHS.adminSettings, label: t("common:navigation.adminSettings") },
          { to: ROUTE_PATHS.adminAdmins, label: t("common:navigation.adminAdmins") },
          { to: ROUTE_PATHS.adminAudit, label: t("common:navigation.adminAudit") },
        ]
      : []),
  ];

  return (
    <section className="space-y-1">
      <SectionHeader title={t("dashboards:admin.shortcuts.title")} />
      <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
        {links.map((item) => (
          <Link
            className="flex items-center justify-between gap-3 border-b border-border py-3.5 font-display text-base font-bold no-underline hover:text-link"
            key={item.to}
            to={item.to}
            tone="inherit"
          >
            <span>{item.label}</span>
            <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function useSuperAdminFinancePreviews(enabled: boolean) {
  const financeSummaryQuery = useQuery({
    queryKey: ["admin-dashboard-preview", "finance-summary"],
    queryFn: ({ signal }) => getFinanceSummary(undefined, signal),
    enabled: enabled && capabilities.financeSummary,
    staleTime: DASHBOARD_STALE_MS,
    retry: false,
  });

  const teacherSalesQuery = useQuery({
    queryKey: ["admin-dashboard-preview", "finance-breakdown-teacher"],
    queryFn: ({ signal }) => getFinanceBreakdown("teacher", undefined, signal),
    enabled: enabled && capabilities.financeBreakdown,
    staleTime: DASHBOARD_STALE_MS,
    retry: false,
  });

  return {
    financeSummary: financeSummaryQuery.data,
    salesByTeacher: teacherSalesQuery.data?.by === "teacher" ? teacherSalesQuery.data.rows : [],
    refetch: () => {
      void financeSummaryQuery.refetch();
      void teacherSalesQuery.refetch();
    },
  };
}

function useAdminDashboardPreviews(previewsEnabled: boolean, isSuperAdmin: boolean) {
  const pendingAppsQuery = useQuery({
    queryKey: ["admin-dashboard-preview", "teacher-applications"],
    queryFn: () =>
      listTeacherApplications(
        { page: 1, pageSize: PREVIEW_PAGE_SIZE, search: "", filters: {} },
        "pending",
      ),
    enabled: previewsEnabled,
    staleTime: DASHBOARD_STALE_MS,
    retry: false,
  });

  const awaitingOrdersQuery = useQuery({
    queryKey: ["admin-dashboard-preview", "awaiting-orders"],
    queryFn: ({ signal }) =>
      getAdminOrders({ page: 1, pageSize: PREVIEW_PAGE_SIZE, status: "awaiting_payment" }, signal),
    enabled: previewsEnabled,
    staleTime: DASHBOARD_STALE_MS,
    retry: false,
  });

  const finance = useSuperAdminFinancePreviews(previewsEnabled && isSuperAdmin);

  return {
    pendingApplications: pendingAppsQuery.data?.items ?? [],
    awaitingOrders: awaitingOrdersQuery.data?.items ?? [],
    financeSummary: finance.financeSummary,
    salesByTeacher: finance.salesByTeacher,
    refetchAll: () => {
      void pendingAppsQuery.refetch();
      void awaitingOrdersQuery.refetch();
      if (isSuperAdmin) finance.refetch();
    },
  };
}

/** Separated Desktop and Mobile Admin & Super Admin operational dashboard. */
export function AdminDashboardPage() {
  const { t, i18n } = useTranslation("dashboards");
  const { user } = useAuthSnapshot();
  const layoutMode = useLayoutMode();
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const isSuperAdmin = user?.role === "super_admin";
  const enabled = capabilities.dashboardAdmin;

  const query = useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.admin,
    queryFn: ({ signal }) => getAdminDashboard(signal),
    enabled,
    staleTime: DASHBOARD_STALE_MS,
    refetchOnWindowFocus: true,
  });

  const previews = useAdminDashboardPreviews(enabled && Boolean(query.data), isSuperAdmin);
  const dateLabel = formatCairoDate(query.data?.serverNow ?? new Date().toISOString(), locale);
  const handleRefresh = () => {
    void query.refetch();
    previews.refetchAll();
  };

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <DashboardStateGuard
          enabled={enabled}
          error={query.error}
          isError={query.isError}
          isLoading={query.isLoading}
          onRetry={handleRefresh}
          unavailableActions={<AdminFallbackShortcuts isSuperAdmin={isSuperAdmin} />}
          unavailableMessage={t("admin.unavailable")}
        >
          {query.data ? (
            layoutMode === "mobile" ? (
              <AdminHomeMobileView
                awaitingOrders={previews.awaitingOrders}
                data={query.data}
                dateLabel={dateLabel}
                financeSummary={previews.financeSummary}
                isSuperAdmin={isSuperAdmin}
                locale={locale}
                pendingApplications={previews.pendingApplications}
                salesByTeacher={previews.salesByTeacher}
              />
            ) : (
              <AdminHomeDesktopView
                awaitingOrders={previews.awaitingOrders}
                data={query.data}
                dateLabel={dateLabel}
                isSuperAdmin={isSuperAdmin}
                locale={locale}
                onRefresh={handleRefresh}
                pendingApplications={previews.pendingApplications}
                refreshing={query.isFetching && !query.isLoading}
                salesByTeacher={previews.salesByTeacher}
              />
            )
          ) : null}
        </DashboardStateGuard>
      </Stack>
    </Container>
  );
}
