import { useTranslation } from "react-i18next";
import {
  Badge,
  EditorialHighlight,
  EditorialRow,
  Heading,
  Icon,
  Link,
  MetricStrip,
  SectionHeader,
  SegmentTabs,
  Text,
} from "@noldg/ui";
import type {
  TeacherDashboard,
  TeacherDashboardAlertItem,
  TeacherDashboardPeriod,
} from "@noldg/api/contracts/dashboards";
import { formatNumber } from "../../../shared/i18n/formatting";
import {
  getTeacherAssessmentResultsPath,
  getTeacherCoursePath,
  getTeacherLessonPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

const PERIOD_OPTIONS: readonly TeacherDashboardPeriod[] = ["today", "7d", "30d"];

function resolveAlertLink(alert: TeacherDashboardAlertItem): string {
  if (alert.type === "video_failed" || alert.type === "video_purge_soon") {
    return alert.courseId
      ? getTeacherLessonPath(alert.courseId, alert.entityId)
      : ROUTE_PATHS.teacherCourses;
  }
  if (alert.type === "assessment_closing_soon") {
    return alert.courseId
      ? getTeacherAssessmentResultsPath(alert.courseId, alert.entityId)
      : ROUTE_PATHS.teacherCourses;
  }
  return ROUTE_PATHS.teacherStudents;
}

function resolveAlertBadge(type: TeacherDashboardAlertItem["type"]): {
  tone: "danger" | "warning" | "info";
  key: "teacher.mobile.alertUrgent" | "teacher.mobile.alertSoon" | "teacher.mobile.alertReview";
} {
  if (type === "video_failed") return { tone: "danger", key: "teacher.mobile.alertUrgent" };
  if (type === "orders_pending") return { tone: "info", key: "teacher.mobile.alertReview" };
  return { tone: "warning", key: "teacher.mobile.alertSoon" };
}

function MobileAttentionSection({
  data,
  locale,
}: {
  data: TeacherDashboard;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const hasItems =
    data.alerts.length > 0 ||
    data.recentAssessmentResults.length > 0 ||
    data.currentLessons.length > 0;

  return (
    <section>
      <SectionHeader level={3} title={t("teacher.mobile.needsAttention")} />
      {!hasItems ? (
        <div className="py-4">
          <Text size="sm" tone="muted">
            {t("teacher.alerts.emptyTitle")}
          </Text>
        </div>
      ) : (
        <div>
          {data.alerts.slice(0, 2).map((alert) => {
            const badge = resolveAlertBadge(alert.type);
            return (
              <EditorialRow
                key={alert.id}
                leading={
                  <Icon
                    color={badge.tone === "danger" ? "danger" : "primary"}
                    name="alert"
                    size="sm"
                  />
                }
                title={t(`teacher.alerts.types.${alert.type}`, {
                  title: alert.title ?? alert.entityId,
                })}
                to={resolveAlertLink(alert)}
                trailing={
                  <Badge size="sm" tone={badge.tone}>
                    {t(badge.key)}
                  </Badge>
                }
              />
            );
          })}
          {data.recentAssessmentResults.slice(0, 2).map((item) => (
            <EditorialRow
              key={item.assessmentId}
              leading={<Icon color="primary" name="clipboardCheck" size="sm" />}
              subtitle={t("teacher.recentAssessments.submitted", { count: item.submittedCount })}
              title={item.title}
              to={getTeacherAssessmentResultsPath(item.courseId, item.assessmentId)}
              trailing={
                <Badge size="sm" tone="warning">
                  {item.averagePercent !== null
                    ? `${formatNumber(item.averagePercent)}%`
                    : t("teacher.mobile.assessmentNew")}
                </Badge>
              }
            />
          ))}
          {data.currentLessons.slice(0, 2).map((lesson) => (
            <EditorialRow
              key={lesson.lessonId}
              leading={<Icon color="muted" name="clock" size="sm" />}
              subtitle={t("teacher.currentLessons.windowEnds", {
                time: formatCairoDateTime(lesson.windowEnd, locale),
              })}
              title={lesson.title}
              to={getTeacherLessonPath(lesson.courseId, lesson.lessonId)}
              trailing={
                <Badge size="sm" tone="primary">
                  {t("teacher.mobile.lessonActive")}
                </Badge>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}

/** Mobile & APK teacher home view matching `teacher_1.html` (`لوحة المدرس`). */
export function TeacherHomeMobileView({
  data,
  headingText,
  dateLabel,
  period,
  locale,
  onPeriodChange,
}: {
  data: TeacherDashboard;
  headingText: string;
  dateLabel: string;
  period: TeacherDashboardPeriod;
  locale: "ar-EG" | "en-EG";
  onPeriodChange: (next: TeacherDashboardPeriod) => void;
}) {
  const { t } = useTranslation("dashboards");
  const periodTabs = PERIOD_OPTIONS.map((value) => ({
    value,
    label: t(`teacher.filters.periods.${value}`),
  }));

  return (
    <div className="space-y-5 pb-4">
      <header className="space-y-1">
        <p className="text-xs text-foreground-muted">{dateLabel}</p>
        <Heading className="text-3xl leading-snug" level={1} size="xl">
          {headingText}
        </Heading>
        <p className="font-display text-3xl font-bold leading-snug text-foreground">
          <EditorialHighlight>{t("teacher.heroHighlight")}</EditorialHighlight>
        </p>
      </header>

      <SegmentTabs
        items={periodTabs}
        label={t("teacher.filters.periodLabel")}
        onValueChange={(value) => onPeriodChange(value as TeacherDashboardPeriod)}
        value={period}
      />

      {data.stats ? (
        <MetricStrip
          items={[
            {
              id: "students",
              value: formatNumber(data.stats.studentsCount),
              label: t("teacher.mobile.studentsShort"),
            },
            {
              id: "newStudents",
              value: formatNumber(data.stats.newStudents),
              label: t("teacher.mobile.newStudentsShort"),
            },
            {
              id: "lessons",
              value: formatNumber(data.stats.publishedLessons),
              label: t("teacher.mobile.lessonsShort"),
            },
          ]}
        />
      ) : null}

      <MobileAttentionSection data={data} locale={locale} />

      <section>
        <SectionHeader
          action={
            <Link
              className="border-b border-border-strong pb-0.5 text-xs text-foreground no-underline"
              to={ROUTE_PATHS.teacherCourses}
            >
              {t("teacher.mobile.allCourses")}
            </Link>
          }
          level={3}
          title={t("teacher.mobile.yourCourses")}
        />
        {data.courses.length === 0 ? (
          <div className="py-4">
            <Text size="sm" tone="muted">
              {t("teacher.mobile.emptyCourses")}
            </Text>
          </div>
        ) : (
          data.courses.map((course) => (
            <EditorialRow
              key={course.id}
              title={course.title}
              to={getTeacherCoursePath(course.id)}
              trailing={<Icon color="muted" direction="auto" name="chevronEnd" size="sm" />}
            />
          ))
        )}
      </section>
    </div>
  );
}
