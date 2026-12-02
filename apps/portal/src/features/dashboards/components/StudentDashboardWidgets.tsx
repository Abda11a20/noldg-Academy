import { useTranslation } from "react-i18next";
import {
  Avatar,
  Badge,
  Button,
  Heading,
  Icon,
  Link,
  SectionHeader,
  SegmentedProgress,
  Text,
} from "@noldg/ui";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import {
  getStudentLessonPath,
  getStudentPurchasePath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import {
  MyTeachersBand,
  RecentResultsSection,
  UpcomingAssessmentsSection,
} from "./StudentDashboardSecondaryWidgets";

/** Editorial continue-watching showcase band matching the mobile & desktop reference screens. */
export function ContinueWatchingBand({
  items,
  locale,
}: {
  items: StudentDashboard["continueWatching"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const featured = items[0];
  const secondaryItems = items.slice(1, 3);

  if (!featured) {
    return (
      <section className="border-y border-border-strong py-7">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-xs font-medium text-foreground-muted">
              {t("student.continueWatching.title")}
            </p>
            <Heading level={2} size="lg">
              {t("student.continueWatching.emptyTitle")}
            </Heading>
            <Text size="sm" tone="muted">
              {t("student.continueWatching.emptyBody")}
            </Text>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" to={ROUTE_PATHS.studentTeachers}>
              {t("student.findTeachersAction")}
            </Button>
            <Button size="md" to={ROUTE_PATHS.studentLessons} variant="secondary">
              {t("student.viewLessonsAction")}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const completedSegments = Math.min(10, Math.round(featured.watchedPercent / 10));
  const percentText = `${formatNumber(featured.watchedPercent)}%`;

  return (
    <section className="border-y border-border-strong py-5 sm:py-7">
      <div className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-3 lg:grid-cols-[11rem_1fr_auto] lg:items-center lg:gap-6">
        <div className="order-2 text-center lg:order-none">
          <span className="font-display text-4xl font-bold leading-none text-foreground sm:text-6xl lg:text-7xl">
            {percentText}
          </span>
          <span className="mt-1 block text-[11px] text-foreground-muted lg:mt-2 lg:text-xs">
            {t("student.continueWatching.title")}
          </span>
        </div>

        <div className="order-1 min-w-0 space-y-2 lg:order-none lg:space-y-3">
          <Heading className="text-xl sm:text-3xl" level={2} size="lg">
            {featured.title}
          </Heading>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-foreground-muted">
            <Avatar
              initials={featured.teacherName.slice(0, 1)}
              label={featured.teacherName}
              size="sm"
            />
            <span>{featured.teacherName}</span>
          </div>
          <SegmentedProgress
            completed={completedSegments}
            label={t("student.continueWatching.listLabel")}
            showCurrent={completedSegments < 10}
            total={10}
          />
          <Text size="sm" tone="muted">
            {t("student.continueWatching.progressCaption", {
              percent: formatNumber(featured.watchedPercent),
              time: formatCairoDateTime(featured.windowEnd, locale),
            })}
          </Text>
        </div>

        <div className="order-3 col-span-2 flex flex-col items-stretch gap-2 lg:order-none lg:col-span-1 lg:items-end">
          <Button size="lg" to={getStudentLessonPath(featured.lessonId)}>
            <Icon name="play" size="sm" />
            <span>{t("student.continueWatching.cta")}</span>
          </Button>
          <Link
            className="text-center text-xs text-foreground-muted lg:text-end"
            to={ROUTE_PATHS.studentLessons}
          >
            {t("common.viewAll")}
          </Link>
        </div>
      </div>

      {secondaryItems.length > 0 ? (
        <div className="mt-6 divide-y divide-border border-t border-border pt-2">
          {secondaryItems.map((lesson) => (
            <div className="flex items-center justify-between gap-4 py-3" key={lesson.lessonId}>
              <div className="min-w-0">
                <Link
                  className="block truncate font-display text-base font-bold text-foreground no-underline hover:text-link"
                  to={getStudentLessonPath(lesson.lessonId)}
                >
                  {lesson.title}
                </Link>
                <Text size="sm" tone="muted">
                  {`${lesson.teacherName} · ${t("student.continueWatching.windowEnds", {
                    time: formatCairoDateTime(lesson.windowEnd, locale),
                  })}`}
                </Text>
              </div>
              <Badge size="sm" tone="warning">
                {`${formatNumber(lesson.watchedPercent)}%`}
              </Badge>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function EndingSoonSection({
  items,
  locale,
}: {
  items: StudentDashboard["endingSoon"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  if (items.length === 0) return null;
  return (
    <section className="space-y-1">
      <SectionHeader
        subtitle={t("student.endingSoon.subtitle")}
        title={t("student.endingSoon.title")}
      />
      <div className="divide-y divide-border">
        {items.map((lesson) => (
          <div
            className="flex items-center justify-between gap-3 py-3.5"
            key={`${lesson.lessonId}-${lesson.windowEnd}`}
          >
            <div className="min-w-0 flex-1">
              <Link
                className="block font-display text-base font-bold text-foreground no-underline hover:text-link"
                to={getStudentLessonPath(lesson.lessonId)}
              >
                {lesson.title}
              </Link>
              <Text size="sm" tone="muted">
                {`${lesson.teacherName} · ${formatCairoDateTime(lesson.windowEnd, locale)}`}
              </Text>
            </div>
            <Badge size="sm" tone="warning">
              {`${formatNumber(lesson.watchedPercent)}%`}
            </Badge>
          </div>
        ))}
      </div>
    </section>
  );
}

function OpenOrdersCallout({
  orders,
  locale,
}: {
  orders: StudentDashboard["openOrders"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  if (orders.length === 0) return null;
  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <aside className="border-s-[3px] border-accent ps-4 py-1" key={order.orderId}>
          <p className="font-display text-lg font-bold text-foreground">
            {t("student.openOrders.calloutTitle", { orderNumber: order.orderNumber })}
          </p>
          <Text className="mt-1" size="sm" tone="muted">
            {t("student.openOrders.calloutBody", {
              productName: order.productName,
              amount: formatMoney(order.amount),
            })}
          </Text>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-foreground-muted">
            {order.expiresAt ? (
              <span>
                {t("student.openOrders.expiresAt", {
                  time: formatCairoDateTime(order.expiresAt, locale),
                })}
              </span>
            ) : null}
            <Link
              className="border-b border-accent pb-0.5 font-medium text-foreground no-underline hover:text-link"
              to={getStudentPurchasePath(order.orderId)}
            >
              {t("student.openOrders.openOrderLink")}
            </Link>
          </div>
        </aside>
      ))}
    </div>
  );
}

/** Renders the editorial 2-column student ledger (assessments, ending soon, orders, results) and dark teacher band. */
export function StudentDashboardWidgets({ data }: { data: StudentDashboard }) {
  const { i18n } = useTranslation("dashboards");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div className="space-y-8">
          <UpcomingAssessmentsSection items={data.upcomingAssessments} locale={locale} />
          <EndingSoonSection items={data.endingSoon} locale={locale} />
          <OpenOrdersCallout locale={locale} orders={data.openOrders} />
        </div>
        <RecentResultsSection results={data.recentResults} />
      </div>
      <MyTeachersBand teachers={data.myTeachers} />
    </div>
  );
}
