import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Heading, Link } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TeacherDashboard, TeacherDashboardPeriod } from "@noldg/api/contracts/dashboards";
import { getTeacherDashboard } from "@noldg/api/endpoints/dashboards";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode, type LayoutMode } from "../../../shared/platform/useLayoutMode";
import { DashboardStateGuard } from "../components/DashboardHeader";
import { TeacherHomeDesktopView } from "../components/TeacherHomeDesktopView";
import { TeacherHomeMobileView } from "../components/TeacherHomeMobileView";

const DASHBOARD_STALE_MS = 30_000;

function readPeriod(raw: string | null): TeacherDashboardPeriod {
  if (raw === "today" || raw === "30d") return raw;
  return "7d";
}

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

function stripTeacherHonorific(name?: string): string {
  const trimmed = name?.trim() ?? "";
  return trimmed.replace(/^(?:أ|د|م)\.\s*/u, "").trim() || trimmed;
}

function TeacherHomeContent({
  data,
  layoutMode,
  headingText,
  courseId,
  period,
  locale,
  refreshing,
  onCourseChange,
  onPeriodChange,
  onRefresh,
}: {
  data: TeacherDashboard | undefined;
  layoutMode: LayoutMode;
  headingText: string;
  courseId: string;
  period: TeacherDashboardPeriod;
  locale: "ar-EG" | "en-EG";
  refreshing: boolean;
  onCourseChange: (next: string | null) => void;
  onPeriodChange: (next: TeacherDashboardPeriod) => void;
  onRefresh: () => void;
}) {
  if (!data) return <Heading level={1}>{headingText}</Heading>;
  const dateLabel = formatTodayCairo(data.serverNow, locale);
  if (layoutMode === "mobile") {
    return (
      <TeacherHomeMobileView
        data={data}
        dateLabel={dateLabel}
        headingText={headingText}
        locale={locale}
        onPeriodChange={onPeriodChange}
        period={period}
      />
    );
  }
  return (
    <TeacherHomeDesktopView
      courseId={courseId}
      data={data}
      dateLabel={dateLabel}
      headingText={headingText}
      locale={locale}
      onCourseChange={onCourseChange}
      onPeriodChange={onPeriodChange}
      onRefresh={onRefresh}
      period={period}
      refreshing={refreshing}
    />
  );
}

/** Dispatches cleanly between the separated Desktop and Mobile/APK teacher dashboards with URL-synced filters. */
export function TeacherDashboardPage() {
  const { t, i18n } = useTranslation("dashboards");
  const { user } = useAuthSnapshot();
  const layoutMode = useLayoutMode();
  const [searchParams, setSearchParams] = useSearchParams();
  const courseId = searchParams.get("courseId") ?? "";
  const period = readPeriod(searchParams.get("period"));
  const enabled = capabilities.dashboardTeacher;
  const locale: "ar-EG" | "en-EG" = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";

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

  const displayName = stripTeacherHonorific(user?.name);
  const headingText = displayName
    ? t("teacher.title", { name: displayName })
    : t("teacher.titleFallback");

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
            <Link to={ROUTE_PATHS.teacherCourses}>{t("teacher.openCoursesAction")}</Link>
            <Link to={ROUTE_PATHS.teacherQuestions}>{t("common.viewAll")}</Link>
          </div>
        }
        unavailableMessage={t("teacher.unavailable")}
      >
        <TeacherHomeContent
          courseId={courseId}
          data={query.data}
          headingText={headingText}
          layoutMode={layoutMode}
          locale={locale}
          onCourseChange={(next) => updateParams({ courseId: next })}
          onPeriodChange={(next) => updateParams({ period: next === "7d" ? null : next })}
          onRefresh={() => void query.refetch()}
          period={period}
          refreshing={query.isFetching && !query.isLoading}
        />
      </DashboardStateGuard>
    </div>
  );
}
