import { useTranslation } from "react-i18next";
import { Badge, EmptyState, Link, ProgressList, Stack, Text } from "@noldg/ui";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import { formatMoney } from "../../../shared/i18n/formatting";
import {
  getStudentLessonPath,
  getStudentPurchasePath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import {
  DashboardWidgetCard,
  MyTeachersWidget,
  RecentResultsWidget,
  UpcomingAssessmentsWidget,
} from "./StudentDashboardSecondaryWidgets";

function ContinueWatchingWidget({
  items,
  locale,
}: {
  items: StudentDashboard["continueWatching"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const visibleItems = items.slice(0, 3);
  return (
    <DashboardWidgetCard
      actionLabel={t("common.viewAll")}
      actionTo={ROUTE_PATHS.studentLessons}
      title={t("student.continueWatching.title")}
    >
      {visibleItems.length === 0 ? (
        <EmptyState
          action={<Link to={ROUTE_PATHS.studentTeachers}>{t("student.findTeachersAction")}</Link>}
          description={t("student.continueWatching.emptyBody")}
          icon="video"
          title={t("student.continueWatching.emptyTitle")}
        />
      ) : (
        <ProgressList
          items={visibleItems.map((lesson) => ({
            id: lesson.lessonId,
            label: lesson.title,
            value: `${lesson.watchedPercent}%`,
            progress: lesson.watchedPercent,
            secondary: `${lesson.teacherName} · ${t("student.continueWatching.windowEnds", {
              time: formatCairoDateTime(lesson.windowEnd, locale),
            })}`,
            action: <Link to={getStudentLessonPath(lesson.lessonId)}>{t("common.open")}</Link>,
          }))}
          label={t("student.continueWatching.listLabel")}
        />
      )}
    </DashboardWidgetCard>
  );
}

function EndingSoonWidget({
  items,
  locale,
}: {
  items: StudentDashboard["endingSoon"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <DashboardWidgetCard
      subtitle={t("student.endingSoon.subtitle")}
      title={t("student.endingSoon.title")}
    >
      {items.length === 0 ? (
        <EmptyState
          action={<Link to={ROUTE_PATHS.studentLessons}>{t("student.viewLessonsAction")}</Link>}
          description={t("student.endingSoon.emptyBody")}
          icon="calendar"
          title={t("student.endingSoon.emptyTitle")}
        />
      ) : (
        <Stack spacing="sm">
          {items.map((lesson) => (
            <div
              className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
              key={`${lesson.lessonId}-${lesson.windowEnd}`}
            >
              <div className="min-w-0 flex-1">
                <Link className="font-medium" to={getStudentLessonPath(lesson.lessonId)}>
                  {lesson.title}
                </Link>
                <Text size="sm" tone="muted">
                  {`${lesson.teacherName} · ${lesson.watchedPercent}% · ${formatCairoDateTime(
                    lesson.windowEnd,
                    locale,
                  )}`}
                </Text>
              </div>
              <Badge size="sm" tone="warning">
                {`${lesson.watchedPercent}%`}
              </Badge>
            </div>
          ))}
        </Stack>
      )}
    </DashboardWidgetCard>
  );
}

function OpenOrdersWidget({
  orders,
  locale,
}: {
  orders: StudentDashboard["openOrders"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <DashboardWidgetCard
      actionLabel={t("common.viewAll")}
      actionTo={ROUTE_PATHS.studentPurchases}
      title={t("student.openOrders.title")}
    >
      {orders.length === 0 ? (
        <EmptyState
          action={<Link to={ROUTE_PATHS.studentTeachers}>{t("student.findTeachersAction")}</Link>}
          description={t("student.openOrders.emptyBody")}
          icon="wallet"
          title={t("student.openOrders.emptyTitle")}
        />
      ) : (
        <Stack spacing="sm">
          {orders.map((order) => (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
              key={order.orderId}
            >
              <div className="min-w-0 flex-1">
                <Link className="font-medium" to={getStudentPurchasePath(order.orderId)}>
                  {`${order.orderNumber} — ${order.productName}`}
                </Link>
                {order.expiresAt ? (
                  <Text size="sm" tone="muted">
                    {t("student.openOrders.expiresAt", {
                      time: formatCairoDateTime(order.expiresAt, locale),
                    })}
                  </Text>
                ) : null}
              </div>
              <Text className="font-semibold" size="sm">
                {formatMoney(order.amount)}
              </Text>
            </div>
          ))}
        </Stack>
      )}
    </DashboardWidgetCard>
  );
}

/** Renders student study, order, assessment, results, and teacher dashboard widgets. */
export function StudentDashboardWidgets({ data }: { data: StudentDashboard }) {
  const { i18n } = useTranslation("dashboards");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ContinueWatchingWidget items={data.continueWatching} locale={locale} />
      <EndingSoonWidget items={data.endingSoon} locale={locale} />
      <OpenOrdersWidget locale={locale} orders={data.openOrders} />
      <UpcomingAssessmentsWidget items={data.upcomingAssessments} locale={locale} />
      <RecentResultsWidget results={data.recentResults} />
      <MyTeachersWidget teachers={data.myTeachers} />
    </div>
  );
}
