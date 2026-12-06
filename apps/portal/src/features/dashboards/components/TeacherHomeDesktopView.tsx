import { useTranslation } from "react-i18next";
import {
  Button,
  EditorialHighlight,
  Heading,
  Icon,
  SegmentTabs,
  Select,
  SurfacePanel,
  type IconName,
} from "@noldg/ui";
import type { TeacherDashboard, TeacherDashboardPeriod } from "@noldg/api/contracts/dashboards";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import {
  DesktopCurrentLessonsPanel,
  DesktopLatestSalesPanel,
  DesktopPerformanceAndResultsPanel,
} from "./TeacherHomeDesktopPanels";
import { TeacherHomeDesktopSidebar } from "./TeacherHomeDesktopSidebar";

const ALL_COURSES_VALUE = "__all__";
const PERIOD_OPTIONS: readonly TeacherDashboardPeriod[] = ["today", "7d", "30d"];

function DesktopTeacherMetricStrip({ stats }: { stats: NonNullable<TeacherDashboard["stats"]> }) {
  const { t } = useTranslation("dashboards");
  const ratingValue =
    stats.ratingAverage !== null
      ? `${formatNumber(stats.ratingAverage)} / 5`
      : t("teacher.stats.notEnoughRatings");
  const ratingSub =
    stats.ratingAverage !== null
      ? t("teacher.stats.ratingCount", { count: stats.ratingCount })
      : undefined;

  const cells: Array<{
    id: string;
    icon: IconName;
    value: string;
    label: string;
    caption?: string;
  }> = [
    {
      id: "students",
      icon: "users",
      value: formatNumber(stats.studentsCount),
      label: t("teacher.stats.students"),
      caption: t("teacher.stats.newStudents", { count: stats.newStudents }),
    },
    {
      id: "lessons",
      icon: "bookMarked",
      value: formatNumber(stats.publishedLessons),
      label: t("teacher.stats.publishedLessons"),
      caption: t("teacher.stats.assessmentsCounts", {
        exams: stats.examsCount,
        homework: stats.homeworkCount,
      }),
    },
    {
      id: "rating",
      icon: "award",
      value: ratingValue,
      label: t("teacher.stats.rating"),
      ...(ratingSub ? { caption: ratingSub } : {}),
    },
    {
      id: "net",
      icon: "wallet",
      value: formatMoney(stats.netAmount),
      label: t("teacher.stats.netAmount"),
      caption: t("teacher.stats.grossSales"),
    },
  ];

  return (
    <SurfacePanel className="grid grid-cols-2 divide-x divide-border lg:grid-cols-4" padded={false}>
      {cells.map((cell) => (
        <div className="flex items-start gap-3.5 px-5 py-4" key={cell.id}>
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-foreground">
            <Icon name={cell.icon} size="sm" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-xl font-bold leading-snug tabular-nums text-foreground">
              {cell.value}
            </div>
            <div className="mt-0.5 text-xs font-medium text-foreground-muted">{cell.label}</div>
            {cell.caption ? (
              <div className="mt-0.5 truncate text-xs text-foreground-muted">{cell.caption}</div>
            ) : null}
          </div>
        </div>
      ))}
    </SurfacePanel>
  );
}

/** Desktop teacher home view matching the desktop reference layout with real backend metrics only. */
export function TeacherHomeDesktopView({
  data,
  headingText,
  dateLabel,
  courseId,
  period,
  locale,
  refreshing,
  onCourseChange,
  onPeriodChange,
  onRefresh,
}: {
  data: TeacherDashboard;
  headingText: string;
  dateLabel: string;
  courseId: string;
  period: TeacherDashboardPeriod;
  locale: "ar-EG" | "en-EG";
  refreshing: boolean;
  onCourseChange: (next: string | null) => void;
  onPeriodChange: (next: TeacherDashboardPeriod) => void;
  onRefresh: () => void;
}) {
  const { t } = useTranslation("dashboards");
  const courseOptions = [
    { value: ALL_COURSES_VALUE, label: t("teacher.filters.allCourses") },
    ...data.courses.map((course) => ({ value: course.id, label: course.title })),
  ];
  const periodTabs = PERIOD_OPTIONS.map((value) => ({
    value,
    label: t(`teacher.filters.periods.${value}`),
  }));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{headingText}</EditorialHighlight>
          </Heading>
          <p className="mt-1 text-sm text-foreground-muted">
            {`${dateLabel} · ${t("teacher.subtitle")}`}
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
          <Button size="sm" to={ROUTE_PATHS.teacherCourses}>
            {t("teacher.openCoursesAction")}
          </Button>
        </div>
      </header>

      <SurfacePanel className="flex flex-wrap items-end justify-between gap-4 py-3.5">
        <div className="w-full sm:w-64">
          <Select
            id="teacher-dashboard-course"
            label={t("teacher.filters.courseLabel")}
            onValueChange={(value) => onCourseChange(value === ALL_COURSES_VALUE ? null : value)}
            options={courseOptions}
            placeholder={t("teacher.filters.allCourses")}
            value={courseId || ALL_COURSES_VALUE}
          />
        </div>
        <SegmentTabs
          items={periodTabs}
          label={t("teacher.filters.periodLabel")}
          onValueChange={(value) => onPeriodChange(value as TeacherDashboardPeriod)}
          value={period}
        />
      </SurfacePanel>

      {data.stats ? <DesktopTeacherMetricStrip stats={data.stats} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <DesktopCurrentLessonsPanel lessons={data.currentLessons} locale={locale} />
          <DesktopLatestSalesPanel locale={locale} sales={data.latestSales} />
          <DesktopPerformanceAndResultsPanel
            performance={data.lessonPerformance}
            results={data.recentAssessmentResults}
          />
        </div>
        <TeacherHomeDesktopSidebar data={data} />
      </div>
    </div>
  );
}
