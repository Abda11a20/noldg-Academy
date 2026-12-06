import { useTranslation } from "react-i18next";
import {
  Avatar,
  Badge,
  Button,
  Heading,
  Icon,
  Link,
  ProgressBar,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type { TeacherDashboard } from "@noldg/api/contracts/dashboards";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import {
  getTeacherAssessmentResultsPath,
  getTeacherLessonPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

type LessonAvailability = TeacherDashboard["currentLessons"][number]["availability"];

function availabilityBadgeProps(availability: LessonAvailability): {
  tone: "primary" | "warning" | "info" | "neutral";
  key:
    | "teacher.desktop.statusAvailable"
    | "teacher.desktop.statusEnding"
    | "teacher.desktop.statusUpcoming"
    | "teacher.desktop.statusEnded";
} {
  if (availability === "ending_soon") {
    return { tone: "warning", key: "teacher.desktop.statusEnding" };
  }
  if (availability === "available") {
    return { tone: "primary", key: "teacher.desktop.statusAvailable" };
  }
  if (availability === "upcoming") {
    return { tone: "info", key: "teacher.desktop.statusUpcoming" };
  }
  return { tone: "neutral", key: "teacher.desktop.statusEnded" };
}

/** Active lessons table panel in the primary column of the desktop teacher dashboard. */
export function DesktopCurrentLessonsPanel({
  lessons,
  locale,
}: {
  lessons: TeacherDashboard["currentLessons"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");

  return (
    <SurfacePanel className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("teacher.currentLessons.title")}
        </Heading>
        <Link className="text-xs font-medium" to={ROUTE_PATHS.teacherCourses}>
          {t("teacher.openCoursesAction")}
        </Link>
      </div>
      {lessons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-5 text-center">
          <p className="font-display text-sm font-bold text-foreground">
            {t("teacher.currentLessons.emptyTitle")}
          </p>
          <Text className="mt-1" size="sm" tone="muted">
            {t("teacher.currentLessons.emptyBody")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {lessons.map((lesson) => {
            const status = availabilityBadgeProps(lesson.availability);
            return (
              <div
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                key={lesson.lessonId}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-foreground">
                    <Icon name="video" size="sm" />
                  </span>
                  <div className="min-w-0">
                    <Link
                      className="block truncate font-display text-sm font-bold text-foreground no-underline hover:text-link"
                      to={getTeacherLessonPath(lesson.courseId, lesson.lessonId)}
                      tone="inherit"
                    >
                      {lesson.title}
                    </Link>
                    <p className="truncate text-xs text-foreground-muted">
                      {t("teacher.currentLessons.windowEnds", {
                        time: formatCairoDateTime(lesson.windowEnd, locale),
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge size="sm" tone={status.tone}>
                    {t(status.key)}
                  </Badge>
                  <Badge size="sm" tone="neutral">
                    {t("teacher.currentLessons.viewers", {
                      count: lesson.viewersCount,
                    })}
                  </Badge>
                  <Button
                    className="shadow-none"
                    size="sm"
                    to={getTeacherLessonPath(lesson.courseId, lesson.lessonId)}
                    variant="secondary"
                  >
                    {t("common.open")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SurfacePanel>
  );
}

/** Latest completed sales table panel in the primary column of the desktop teacher dashboard. */
export function DesktopLatestSalesPanel({
  sales,
  locale,
}: {
  sales: TeacherDashboard["latestSales"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");

  return (
    <SurfacePanel className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("teacher.latestSales.title")}
        </Heading>
        <Link className="text-xs font-medium" to={ROUTE_PATHS.teacherEarnings}>
          {t("teacher.openEarningsAction")}
        </Link>
      </div>
      {sales.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-5 text-center">
          <p className="font-display text-sm font-bold text-foreground">
            {t("teacher.latestSales.emptyTitle")}
          </p>
          <Text className="mt-1" size="sm" tone="muted">
            {t("teacher.latestSales.emptyBody")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {sales.map((sale) => (
            <div
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              key={sale.orderId}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar
                  initials={sale.studentDisplayName.slice(0, 1)}
                  label={sale.studentDisplayName}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {sale.studentDisplayName}
                  </p>
                  <p className="truncate text-xs text-foreground-muted">
                    {`${sale.productName} · ${formatCairoDateTime(sale.createdAt, locale)}`}
                  </p>
                </div>
              </div>
              <div className="text-end">
                <p className="font-display text-sm font-bold tabular-nums text-foreground">
                  {formatMoney(sale.net)}
                </p>
                <p className="text-xs tabular-nums text-foreground-muted">
                  {`${t("teacher.latestSales.columns.amount")}: ${formatMoney(sale.amount)}`}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </SurfacePanel>
  );
}

/** Lesson watch completion and recent assessment results panels for desktop teacher dashboard. */
export function DesktopPerformanceAndResultsPanel({
  performance,
  results,
}: {
  performance: TeacherDashboard["lessonPerformance"];
  results: TeacherDashboard["recentAssessmentResults"];
}) {
  const { t } = useTranslation("dashboards");

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <SurfacePanel className="space-y-4">
        <Heading level={2} size="md">
          {t("teacher.lessonPerformance.title")}
        </Heading>
        {performance.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-4 text-center">
            <Text size="sm" tone="muted">
              {t("teacher.lessonPerformance.emptyTitle")}
            </Text>
          </div>
        ) : (
          <div className="space-y-4">
            {performance.map((item) => (
              <div className="space-y-1.5" key={item.lessonId}>
                <div className="flex items-center justify-between gap-2">
                  <Link
                    className="truncate text-sm font-semibold text-foreground no-underline hover:text-link"
                    to={getTeacherLessonPath(item.courseId, item.lessonId)}
                    tone="inherit"
                  >
                    {item.title}
                  </Link>
                  <span className="font-display text-sm font-bold tabular-nums text-foreground">
                    {`${formatNumber(item.reachedThresholdPercent)}%`}
                  </span>
                </div>
                <ProgressBar label={item.title} value={item.reachedThresholdPercent} />
                <p className="text-xs text-foreground-muted">
                  {item.quizAverage !== null
                    ? t("teacher.lessonPerformance.quizAvg", {
                        percent: formatNumber(item.quizAverage),
                      })
                    : t("teacher.lessonPerformance.noQuiz")}
                </p>
              </div>
            ))}
          </div>
        )}
      </SurfacePanel>

      <SurfacePanel className="space-y-4">
        <Heading level={2} size="md">
          {t("teacher.recentAssessments.title")}
        </Heading>
        {results.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-4 text-center">
            <Text size="sm" tone="muted">
              {t("teacher.recentAssessments.emptyTitle")}
            </Text>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {results.map((item) => (
              <div
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                key={item.assessmentId}
              >
                <Link
                  className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground no-underline hover:text-link"
                  to={getTeacherAssessmentResultsPath(item.courseId, item.assessmentId)}
                  tone="inherit"
                >
                  {item.title}
                </Link>
                <div className="flex items-center gap-1.5">
                  <Badge size="sm" tone="neutral">
                    {t("teacher.recentAssessments.submitted", { count: item.submittedCount })}
                  </Badge>
                  {item.averagePercent !== null ? (
                    <Badge size="sm" tone="primary">
                      {t("teacher.recentAssessments.average", {
                        percent: formatNumber(item.averagePercent),
                      })}
                    </Badge>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfacePanel>
    </div>
  );
}
