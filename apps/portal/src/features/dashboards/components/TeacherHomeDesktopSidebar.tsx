import { useTranslation } from "react-i18next";
import { Badge, Button, Heading, Icon, Link, SurfacePanel, Text } from "@noldg/ui";
import type { TeacherDashboard, TeacherDashboardAlertItem } from "@noldg/api/contracts/dashboards";
import { formatMoney } from "../../../shared/i18n/formatting";
import {
  getTeacherAssessmentResultsPath,
  getTeacherCoursePath,
  getTeacherLessonPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";

function resolveTeacherAlertRoute(alert: TeacherDashboardAlertItem): string | null {
  if (alert.type === "video_failed" || alert.type === "video_purge_soon") {
    return alert.courseId ? getTeacherLessonPath(alert.courseId, alert.entityId) : null;
  }
  if (alert.type === "assessment_closing_soon") {
    return alert.courseId ? getTeacherAssessmentResultsPath(alert.courseId, alert.entityId) : null;
  }
  return ROUTE_PATHS.teacherStudents;
}

function alertToneForType(type: TeacherDashboardAlertItem["type"]): "danger" | "warning" | "info" {
  if (type === "video_failed") return "danger";
  if (type === "orders_pending") return "info";
  return "warning";
}

function DesktopEarningsSummaryCard({ stats }: { stats: NonNullable<TeacherDashboard["stats"]> }) {
  const { t } = useTranslation("dashboards");
  return (
    <SurfacePanel className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("teacher.desktop.earningsTitle")}
        </Heading>
        <Link className="text-xs font-medium" to={ROUTE_PATHS.teacherEarnings}>
          {t("teacher.openEarningsAction")}
        </Link>
      </div>
      <div>
        <div className="font-display text-3xl font-bold leading-none tabular-nums text-foreground">
          {formatMoney(stats.netAmount)}
        </div>
        <p className="mt-1.5 text-xs text-foreground-muted">{t("teacher.stats.netAmount")}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
        <div>
          <p className="text-foreground-muted">{t("teacher.desktop.grossLabel")}</p>
          <p className="mt-0.5 font-semibold tabular-nums text-foreground">
            {formatMoney(stats.grossSales)}
          </p>
        </div>
        <div>
          <p className="text-foreground-muted">
            {t("teacher.stats.platformFee", { amount: formatMoney(stats.platformFee) })}
          </p>
        </div>
      </div>
    </SurfacePanel>
  );
}

function DesktopAlertsPanel({ alerts }: { alerts: TeacherDashboard["alerts"] }) {
  const { t } = useTranslation("dashboards");

  return (
    <SurfacePanel className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("teacher.alerts.title")}
        </Heading>
        {alerts.length > 0 ? (
          <Badge size="sm" tone="warning">
            {alerts.length}
          </Badge>
        ) : null}
      </div>
      {alerts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-4 text-center">
          <p className="text-sm font-semibold text-foreground">{t("teacher.alerts.emptyTitle")}</p>
          <Text className="mt-1" size="sm" tone="muted">
            {t("teacher.alerts.emptyBody")}
          </Text>
        </div>
      ) : (
        <ul aria-label={t("teacher.alerts.listLabel")} className="divide-y divide-border">
          {alerts.map((alert) => {
            const route = resolveTeacherAlertRoute(alert);
            const tone = alertToneForType(alert.type);
            return (
              <li
                className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                key={alert.id}
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <Icon
                    className="mt-0.5 shrink-0"
                    color={tone === "danger" ? "danger" : "primary"}
                    name="alert"
                    size="sm"
                  />
                  <p className="text-sm text-foreground">
                    {t(`teacher.alerts.types.${alert.type}`, {
                      title: alert.title ?? alert.entityId,
                    })}
                  </p>
                </div>
                {route ? (
                  <Link className="shrink-0 text-xs font-semibold" to={route}>
                    {t("common.open")}
                  </Link>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </SurfacePanel>
  );
}

function DesktopCoursesQuickPanel({ courses }: { courses: TeacherDashboard["courses"] }) {
  const { t } = useTranslation("dashboards");

  return (
    <SurfacePanel className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("teacher.desktop.coursesTitle")}
        </Heading>
        <Link className="text-xs font-medium" to={ROUTE_PATHS.teacherCourses}>
          {t("common.viewAll")}
        </Link>
      </div>
      {courses.length === 0 ? (
        <Text size="sm" tone="muted">
          {t("teacher.mobile.emptyCourses")}
        </Text>
      ) : (
        <div className="divide-y divide-border">
          {courses.slice(0, 5).map((course) => (
            <Link
              className="flex items-center justify-between gap-2 py-2.5 text-sm font-medium text-foreground no-underline first:pt-0 last:pb-0 hover:text-link"
              key={course.id}
              to={getTeacherCoursePath(course.id)}
              tone="inherit"
            >
              <span className="truncate">{course.title}</span>
              <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />
            </Link>
          ))}
        </div>
      )}
      <div className="border-t border-border pt-3">
        <Button
          className="w-full shadow-none"
          size="sm"
          to={ROUTE_PATHS.teacherQuestions}
          variant="secondary"
        >
          {t("teacher.openQuestionsAction")}
        </Button>
      </div>
    </SurfacePanel>
  );
}

/** Side column for the desktop teacher dashboard (earnings summary, alerts, and courses). */
export function TeacherHomeDesktopSidebar({ data }: { data: TeacherDashboard }) {
  return (
    <aside className="space-y-6">
      {data.stats ? <DesktopEarningsSummaryCard stats={data.stats} /> : null}
      <DesktopAlertsPanel alerts={data.alerts} />
      <DesktopCoursesQuickPanel courses={data.courses} />
    </aside>
  );
}
