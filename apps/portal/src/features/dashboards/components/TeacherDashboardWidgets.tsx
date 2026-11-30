import { useTranslation } from "react-i18next";
import {
  AlertList,
  Badge,
  Card,
  CardBody,
  DataTable,
  EmptyState,
  Heading,
  Link,
  ProgressList,
  Stack,
  Text,
  type DataColumn,
} from "@noldg/ui";
import type { TeacherDashboard, TeacherDashboardAlertItem } from "@noldg/api/contracts/dashboards";
import { formatMoney } from "../../../shared/i18n/formatting";
import {
  getTeacherAssessmentResultsPath,
  getTeacherLessonPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

type SaleRow = TeacherDashboard["latestSales"][number];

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
  return type === "video_failed" ? "danger" : type === "orders_pending" ? "info" : "warning";
}

function TeacherAlertsCard({ alerts }: { alerts: TeacherDashboard["alerts"] }) {
  const { t } = useTranslation("dashboards");
  const alertItems = alerts.map((alert) => {
    const route = resolveTeacherAlertRoute(alert);
    return {
      id: alert.id,
      tone: alertToneForType(alert.type),
      message: t(`teacher.alerts.types.${alert.type}`, { title: alert.title ?? alert.entityId }),
      ...(route ? { action: <Link to={route}>{t("common.open")}</Link> } : {}),
    };
  });
  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("teacher.alerts.title")}
          </Heading>
          {alerts.length === 0 ? (
            <EmptyState
              description={t("teacher.alerts.emptyBody")}
              icon="info"
              title={t("teacher.alerts.emptyTitle")}
            />
          ) : (
            <AlertList items={alertItems} label={t("teacher.alerts.listLabel")} />
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

function TeacherCurrentLessonsCard({
  lessons,
  locale,
}: {
  lessons: TeacherDashboard["currentLessons"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <div className="flex items-center justify-between gap-2">
            <Heading level={2} size="md">
              {t("teacher.currentLessons.title")}
            </Heading>
            <Link to={ROUTE_PATHS.teacherCourses}>{t("teacher.openCoursesAction")}</Link>
          </div>
          {lessons.length === 0 ? (
            <EmptyState
              description={t("teacher.currentLessons.emptyBody")}
              icon="video"
              title={t("teacher.currentLessons.emptyTitle")}
            />
          ) : (
            <Stack spacing="sm">
              {lessons.map((lesson) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                  key={lesson.lessonId}
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      className="font-medium"
                      to={getTeacherLessonPath(lesson.courseId, lesson.lessonId)}
                    >
                      {lesson.title}
                    </Link>
                    <Text size="sm" tone="muted">
                      {t("teacher.currentLessons.windowEnds", {
                        time: formatCairoDateTime(lesson.windowEnd, locale),
                      })}
                    </Text>
                  </div>
                  <Badge size="sm" tone="info">
                    {t("teacher.currentLessons.viewers", { count: lesson.viewersCount })}
                  </Badge>
                </div>
              ))}
            </Stack>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

function TeacherLessonPerformanceCard({ items }: { items: TeacherDashboard["lessonPerformance"] }) {
  const { t } = useTranslation("dashboards");
  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("teacher.lessonPerformance.title")}
          </Heading>
          {items.length === 0 ? (
            <EmptyState
              description={t("teacher.lessonPerformance.emptyBody")}
              icon="video"
              title={t("teacher.lessonPerformance.emptyTitle")}
            />
          ) : (
            <ProgressList
              items={items.map((perf) => ({
                id: perf.lessonId,
                label: perf.title,
                value: `${perf.reachedThresholdPercent}%`,
                progress: perf.reachedThresholdPercent,
                secondary:
                  perf.quizAverage !== null
                    ? t("teacher.lessonPerformance.quizAvg", { percent: perf.quizAverage })
                    : t("teacher.lessonPerformance.noQuiz"),
                action: (
                  <Link to={getTeacherLessonPath(perf.courseId, perf.lessonId)}>
                    {t("common.open")}
                  </Link>
                ),
              }))}
              label={t("teacher.lessonPerformance.listLabel")}
            />
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

function TeacherSalesTableCard({
  rows,
  locale,
}: {
  rows: TeacherDashboard["latestSales"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const salesColumns: DataColumn<SaleRow>[] = [
    {
      id: "student",
      header: t("teacher.latestSales.columns.student"),
      render: (row) => row.studentDisplayName,
    },
    {
      id: "product",
      header: t("teacher.latestSales.columns.product"),
      render: (row) => row.productName,
    },
    {
      id: "amount",
      header: t("teacher.latestSales.columns.amount"),
      render: (row) => formatMoney(row.amount),
    },
    {
      id: "fee",
      header: t("teacher.latestSales.columns.fee"),
      render: (row) => formatMoney(row.fee),
    },
    {
      id: "net",
      header: t("teacher.latestSales.columns.net"),
      render: (row) => formatMoney(row.net),
    },
    {
      id: "date",
      header: t("teacher.latestSales.columns.date"),
      render: (row) => formatCairoDateTime(row.createdAt, locale),
    },
  ];

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("teacher.latestSales.title")}
          </Heading>
          <DataTable
            columns={salesColumns}
            emptyContent={
              <EmptyState
                description={t("teacher.latestSales.emptyBody")}
                icon="wallet"
                title={t("teacher.latestSales.emptyTitle")}
              />
            }
            getRowKey={(row) => row.orderId}
            label={t("teacher.latestSales.tableLabel")}
            loadingContent={null}
            rows={rows}
          />
        </Stack>
      </CardBody>
    </Card>
  );
}

function TeacherAssessmentsCard({
  results,
}: {
  results: TeacherDashboard["recentAssessmentResults"];
}) {
  const { t } = useTranslation("dashboards");
  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("teacher.recentAssessments.title")}
          </Heading>
          {results.length === 0 ? (
            <EmptyState
              description={t("teacher.recentAssessments.emptyBody")}
              icon="file"
              title={t("teacher.recentAssessments.emptyTitle")}
            />
          ) : (
            <Stack spacing="sm">
              {results.map((item) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                  key={item.assessmentId}
                >
                  <Link
                    className="font-medium"
                    to={getTeacherAssessmentResultsPath(item.courseId, item.assessmentId)}
                  >
                    {item.title}
                  </Link>
                  <div className="flex flex-wrap gap-2">
                    <Badge size="sm" tone="neutral">
                      {t("teacher.recentAssessments.submitted", { count: item.submittedCount })}
                    </Badge>
                    {item.averagePercent !== null ? (
                      <Badge size="sm" tone="primary">
                        {t("teacher.recentAssessments.average", { percent: item.averagePercent })}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              ))}
            </Stack>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

/** Renders alerts, current lessons, latest sales, lesson performance, and assessment results. */
export function TeacherDashboardWidgets({ data }: { data: TeacherDashboard }) {
  const { i18n } = useTranslation("dashboards");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";

  return (
    <Stack spacing="lg">
      <TeacherAlertsCard alerts={data.alerts} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TeacherCurrentLessonsCard lessons={data.currentLessons} locale={locale} />
        <TeacherLessonPerformanceCard items={data.lessonPerformance} />
      </div>
      <TeacherSalesTableCard locale={locale} rows={data.latestSales} />
      <TeacherAssessmentsCard results={data.recentAssessmentResults} />
    </Stack>
  );
}
