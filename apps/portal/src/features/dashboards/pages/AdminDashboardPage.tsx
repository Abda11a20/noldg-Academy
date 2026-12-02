import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Container, Icon, Link, SectionHeader, Stack, StatCard, StatGrid } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminDashboard } from "@noldg/api/contracts/dashboards";
import { getAdminDashboard } from "@noldg/api/endpoints/dashboards";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatDurationFromSeconds } from "../../../shared/time/time";
import { DashboardHeader, DashboardStateGuard } from "../components/DashboardHeader";

const DASHBOARD_STALE_MS = 30_000;

function CounterCellLink({
  label,
  value,
  trend,
  to,
  actionLabel,
}: {
  label: string;
  value: string;
  trend?: string;
  to: string;
  actionLabel: string;
}) {
  return (
    <div className="flex flex-col justify-between bg-background">
      <StatCard label={label} {...(trend ? { trend } : {})} value={value} />
      <div className="px-4 pb-4 sm:px-5">
        <Link className="border-b border-link pb-0.5 text-sm font-medium no-underline" to={to}>
          {actionLabel}
        </Link>
      </div>
    </div>
  );
}

function AdminShortcutsSection() {
  const { t } = useTranslation(["dashboards", "common"]);
  const { user } = useAuthSnapshot();
  const isSuperAdmin = user?.role === "super_admin";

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
            <Icon color="muted" name="chevronEnd" size="sm" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function AdminDashboardBody({ data, locale }: { data: AdminDashboard; locale: "ar-EG" | "en-EG" }) {
  const { t } = useTranslation("dashboards");
  const { counters, today, averageReviewSeconds } = data;
  const oldestAgeTrend =
    counters && counters.oldestAwaitingAgeSeconds !== null
      ? t("admin.counters.oldestAge", {
          duration: formatDurationFromSeconds(counters.oldestAwaitingAgeSeconds, locale),
        })
      : undefined;

  return (
    <Stack spacing="lg">
      {counters ? (
        <StatGrid columns={4}>
          <CounterCellLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.ordersAwaiting")}
            to={`${ROUTE_PATHS.adminOrders}?status=awaiting_payment`}
            {...(oldestAgeTrend ? { trend: oldestAgeTrend } : {})}
            value={formatNumber(counters.ordersAwaiting)}
          />
          <CounterCellLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.ordersExpiringSoon")}
            to={`${ROUTE_PATHS.adminOrders}?status=awaiting_payment&expiringSoon=true`}
            value={formatNumber(counters.ordersExpiringSoon)}
          />
          <CounterCellLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.teacherApplicationsPending")}
            to={`${ROUTE_PATHS.adminTeachers}?tab=applications`}
            value={formatNumber(counters.teacherApplicationsPending)}
          />
          <CounterCellLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.deviceRequestsPending")}
            to={`${ROUTE_PATHS.adminDeviceRequests}?status=pending`}
            value={formatNumber(counters.deviceRequestsPending)}
          />
        </StatGrid>
      ) : null}

      {today ? (
        <section className="space-y-4">
          <SectionHeader title={t("admin.today.title")} />
          <StatGrid columns={4}>
            <StatCard
              label={t("admin.today.registrations")}
              value={formatNumber(today.registrations)}
            />
            <StatCard
              label={t("admin.today.ordersCreated")}
              value={formatNumber(today.ordersCreated)}
            />
            <StatCard
              label={t("admin.today.ordersApproved")}
              value={formatNumber(today.ordersApproved)}
            />
            <StatCard
              label={t("admin.today.ordersRejected")}
              value={formatNumber(today.ordersRejected)}
            />
          </StatGrid>
        </section>
      ) : null}

      {averageReviewSeconds !== undefined ? (
        <StatGrid columns={3}>
          <StatCard
            label={t("admin.today.averageReview")}
            value={
              averageReviewSeconds !== null
                ? formatDurationFromSeconds(averageReviewSeconds, locale)
                : t("common.notAvailableShort")
            }
          />
        </StatGrid>
      ) : null}

      <AdminShortcutsSection />
    </Stack>
  );
}

/** Editorial admin & super-admin operational dashboard with hairline counters, today strip, and quick ledger. */
export function AdminDashboardPage() {
  const { t, i18n } = useTranslation("dashboards");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const enabled = capabilities.dashboardAdmin;

  const query = useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.admin,
    queryFn: ({ signal }) => getAdminDashboard(signal),
    enabled,
    staleTime: DASHBOARD_STALE_MS,
    refetchOnWindowFocus: true,
  });

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <DashboardHeader
          generatedAt={query.data?.generatedAt}
          highlight={t("admin.heroHighlight")}
          onRefresh={() => void query.refetch()}
          refreshing={query.isFetching && !query.isLoading}
          showRefresh={enabled}
          subtitle={t("admin.subtitle")}
          title={t("admin.title")}
        />

        <DashboardStateGuard
          enabled={enabled}
          error={query.error}
          isError={query.isError}
          isLoading={query.isLoading}
          onRetry={() => void query.refetch()}
          unavailableActions={<AdminShortcutsSection />}
          unavailableMessage={t("admin.unavailable")}
        >
          {query.data ? <AdminDashboardBody data={query.data} locale={locale} /> : null}
        </DashboardStateGuard>
      </Stack>
    </Container>
  );
}
