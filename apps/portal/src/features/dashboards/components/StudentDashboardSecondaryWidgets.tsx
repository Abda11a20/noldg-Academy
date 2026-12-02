import { useTranslation } from "react-i18next";
import { Avatar, Badge, Button, Heading, Icon, Link, SectionHeader, Text } from "@noldg/ui";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getStudentTeacherBrowsePath, ROUTE_PATHS } from "../../../shared/navigation/routes";
import { digitLocale, formatCairoDateTime } from "../../../shared/time/time";

function getAssessmentIntroPath(id: string): string {
  return `${ROUTE_PATHS.studentAssessments}/${encodeURIComponent(id)}`;
}

function getAttemptResultPath(attemptId: string): string {
  return `${ROUTE_PATHS.student}/attempts/${encodeURIComponent(attemptId)}/result`;
}

function formatCairoDayParts(iso: string, locale: "ar-EG" | "en-EG") {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { day: "—", month: "" };
  const day = new Intl.DateTimeFormat(digitLocale(locale), {
    day: "numeric",
    timeZone: "Africa/Cairo",
  }).format(date);
  const month = new Intl.DateTimeFormat(digitLocale(locale), {
    month: "short",
    timeZone: "Africa/Cairo",
  }).format(date);
  return { day, month };
}

/** Editorial hairline ledger of upcoming and open assessments for the student dashboard. */
export function UpcomingAssessmentsSection({
  items,
  locale,
}: {
  items: StudentDashboard["upcomingAssessments"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <section className="space-y-1">
      <SectionHeader
        action={
          <Link
            className="border-b border-border-strong pb-0.5 text-sm text-foreground no-underline hover:text-link"
            to={ROUTE_PATHS.studentAssessments}
          >
            {t("student.upcomingAssessments.allLink")}
          </Link>
        }
        subtitle={t("student.upcomingAssessments.subtitle")}
        title={t("student.upcomingAssessments.title")}
      />
      {items.length === 0 ? (
        <div className="border-b border-border py-5">
          <p className="font-display text-lg font-bold text-foreground">
            {t("student.upcomingAssessments.emptyTitle")}
          </p>
          <Text className="mt-1" size="sm" tone="muted">
            {t("student.upcomingAssessments.emptyBody")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => {
            const { day, month } = formatCairoDayParts(item.windowEnd, locale);
            const isOpen = item.availability === "open";
            const typeLabel = t(`student.upcomingAssessments.types.${item.type}`);
            const windowLabel = t("student.upcomingAssessments.windowEnds", {
              time: formatCairoDateTime(item.windowEnd, locale),
            });
            return (
              <div
                className="grid grid-cols-[3.25rem_1fr_auto] items-center gap-4 py-4"
                key={item.id}
              >
                <div className="text-center">
                  <span className="block font-display text-3xl font-bold leading-none text-foreground">
                    {day}
                  </span>
                  <span className="mt-1 block text-xs text-foreground-muted">{month}</span>
                </div>
                <div className="min-w-0">
                  <Link
                    className="block font-display text-lg font-bold leading-snug no-underline hover:text-link"
                    to={getAssessmentIntroPath(item.id)}
                    tone="inherit"
                  >
                    {item.title}
                  </Link>
                  <Text className="mt-0.5" size="sm" tone="muted">
                    {`${typeLabel} · ${windowLabel}`}
                  </Text>
                </div>
                <Badge size="sm" tone={isOpen ? "warning" : "info"}>
                  {t(
                    isOpen
                      ? "student.upcomingAssessments.statusOpen"
                      : "student.upcomingAssessments.statusUpcoming",
                  )}
                </Badge>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** Editorial hairline list of up to five recent visible assessment results. */
export function RecentResultsSection({ results }: { results: StudentDashboard["recentResults"] }) {
  const { t } = useTranslation("dashboards");
  const visibleResults = results.slice(0, 5);
  return (
    <section className="space-y-1">
      <SectionHeader
        action={
          <Link
            className="border-b border-border-strong pb-0.5 text-sm text-foreground no-underline hover:text-link"
            to={ROUTE_PATHS.studentResults}
          >
            {t("student.recentResults.allLink")}
          </Link>
        }
        title={t("student.recentResults.title")}
      />
      {visibleResults.length === 0 ? (
        <div className="border-b border-border py-5">
          <p className="font-display text-lg font-bold text-foreground">
            {t("student.recentResults.emptyTitle")}
          </p>
          <Text className="mt-1" size="sm" tone="muted">
            {t("student.recentResults.emptyBody")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {visibleResults.map((result) => (
            <div className="flex items-baseline justify-between gap-4 py-4" key={result.attemptId}>
              <div className="min-w-0">
                <Link
                  className="block font-display text-lg font-bold leading-snug text-foreground no-underline hover:text-link"
                  to={getAttemptResultPath(result.attemptId)}
                >
                  {result.title}
                </Link>
                <Text size="sm" tone="muted">
                  {t(`student.upcomingAssessments.types.${result.type}`)}
                </Text>
              </div>
              <div className="shrink-0 font-display text-2xl font-bold text-foreground">
                <span>{formatNumber(result.score)}</span>{" "}
                <span className="text-sm font-normal text-foreground-muted">
                  {t("student.recentResults.scoreFraction", {
                    total: formatNumber(result.total),
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Full-width dark primary editorial band showcasing the student's enrolled teachers. */
export function MyTeachersBand({ teachers }: { teachers: StudentDashboard["myTeachers"] }) {
  const { t } = useTranslation("dashboards");
  return (
    <section className="rounded-sm bg-primary px-6 py-8 text-primary-foreground sm:px-10 sm:py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-primary-foreground/30 pb-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <Heading className="text-primary-foreground" level={2} size="lg">
            {t("student.myTeachers.title")}
          </Heading>
          <span className="text-sm text-primary-foreground/75">
            {t("student.myTeachers.subtitle")}
          </span>
        </div>
        <Link
          className="border-b border-primary-foreground/70 pb-0.5 text-sm no-underline hover:opacity-90"
          to={ROUTE_PATHS.studentTeachers}
          tone="inherit"
        >
          {t("student.myTeachers.allLink")}
        </Link>
      </div>
      {teachers.length === 0 ? (
        <div className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-xl font-bold text-primary-foreground">
              {t("student.myTeachers.emptyTitle")}
            </p>
            <p className="mt-1 text-sm text-primary-foreground/80">
              {t("student.myTeachers.emptyBody")}
            </p>
          </div>
          <Button
            className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10"
            to={ROUTE_PATHS.studentTeachers}
            variant="secondary"
          >
            {t("student.findTeachersAction")}
          </Button>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {teachers.map((teacher) => (
            <div
              className="flex items-center gap-4 border-b border-primary-foreground/20 py-4"
              key={teacher.id}
            >
              <Avatar
                className="border-primary-foreground/80 bg-transparent text-primary-foreground"
                initials={teacher.name.slice(0, 1)}
                label={teacher.name}
                size="md"
                {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-xl font-bold text-primary-foreground">
                  {teacher.name}
                </p>
                <p className="text-xs text-primary-foreground/75">
                  {teacher.newLessonsCount > 0
                    ? t("student.myTeachers.newLessons", { count: teacher.newLessonsCount })
                    : t("student.myTeachers.activeLabel")}
                </p>
              </div>
              <Link
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium no-underline hover:underline"
                to={getStudentTeacherBrowsePath(teacher.id)}
                tone="accent"
              >
                <span>{t("student.myTeachers.openTeacher")}</span>
                <Icon name="arrowEnd" size="sm" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
