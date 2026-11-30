import { useTranslation } from "react-i18next";
import { Card, CardBody, Select, StatCard, StatGrid } from "@noldg/ui";
import type { TeacherDashboard, TeacherDashboardPeriod } from "@noldg/api/contracts/dashboards";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";

const ALL_COURSES_VALUE = "__all__";
const PERIOD_OPTIONS: readonly TeacherDashboardPeriod[] = ["today", "7d", "30d"];

/** Course and period selectors synced with teacher dashboard URL search params. */
export function TeacherDashboardFilters({
  courses,
  courseId,
  period,
  onCourseChange,
  onPeriodChange,
}: {
  courses: TeacherDashboard["courses"];
  courseId: string;
  period: TeacherDashboardPeriod;
  onCourseChange: (next: string | null) => void;
  onPeriodChange: (next: TeacherDashboardPeriod) => void;
}) {
  const { t } = useTranslation("dashboards");
  const courseOptions = [
    { value: ALL_COURSES_VALUE, label: t("teacher.filters.allCourses") },
    ...courses.map((course) => ({ value: course.id, label: course.title })),
  ];
  const periodOptions = PERIOD_OPTIONS.map((value) => ({
    value,
    label: t(`teacher.filters.periods.${value}`),
  }));

  return (
    <Card>
      <CardBody>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            id="teacher-dashboard-course"
            label={t("teacher.filters.courseLabel")}
            onValueChange={(value) => onCourseChange(value === ALL_COURSES_VALUE ? null : value)}
            options={courseOptions}
            placeholder={t("teacher.filters.allCourses")}
            value={courseId || ALL_COURSES_VALUE}
          />
          <Select
            id="teacher-dashboard-period"
            label={t("teacher.filters.periodLabel")}
            onValueChange={(value) => onPeriodChange(value as TeacherDashboardPeriod)}
            options={periodOptions}
            placeholder={t("teacher.filters.periods.7d")}
            value={period}
          />
        </div>
      </CardBody>
    </Card>
  );
}

/** Server-computed teacher KPI stat cards (zero client money arithmetic). */
export function TeacherStatsSection({ stats }: { stats: NonNullable<TeacherDashboard["stats"]> }) {
  const { t } = useTranslation("dashboards");
  const ratingValue =
    stats.ratingAverage !== null
      ? `${formatNumber(stats.ratingAverage)} / 5`
      : t("teacher.stats.notEnoughRatings");
  const ratingTrend =
    stats.ratingAverage !== null
      ? t("teacher.stats.ratingCount", { count: stats.ratingCount })
      : undefined;

  return (
    <StatGrid columns={4}>
      <StatCard
        label={t("teacher.stats.students")}
        trend={t("teacher.stats.newStudents", { count: stats.newStudents })}
        value={formatNumber(stats.studentsCount)}
      />
      <StatCard
        label={t("teacher.stats.grossSales")}
        trend={t("teacher.stats.platformFee", { amount: formatMoney(stats.platformFee) })}
        value={formatMoney(stats.grossSales)}
      />
      <StatCard label={t("teacher.stats.netAmount")} value={formatMoney(stats.netAmount)} />
      <StatCard
        label={t("teacher.stats.publishedLessons")}
        trend={t("teacher.stats.assessmentsCounts", {
          exams: stats.examsCount,
          homework: stats.homeworkCount,
        })}
        value={formatNumber(stats.publishedLessons)}
      />
      <StatCard
        label={t("teacher.stats.rating")}
        {...(ratingTrend ? { trend: ratingTrend } : {})}
        value={ratingValue}
      />
    </StatGrid>
  );
}
