import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card, CardBody, Container, Heading, Link, Stack, StatCard, StatGrid } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminDashboard } from "@noldg/api/contracts/dashboards";
import { getAdminDashboard } from "@noldg/api/endpoints/dashboards";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatDurationFromSeconds } from "../../../shared/time/time";
import { DashboardHeader, DashboardStateGuard } from "../components/DashboardHeader";

const DASHBOARD_STALE_MS = 30_000;

function CounterCardLink({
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
    <Stack spacing="sm">
      <StatCard label={label} {...(trend ? { trend } : {})} value={value} />
      <Link className="text-sm font-medium" to={to}>
        {actionLabel}
      </Link>
    </Stack>
  );
}

function AdminShortcutsCard() {
  const { t } = useTranslation("dashboards");
  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("admin.shortcuts.title")}
          </Heading>
          <div className="flex flex-wrap gap-4">
            <Link to={ROUTE_PATHS.adminOrders}>{t("admin.shortcuts.orders")}</Link>
            <Link to={ROUTE_PATHS.adminTeachers}>{t("admin.shortcuts.teachers")}</Link>
            <Link to={ROUTE_PATHS.adminStudents}>{t("admin.shortcuts.students")}</Link>
            <Link to={ROUTE_PATHS.adminDeviceRequests}>{t("admin.shortcuts.deviceRequests")}</Link>
            <Link to={ROUTE_PATHS.adminAcademic}>{t("admin.shortcuts.academic")}</Link>
          </div>
        </Stack>
      </CardBody>
    </Card>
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
          <CounterCardLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.ordersAwaiting")}
            to={`${ROUTE_PATHS.adminOrders}?status=awaiting_payment`}
            {...(oldestAgeTrend ? { trend: oldestAgeTrend } : {})}
            value={formatNumber(counters.ordersAwaiting)}
          />
          <CounterCardLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.ordersExpiringSoon")}
            to={`${ROUTE_PATHS.adminOrders}?status=awaiting_payment&expiringSoon=true`}
            value={formatNumber(counters.ordersExpiringSoon)}
          />
          <CounterCardLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.teacherApplicationsPending")}
            to={`${ROUTE_PATHS.adminTeachers}?tab=applications`}
            value={formatNumber(counters.teacherApplicationsPending)}
          />
          <CounterCardLink
            actionLabel={t("admin.counters.openQueue")}
            label={t("admin.counters.deviceRequestsPending")}
            to={`${ROUTE_PATHS.adminDeviceRequests}?status=pending`}
            value={formatNumber(counters.deviceRequestsPending)}
          />
        </StatGrid>
      ) : null}

      {today ? (
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("admin.today.title")}
          </Heading>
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
        </Stack>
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

      <AdminShortcutsCard />
    </Stack>
  );
}

/** Admin operational dashboard: queue counters, today's activity, review time, and shortcuts only. */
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
          unavailableActions={<AdminShortcutsCard />}
          unavailableMessage={t("admin.unavailable")}
        >
          {query.data ? <AdminDashboardBody data={query.data} locale={locale} /> : null}
        </DashboardStateGuard>
      </Stack>
    </Container>
  );
}
