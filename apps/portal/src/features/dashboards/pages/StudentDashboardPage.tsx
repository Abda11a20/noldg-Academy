import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Button,
  Container,
  EditorialHighlight,
  Heading,
  Link,
  Logo,
  StatCard,
  StatGrid,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import { getStudentDashboard } from "@noldg/api/endpoints/dashboards";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DASHBOARD_QUERY_KEYS } from "../../../shared/dashboards/dashboard-query-keys";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { digitLocale, formatCairoDateTime } from "../../../shared/time/time";
import { DashboardStateGuard } from "../components/DashboardHeader";
import {
  ContinueWatchingBand,
  StudentDashboardWidgets,
} from "../components/StudentDashboardWidgets";

const DASHBOARD_STALE_MS = 30_000;

function formatTodayCairo(iso: string | undefined, locale: "ar-EG" | "en-EG"): string {
  const date = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  return new Intl.DateTimeFormat(digitLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Africa/Cairo",
  }).format(safe);
}

function StudentStatsStrip({ stats }: { stats: NonNullable<StudentDashboard["stats"]> }) {
  const { t } = useTranslation("dashboards");
  const quizValue =
    stats.avgQuizPercent !== null
      ? `${formatNumber(stats.avgQuizPercent)}%`
      : t("common.notAvailableShort");
  const examValue =
    stats.avgExamPercent !== null
      ? `${formatNumber(stats.avgExamPercent)}%`
      : t("common.notAvailableShort");

  return (
    <StatGrid columns={4}>
      <StatCard
        label={t("student.stats.lessonsWatched")}
        value={formatNumber(stats.lessonsWatched)}
      />
      <StatCard
        label={t("student.stats.lessonsAvailableNow")}
        value={formatNumber(stats.lessonsAvailableNow)}
      />
      <StatCard label={t("student.stats.avgQuizPercent")} value={quizValue} />
      <StatCard
        label={t("student.stats.avgExamPercent")}
        trend={t("student.stats.examsSummary", {
          taken: stats.examsTaken,
          notTaken: stats.examsNotTaken,
        })}
        value={examValue}
      />
    </StatGrid>
  );
}

