import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  EditorialHighlight,
  Heading,
  Icon,
  Link,
  ProgressBar,
  SurfacePanel,
  Text,
  type IconName,
} from "@noldg/ui";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getStudentLessonPath, ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import {
  DesktopActiveLessonsPanel,
  DesktopSubjectsAndTeachersPanel,
} from "./StudentHomeDesktopPanels";
import { DesktopSideColumn } from "./StudentHomeDesktopSidebar";

function DesktopContinueHero({
  items,
  locale,
}: {
  items: StudentDashboard["continueWatching"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const featured = items[0];

  if (!featured) {
    return (
      <SurfacePanel className="grid grid-cols-1 items-center gap-6 p-6 lg:grid-cols-[1fr_15rem]">
        <div className="space-y-3">
          <Badge className="bg-accent text-accent-foreground" size="sm" tone="warning">
            {t("student.continueWatching.title")}
          </Badge>
          <Heading className="text-2xl" level={2} size="lg">
            {t("student.continueWatching.emptyTitle")}
          </Heading>
          <Text size="sm" tone="muted">
            {t("student.continueWatching.emptyBody")}
          </Text>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button size="md" to={ROUTE_PATHS.studentTeachers}>
              {t("student.findTeachersAction")}
            </Button>
            <Button size="md" to={ROUTE_PATHS.studentLessons} variant="secondary">
              {t("student.viewLessonsAction")}
            </Button>
          </div>
        </div>
        <div className="flex min-h-36 flex-col items-center justify-center gap-2.5 rounded-xl border border-border bg-surface-muted/70 p-4 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary text-accent">
            <Icon name="play" size="md" />
          </span>
          <span className="text-xs text-foreground-muted">{t("student.viewLessonsAction")}</span>
        </div>
      </SurfacePanel>
    );
  }

  return (
    <SurfacePanel className="grid grid-cols-1 items-center gap-6 p-6 lg:grid-cols-[1fr_16rem]">
      <div className="min-w-0 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-accent text-accent-foreground" size="sm" tone="warning">
            {t("student.continueWatching.title")}
          </Badge>
          <Badge size="sm" tone="neutral">
            {featured.teacherName}
          </Badge>
        </div>
        <Heading className="text-2xl lg:text-3xl" level={2} size="lg">
          {featured.title}
        </Heading>
        <Text size="sm" tone="muted">
          {t("student.continueWatching.progressCaption", {
            percent: formatNumber(featured.watchedPercent),
            time: formatCairoDateTime(featured.windowEnd, locale),
          })}
        </Text>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <ProgressBar
              label={t("student.continueWatching.listLabel")}
              value={featured.watchedPercent}
            />
          </div>
          <span className="font-display text-sm font-bold tabular-nums text-foreground">
            {`${formatNumber(featured.watchedPercent)}%`}
          </span>
        </div>
        <div className="pt-1">
          <Button size="md" to={getStudentLessonPath(featured.lessonId)}>
            <Icon name="play" size="sm" />
            <span>{t("student.desktop.resumeCta")}</span>
          </Button>
        </div>
      </div>

      <Link
        className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-muted/80 p-4 text-center no-underline transition-colors hover:bg-surface-muted"
        to={getStudentLessonPath(featured.lessonId)}
        tone="inherit"
      >
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary text-accent">
          <Icon name="play" size="md" />
        </span>
        <span className="line-clamp-2 text-xs font-medium text-foreground-muted">
          {featured.title}
        </span>
      </Link>
    </SurfacePanel>
  );
}

function DesktopMetricStrip({ stats }: { stats: NonNullable<StudentDashboard["stats"]> }) {
  const { t } = useTranslation("dashboards");
  const cells: Array<{ id: string; icon: IconName; value: string; label: string }> = [
    {
      id: "watched",
      icon: "video",
      value: formatNumber(stats.lessonsWatched),
      label: t("student.stats.lessonsWatched"),
    },
    {
      id: "available",
      icon: "bookMarked",
      value: formatNumber(stats.lessonsAvailableNow),
      label: t("student.stats.lessonsAvailableNow"),
    },
    {
      id: "quiz",
      icon: "clipboardCheck",
      value:
        stats.avgQuizPercent !== null
          ? `${formatNumber(stats.avgQuizPercent)}%`
          : t("common.notAvailableShort"),
      label: t("student.stats.avgQuizPercent"),
    },
    {
      id: "exam",
      icon: "award",
      value:
        stats.avgExamPercent !== null
          ? `${formatNumber(stats.avgExamPercent)}%`
          : t("common.notAvailableShort"),
      label: t("student.stats.avgExamPercent"),
    },
  ];

  return (
    <SurfacePanel className="grid grid-cols-2 divide-x divide-border lg:grid-cols-4" padded={false}>
      {cells.map((cell) => (
        <div className="flex items-center gap-3.5 px-5 py-4" key={cell.id}>
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-foreground">
            <Icon name={cell.icon} size="sm" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-2xl font-bold leading-none tabular-nums text-foreground">
              {cell.value}
            </div>
            <div className="mt-1 truncate text-xs text-foreground-muted">{cell.label}</div>
          </div>
        </div>
      ))}
    </SurfacePanel>
  );
}

/** Desktop student home view matching the desktop reference design. */
export function StudentHomeDesktopView({
  data,
  displayName,
  dateLabel,
  lessons,
  locale,
  refreshing,
  onRefresh,
}: {
  data: StudentDashboard;
  displayName: string;
  dateLabel: string;
  lessons: readonly StudentLesson[];
  locale: "ar-EG" | "en-EG";
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { t } = useTranslation("dashboards");
  const trackName = data.profile.track?.name;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{t("student.welcome", { name: displayName })}</EditorialHighlight>
          </Heading>
          <p className="mt-1 text-sm text-foreground-muted">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2.5">
          {trackName ? (
            <Badge
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground"
              tone="neutral"
            >
              {trackName}
            </Badge>
          ) : null}
          <Button
            className="rounded-xl border border-border bg-surface shadow-none"
            loading={refreshing}
            onClick={onRefresh}
            size="sm"
            variant="secondary"
          >
            {t("common.refresh")}
          </Button>
        </div>
      </header>

      <DesktopContinueHero items={data.continueWatching} locale={locale} />
      {data.stats ? <DesktopMetricStrip stats={data.stats} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <DesktopActiveLessonsPanel data={data} lessons={lessons} locale={locale} />
          <DesktopSubjectsAndTeachersPanel lessons={lessons} teachers={data.myTeachers} />
        </div>
        <DesktopSideColumn data={data} locale={locale} />
      </div>
    </div>
  );
}
