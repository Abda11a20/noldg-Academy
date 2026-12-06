import { useTranslation } from "react-i18next";
import { Badge, Button, Heading, Icon, Link, SurfacePanel, Text } from "@noldg/ui";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import {
  getStudentLessonPath,
  getStudentPurchasePath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

function DesktopAttentionCard({
  data,
  locale,
}: {
  data: StudentDashboard;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const openOrder = data.openOrders[0];
  const urgentLesson = data.endingSoon[0];

  return (
    <SurfacePanel className="space-y-3.5">
      <Heading level={2} size="md">
        {openOrder ? t("student.openOrders.title") : t("student.desktop.attentionTitle")}
      </Heading>
      {openOrder ? (
        <>
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Icon name="shoppingBag" size="sm" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground">
                {t("student.openOrders.calloutTitle", { orderNumber: openOrder.orderNumber })}
              </p>
              <p className="mt-0.5 text-xs text-foreground-muted">
                {t("student.openOrders.calloutBody", {
                  productName: openOrder.productName,
                  amount: formatMoney(openOrder.amount),
                })}
              </p>
            </div>
          </div>
          <Button
            className="shadow-none"
            fullWidth
            size="sm"
            to={getStudentPurchasePath(openOrder.orderId)}
            variant="secondary"
          >
            {t("student.openOrders.openOrderLink")}
          </Button>
        </>
      ) : urgentLesson ? (
        <>
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Icon name="clock" size="sm" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground">{urgentLesson.title}</p>
              <p className="mt-0.5 text-xs text-foreground-muted">
                {formatCairoDateTime(urgentLesson.windowEnd, locale)}
              </p>
            </div>
          </div>
          <Button
            className="shadow-none"
            fullWidth
            size="sm"
            to={getStudentLessonPath(urgentLesson.lessonId)}
            variant="secondary"
          >
            {t("student.desktop.scheduleTable.openCta")}
          </Button>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-4 text-center">
          <p className="text-sm font-semibold text-foreground">
            {t("student.desktop.allClearTitle")}
          </p>
          <p className="mt-1 text-xs text-foreground-muted">{t("student.desktop.allClearBody")}</p>
        </div>
      )}
    </SurfacePanel>
  );
}

function DesktopUpcomingTasksCard({
  items,
  locale,
}: {
  items: StudentDashboard["upcomingAssessments"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <SurfacePanel className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("student.desktop.tasksTitle")}
        </Heading>
        <Link className="text-xs font-medium" to={ROUTE_PATHS.studentAssessments}>
          {t("student.desktop.tasksAll")}
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-4 text-center">
          <Text size="sm" tone="muted">
            {t("student.upcomingAssessments.emptyTitle")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {items.slice(0, 4).map((item) => {
            const isOpen = item.availability === "open";
            return (
              <Link
                className="flex items-center justify-between gap-3 py-3 no-underline first:pt-0 last:pb-0 hover:opacity-85"
                key={item.id}
                to={`${ROUTE_PATHS.studentAssessments}/${encodeURIComponent(item.id)}`}
                tone="inherit"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="mt-0.5 truncate text-xs text-foreground-muted">
                    {formatCairoDateTime(item.windowEnd, locale)}
                  </p>
                </div>
                <Badge size="sm" tone={isOpen ? "warning" : "neutral"}>
                  {t(
                    isOpen
                      ? "student.upcomingAssessments.statusOpen"
                      : "student.upcomingAssessments.statusUpcoming",
                  )}
                </Badge>
              </Link>
            );
          })}
        </div>
      )}
    </SurfacePanel>
  );
}

function DesktopRecentResultsCard({ items }: { items: StudentDashboard["recentResults"] }) {
  const { t } = useTranslation("dashboards");
  return (
    <SurfacePanel className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("student.recentResults.title")}
        </Heading>
        <Link className="text-xs font-medium" to={ROUTE_PATHS.studentResults}>
          {t("student.recentResults.allLink")}
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-5 text-center">
          <Icon color="muted" name="award" size="md" />
          <Text size="sm" tone="muted">
            {t("student.recentResults.emptyBody")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {items.slice(0, 4).map((result) => (
            <Link
              className="flex items-baseline justify-between gap-3 py-2.5 no-underline first:pt-0 last:pb-0 hover:opacity-85"
              key={result.attemptId}
              to={`${ROUTE_PATHS.student}/attempts/${encodeURIComponent(result.attemptId)}/result`}
              tone="inherit"
            >
              <span className="truncate text-sm font-semibold text-foreground">{result.title}</span>
              <span className="shrink-0 font-display text-base font-bold tabular-nums text-foreground">
                {`${formatNumber(result.score)} / ${formatNumber(result.total)}`}
              </span>
            </Link>
          ))}
        </div>
      )}
    </SurfacePanel>
  );
}

/** Side column stack for the desktop student home dashboard. */
export function DesktopSideColumn({
  data,
  locale,
}: {
  data: StudentDashboard;
  locale: "ar-EG" | "en-EG";
}) {
  return (
    <div className="space-y-6">
      <DesktopAttentionCard data={data} locale={locale} />
      <DesktopUpcomingTasksCard items={data.upcomingAssessments} locale={locale} />
      <DesktopRecentResultsCard items={data.recentResults} />
    </div>
  );
}