function HeroSideNote({
  data,
  locale,
}: {
  data?: StudentDashboard | undefined;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const nextAssessment = data?.upcomingAssessments[0];
  const nextEnding = data?.endingSoon[0];

  if (nextAssessment) {
    return (
      <aside className="hidden border-s border-border-strong ps-5 text-sm text-foreground-muted lg:block">
        <p className="text-xs font-medium text-foreground-muted">
          {t("student.heroMeta.upcomingExamLabel")}
        </p>
        <p className="mt-1 font-display text-base font-bold text-foreground">
          {nextAssessment.title}
        </p>
        <p className="mt-1">
          {t("student.upcomingAssessments.windowEnds", {
            time: formatCairoDateTime(nextAssessment.windowEnd, locale),
          })}
        </p>
      </aside>
    );
  }

  if (nextEnding) {
    return (
      <aside className="hidden border-s border-border-strong ps-5 text-sm text-foreground-muted lg:block">
        <p className="text-xs font-medium text-foreground-muted">
          {t("student.heroMeta.endingSoonLabel")}
        </p>
        <p className="mt-1 font-display text-base font-bold text-foreground">{nextEnding.title}</p>
        <p className="mt-1">{formatCairoDateTime(nextEnding.windowEnd, locale)}</p>
      </aside>
    );
  }

  return (
    <aside className="hidden border-s border-border-strong ps-5 text-sm text-foreground-muted lg:block">
      <Text size="sm" tone="muted">
        {t("student.subtitle")}
      </Text>
    </aside>
  );
}

function StudentEditorialFooter() {
  const { t } = useTranslation(["dashboards", "common"]);
  return (
    <footer className="mt-4 flex flex-wrap items-center gap-6 border-t border-border-strong pt-6 text-sm text-foreground-muted">
      <Logo alt={t("common:logoAlt")} className="h-6" />
      <Link to={ROUTE_PATHS.studentTeachers}>{t("common:navigation.studentTeachers")}</Link>
      <Link to={ROUTE_PATHS.studentLessons}>{t("common:navigation.studentLessons")}</Link>
      <Link to={ROUTE_PATHS.studentPurchases}>{t("common:navigation.studentPurchases")}</Link>
      <Link to={ROUTE_PATHS.account}>{t("common:navigation.account")}</Link>
      <span className="ms-auto">{t("dashboards:student.footer.copyright")}</span>
    </footer>
  );
}

function StudentHero({
  kicker,
  displayName,
  enabled,
  refreshing,
  onRefresh,
  data,
  locale,
}: {
  kicker: string;
  displayName: string;
  enabled: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  data?: StudentDashboard | undefined;
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <header className="grid grid-cols-1 items-end gap-6 pt-2 lg:grid-cols-[1fr_20rem] lg:gap-12 lg:pt-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-foreground-muted sm:text-sm">{kicker}</p>
          {enabled ? (
            <span className="hidden sm:inline-flex">
              <Button loading={refreshing} onClick={onRefresh} size="sm" variant="ghost">
                {t("common.refresh")}
              </Button>
            </span>
          ) : null}
        </div>
        <Heading className="text-[1.7rem] leading-tight sm:text-5xl lg:text-6xl" level={1} size="xl">
          {t("student.welcome", { name: displayName })}
        </Heading>
        <p className="font-display text-[1.7rem] font-bold leading-tight text-foreground sm:text-5xl lg:text-6xl">
          <EditorialHighlight>{t("student.heroHighlight")}</EditorialHighlight>
        </p>
      </div>
      <HeroSideNote data={data} locale={locale} />
    </header>
  );
}

function buildHeroKicker(data: StudentDashboard | undefined, locale: "ar-EG" | "en-EG"): string {
  const dateLabel = formatTodayCairo(data?.serverNow, locale);
  const trackName = data?.profile.track?.name;
  return trackName ? `${dateLabel} · ${trackName}` : dateLabel;
}

function StudentDashboardContent({
  data,
  locale,
}: {
  data: StudentDashboard;
  locale: "ar-EG" | "en-EG";
}) {
  return (
    <div className="flex flex-col gap-10">
      <ContinueWatchingBand items={data.continueWatching} locale={locale} />
      {data.stats ? <StudentStatsStrip stats={data.stats} /> : null}
      <StudentDashboardWidgets data={data} />
      <StudentEditorialFooter />
    </div>
  );
}

/** Editorial student home page matching both the desktop & mobile paper-ink design references. */
export function StudentDashboardPage() {
  const { t, i18n } = useTranslation("dashboards");
  const { user } = useAuthSnapshot();
  const enabled = capabilities.dashboardStudent;
  const locale: "ar-EG" | "en-EG" = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";

  const query = useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.student,
    queryFn: ({ signal }) => getStudentDashboard(signal),
    enabled,
    staleTime: DASHBOARD_STALE_MS,
    refetchOnWindowFocus: true,
  });

  const displayName = user?.name ?? query.data?.profile.name ?? "";
  const kicker = buildHeroKicker(query.data, locale);
  const refreshing = query.isFetching && !query.isLoading;

  return (
    <Container size="lg">
      <div className="flex flex-col gap-8 pb-6">
        <StudentHero
          data={query.data}
          displayName={displayName}
          enabled={enabled}
          kicker={kicker}
          locale={locale}
          onRefresh={() => void query.refetch()}
          refreshing={refreshing}
        />

        <DashboardStateGuard
          enabled={enabled}
          error={query.error}
          isError={query.isError}
          isLoading={query.isLoading}
          onRetry={() => void query.refetch()}
          unavailableActions={
            <div className="flex flex-wrap gap-4">
              <Link to={ROUTE_PATHS.studentTeachers}>{t("student.findTeachersAction")}</Link>
              <Link to={ROUTE_PATHS.studentLessons}>{t("student.viewLessonsAction")}</Link>
            </div>
          }
          unavailableMessage={t("student.unavailable")}
        >
          {query.data ? <StudentDashboardContent data={query.data} locale={locale} /> : null}
        </DashboardStateGuard>
      </div>
    </Container>
  );
}
