import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Container, Link, Stack } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TeacherDashboardPeriod } from "@noldg/api/contracts/dashboards";
import { getTeacherDashboard } from "@noldg/api/endpoints/dashboards";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { DashboardHeader, DashboardStateGuard } from "../components/DashboardHeader";
import {
  TeacherDashboardFilters,
  TeacherStatsSection,
} from "../components/TeacherDashboardHeaderControls";
import { TeacherDashboardWidgets } from "../components/TeacherDashboardWidgets";

const DASHBOARD_STALE_MS = 30_000;

function readPeriod(raw: string | null): TeacherDashboardPeriod {
  if (raw === "today" || raw === "30d") return raw;
  return "7d";
}

/** Teacher landing dashboard with URL-synced course/period filters and server metrics only. */
export function TeacherDashboardPage() {
  const { t } = useTranslation("dashboards");
  const [searchParams, setSearchParams] = useSearchParams();
  const courseId = searchParams.get("courseId") ?? "";
  const period = readPeriod(searchParams.get("period"));
  const enabled = capabilities.dashboardTeacher;

  const query = useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.teacher(courseId || undefined, period),
    queryFn: ({ signal }) =>
      getTeacherDashboard({ period, ...(courseId ? { courseId } : {}) }, signal),
    enabled,
    staleTime: DASHBOARD_STALE_MS,
    refetchOnWindowFocus: true,
  });

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <DashboardHeader
          generatedAt={query.data?.generatedAt}
          highlight={t("teacher.heroHighlight")}
          onRefresh={() => void query.refetch()}
          refreshing={query.isFetching && !query.isLoading}
          showRefresh={enabled}
          subtitle={t("teacher.subtitle")}
          title={t("teacher.title")}
        />

        <DashboardStateGuard
          enabled={enabled}
          error={query.error}
          isError={query.isError}
          isLoading={query.isLoading}
          onRetry={() => void query.refetch()}
          unavailableActions={
            <div className="flex flex-wrap gap-4">
              <Link to={ROUTE_PATHS.teacherCourses}>{t("teacher.openCoursesAction")}</Link>
              <Link to={ROUTE_PATHS.teacherQuestions}>{t("common.viewAll")}</Link>
            </div>
          }
          unavailableMessage={t("teacher.unavailable")}
        >
          {query.data ? (
            <Stack spacing="lg">
              <TeacherDashboardFilters
                courseId={courseId}
                courses={query.data.courses}
                onCourseChange={(next) => updateParams({ courseId: next })}
                onPeriodChange={(next) => updateParams({ period: next === "7d" ? null : next })}
                period={period}
              />
              {query.data.stats ? <TeacherStatsSection stats={query.data.stats} /> : null}
              <TeacherDashboardWidgets data={query.data} />
            </Stack>
          ) : null}
        </DashboardStateGuard>
      </Stack>
    </Container>
  );
}
