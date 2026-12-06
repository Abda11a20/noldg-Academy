import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  EditorialHighlight,
  EditorialNote,
  EditorialRow,
  Heading,
  Icon,
  Link,
  MetricStrip,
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

function formatCairoDay(iso: string, locale: "ar-EG" | "en-EG"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: "Africa/Cairo" }).format(date);
}

function MobileContinueSection({
  featured,
  locale,
}: {
  featured: StudentDashboard["continueWatching"][number] | undefined;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <section className="space-y-3 border-t border-border-strong pt-3.5">
      {featured ? (
        <>
          <div className="flex items-start gap-4">
            <span className="font-display text-5xl font-bold leading-none tabular-nums text-foreground">
              {`${formatNumber(featured.watchedPercent)}%`}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-foreground-muted">{featured.teacherName}</p>
              <p className="font-display text-lg font-bold leading-snug text-foreground">
                {featured.title}
              </p>
              <p className="text-xs text-foreground-muted">
                {formatCairoDateTime(featured.windowEnd, locale)}
              </p>
            </div>
          </div>
          <SegmentedProgress
            completed={Math.min(12, Math.round((featured.watchedPercent / 100) * 12))}
            label={t("student.continueWatching.listLabel")}
            total={12}
          />
          <Button fullWidth size="lg" to={getStudentLessonPath(featured.lessonId)}>
            <Icon name="play" size="sm" />
            <span>{t("student.continueWatching.cta")}</span>
          </Button>
        </>
      ) : (
        <div className="space-y-3 py-1">
          <div>
            <p className="font-display text-xl font-bold text-foreground">
              {t("student.continueWatching.emptyTitle")}
            </p>
            <Text size="sm" tone="muted">
              {t("student.continueWatching.emptyBody")}
            </Text>
          </div>
          <Button fullWidth size="lg" to={ROUTE_PATHS.studentTeachers}>
            {t("student.findTeachersAction")}
          </Button>
        </div>
      )}
    </section>
  );
}

function MobileUpcomingSection({
  items,
  locale,
}: {
  items: StudentDashboard["upcomingAssessments"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <section>
      <SectionHeader
        action={
          <Link
            className="border-b border-border-strong pb-0.5 text-xs text-foreground no-underline"
            to={ROUTE_PATHS.studentAssessments}
          >
            {t("common.viewAll")}
          </Link>
        }
        level={3}
        title={t("student.upcomingAssessments.title")}
      />
      {items.length === 0 ? (
        <div className="py-4">
          <Text size="sm" tone="muted">
            {t("student.upcomingAssessments.emptyTitle")}
          </Text>
        </div>
      ) : (
        items.slice(0, 3).map((item) => {
          const isOpen = item.availability === "open";
          return (
            <EditorialRow
              key={item.id}
              leading={
                <span className="inline-block w-8 text-center font-display text-2xl font-bold leading-none text-foreground">
                  {formatCairoDay(item.windowEnd, locale)}
                </span>
              }
              subtitle={`${t(`student.upcomingAssessments.types.${item.type}`)} · ${formatCairoDateTime(item.windowEnd, locale)}`}
              title={item.title}
              to={`${ROUTE_PATHS.studentAssessments}/${encodeURIComponent(item.id)}`}
              trailing={
                <Badge
                  className={
                    isOpen
                      ? "border-border-strong bg-transparent text-foreground"
                      : "bg-primary text-primary-foreground"
                  }
                  size="sm"
                  tone="neutral"
                >
                  {t(
                    isOpen
                      ? "student.upcomingAssessments.statusOpen"
                      : "student.upcomingAssessments.statusUpcoming",
                  )}
                </Badge>
              }
            />
          );
        })
      )}
    </section>
  );
}

/** Mobile & APK student home view matching the mobile editorial reference sheets. */
export function StudentHomeMobileView({
  data,
  displayName,
  kicker,
  locale,
}: {
  data: StudentDashboard;
  displayName: string;
  kicker: string;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const avgScore = data.stats?.avgExamPercent ?? data.stats?.avgQuizPercent ?? null;
  const openOrder = data.openOrders[0];

  return (
    <div className="space-y-5 pb-4">
      <header className="space-y-1">
        <p className="text-xs text-foreground-muted">{kicker}</p>
        <Heading className="text-3xl leading-snug" level={1} size="xl">
          {t("student.welcome", { name: displayName })}
        </Heading>
        <p className="font-display text-3xl font-bold leading-snug text-foreground">
          <EditorialHighlight>{t("student.heroHighlight")}</EditorialHighlight>
        </p>
      </header>

      <MobileContinueSection featured={data.continueWatching[0]} locale={locale} />

      {data.stats ? (
        <MetricStrip
          items={[
            {
              id: "watched",
              value: formatNumber(data.stats.lessonsWatched),
              label: t("student.stats.lessonsWatched"),
            },
            {
              id: "available",
              value: formatNumber(data.stats.lessonsAvailableNow),
              label: t("student.stats.lessonsAvailableNow"),
            },
            {
              id: "avg",
              value:
                avgScore !== null ? `${formatNumber(avgScore)}%` : t("common.notAvailableShort"),
              label: t("student.stats.avgScoreShort"),
            },
          ]}
        />
      ) : null}

      <MobileUpcomingSection items={data.upcomingAssessments} locale={locale} />

      {openOrder ? (
        <EditorialNote
          title={t("student.openOrders.calloutTitle", { orderNumber: openOrder.orderNumber })}
        >
          <p>
            {t("student.openOrders.calloutBody", {
              productName: openOrder.productName,
              amount: formatMoney(openOrder.amount),
            })}{" "}
            <Link to={getStudentPurchasePath(openOrder.orderId)}>
              {t("student.openOrders.openOrderLink")}
            </Link>
          </p>
        </EditorialNote>
      ) : null}
    </div>
  );
}
