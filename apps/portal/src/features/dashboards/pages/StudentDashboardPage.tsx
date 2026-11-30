import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Badge, Container, Link, Stack, StatCard, StatGrid } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import { getStudentDashboard } from "@noldg/api/endpoints/dashboards";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { DashboardHeader, DashboardStateGuard } from "../components/DashboardHeader";
import { StudentDashboardWidgets } from "../components/StudentDashboardWidgets";

const DASHBOARD_STALE_MS = 30_000;

function StudentStatsGrid({ stats }: { stats: NonNullable<StudentDashboard["stats"]> }) {
  const { t } = useTranslation("dashboards");
  const quizValue =
    stats.avgQuizPercent !== null
      ? `${formatNumber(stats.avgQuizPercent)}%`
      : t("common.notAvailableShort");
  const examValue =
    stats.avgExamPercent !== null
      ? `${formatNumber(stats.avgExamPercent)}%`
      : t("common.notAvailableShort");

  return (
    <StatGrid columns={4}>
      <StatCard
        label={t("student.stats.lessonsWatched")}
        value={formatNumber(stats.lessonsWatched)}
      />
      <StatCard
        label={t("student.stats.lessonsAvailableNow")}
        value={formatNumber(stats.lessonsAvailableNow)}
      />
      <StatCard label={t("student.stats.avgQuizPercent")} value={quizValue} />
      <StatCard
        label={t("student.stats.avgExamPercent")}
        trend={t("student.stats.examsSummary", {
          taken: stats.examsTaken,
          notTaken: stats.examsNotTaken,
        })}
        value={examValue}
      />
    </StatGrid>
  );
}

function StudentDashboardBody({ data }: { data: StudentDashboard }) {
  return (
    <Stack spacing="lg">
      {data.profile.track ? (
        <div>
          <Badge tone="neutral">{data.profile.track.name}</Badge>
        </div>
      ) : null}
      {data.stats ? <StudentStatsGrid stats={data.stats} /> : null}
      <StudentDashboardWidgets data={data} />
    </Stack>
  );
}

/** Student landing dashboard assembled by the server (no missed-lessons metric or client math). */
export function StudentDashboardPage() {
  const { t } = useTranslation("dashboards");
  const { user } = useAuthSnapshot();
  const enabled = capabilities.dashboardStudent;

  const query = useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.student,
    queryFn: ({ signal }) => getStudentDashboard(signal),
    enabled,
    staleTime: DASHBOARD_STALE_MS,
    refetchOnWindowFocus: true,
  });

  const displayName = user?.name ?? query.data?.profile.name ?? "";

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <DashboardHeader
          generatedAt={query.data?.generatedAt}
          onRefresh={() => void query.refetch()}
          refreshing={query.isFetching && !query.isLoading}
          showRefresh={enabled}
          subtitle={t("student.subtitle")}
          title={t("student.welcome", { name: displayName })}
        />

        <DashboardStateGuard
          enabled={enabled}
          error={query.error}
          isError={query.isError}
          isLoading={query.isLoading}
          onRetry={() => void query.refetch()}
          unavailableActions={
            <div className="flex flex-wrap gap-4">
              <Link to={ROUTE_PATHS.studentTeachers}>{t("student.findTeachersAction")}</Link>
              <Link to={ROUTE_PATHS.studentLessons}>{t("student.viewLessonsAction")}</Link>
            </div>
          }
          unavailableMessage={t("student.unavailable")}
        >
          {query.data ? <StudentDashboardBody data={query.data} /> : null}
        </DashboardStateGuard>
      </Stack>
    </Container>
  );
}
