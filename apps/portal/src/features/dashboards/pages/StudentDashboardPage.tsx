import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Heading, Link } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { getStudentDashboard } from "@noldg/api/endpoints/dashboards";
import { getMyLessons } from "@noldg/api/endpoints/learning";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode, type LayoutMode } from "../../../shared/platform/useLayoutMode";
import { DashboardStateGuard } from "../components/DashboardHeader";
import { StudentHomeDesktopView } from "../components/StudentHomeDesktopView";
import { StudentHomeMobileView } from "../components/StudentHomeMobileView";

const DASHBOARD_STALE_MS = 30_000;

function formatTodayCairo(iso: string | undefined, locale: "ar-EG" | "en-EG"): string {
  const date = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Africa/Cairo",
  }).format(safe);
}

function buildHeroKicker(data: StudentDashboard | undefined, locale: "ar-EG" | "en-EG"): string {
  const dateLabel = formatTodayCairo(data?.serverNow, locale);
  const trackName = data?.profile.track?.name;
  return trackName ? `${dateLabel} · ${trackName}` : dateLabel;
}

function StudentHomeContent({
  data,
  layoutMode,
  displayName,
  locale,
  lessons,
  refreshing,
  onRefresh,
}: {
  data: StudentDashboard | undefined;
  layoutMode: LayoutMode;
  displayName: string;
  locale: "ar-EG" | "en-EG";
  lessons: readonly StudentLesson[];
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { t } = useTranslation("dashboards");
  if (!data) {
    return <Heading level={1}>{t("student.welcome", { name: displayName })}</Heading>;
  }
  if (layoutMode === "mobile") {
    return (
      <StudentHomeMobileView
        data={data}
        displayName={displayName}
        kicker={buildHeroKicker(data, locale)}
        locale={locale}
      />
    );
  }
  return (
    <StudentHomeDesktopView
      data={data}
      dateLabel={formatTodayCairo(data.serverNow, locale)}
      displayName={displayName}
      lessons={lessons}
      locale={locale}
      onRefresh={onRefresh}
      refreshing={refreshing}
    />
  );
}

function useStudentDashboardData(layoutMode: LayoutMode) {
  const enabled = capabilities.dashboardStudent;
  const query = useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.student,
    queryFn: ({ signal }) => getStudentDashboard(signal),
    enabled,
    staleTime: DASHBOARD_STALE_MS,
    refetchOnWindowFocus: true,
  });
  const lessonsQuery = useQuery({
    queryKey: ["student", "home-subject-progress"],
    queryFn: () => getMyLessons({ page: 1, pageSize: 50 }),
    enabled: enabled && layoutMode === "desktop" && capabilities.myLessonsList,
    staleTime: DASHBOARD_STALE_MS,
    retry: false,
  });
  return { enabled, query, lessons: lessonsQuery.data?.items ?? [] };
}

/** Dispatches cleanly between the separated Desktop and Mobile/APK student home views. */
export function StudentDashboardPage() {
  const { t, i18n } = useTranslation("dashboards");
  const { user } = useAuthSnapshot();
  const layoutMode = useLayoutMode();
  const locale: "ar-EG" | "en-EG" = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const { enabled, query, lessons } = useStudentDashboardData(layoutMode);

  const displayName = user?.name ?? query.data?.profile.name ?? "";
  const refreshing = query.isFetching && !query.isLoading;

  return (
    <div className="mx-auto w-full max-w-6xl">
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
        <StudentHomeContent
          data={query.data}
          displayName={displayName}
          layoutMode={layoutMode}
          lessons={lessons}
          locale={locale}
          onRefresh={() => void query.refetch()}
          refreshing={refreshing}
        />
      </DashboardStateGuard>
    </div>
  );
}
