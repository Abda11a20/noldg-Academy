import { useState, type ReactNode } from "react";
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
} from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getStudentLessonPath } from "../../../shared/navigation/routes";
import { groupLessonsByCourse, type CourseLessonGroup } from "../utils/lesson-grouping";
import { MyLessonsDesktopSidebar } from "./MyLessonsDesktopSidebar";

function availabilityTone(availability: StudentLesson["availability"]) {
  if (availability === "available") return "warning" as const;
  if (availability === "upcoming") return "info" as const;
  return "neutral" as const;
}

function getLessonStatusMeta(lesson: StudentLesson) {
  const isCompleted = lesson.progress.thresholdReached || lesson.progress.watchedPercent >= 80;
  const isAvailable = lesson.availability === "available";
  const inProgress = isAvailable && !isCompleted && lesson.progress.watchedPercent > 0;
  if (isCompleted) {
    return {
      inProgress,
      circleClass: "bg-primary text-primary-foreground",
      icon: "check" as const,
      ctaMode: "replay" as const,
    };
  }
  if (isAvailable) {
    return {
      inProgress,
      circleClass: "bg-accent text-accent-foreground",
      icon: "play" as const,
      ctaMode: inProgress ? ("resume" as const) : ("action" as const),
    };
  }
  return {
    inProgress: false,
    circleClass: "border border-border bg-surface-muted text-foreground-muted",
    icon: lesson.availability === "upcoming" ? ("clock" as const) : ("lock" as const),
    ctaMode: "action" as const,
  };
}

function DesktopLessonRow({ lesson, index }: { lesson: StudentLesson; index: number }) {
  const { t } = useTranslation("learning");
  const meta = getLessonStatusMeta(lesson);
  const tags = [
    t("myLessons.videoTag"),
    ...(lesson.attachments.length > 0 ? [t("myLessons.handoutTag")] : []),
    ...(lesson.quiz.id ? [t("myLessons.quizTag")] : []),
  ];
  const ctaLabel =
    meta.ctaMode === "replay"
      ? t("myLessons.replayCta")
      : meta.ctaMode === "resume"
        ? t("myLessons.resumeCta")
        : t(`myLessons.action.${lesson.availability}`);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors ${
        meta.inProgress ? "bg-surface-muted/70" : "hover:bg-surface-muted/40"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta.circleClass}`}
        >
          <Icon name={meta.icon} size="sm" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <Link
            className="flex min-w-0 items-baseline gap-1.5 font-display text-base font-bold text-foreground no-underline hover:text-link"
            to={getStudentLessonPath(lesson.id)}
          >
            <span className="shrink-0 tabular-nums text-foreground-muted">
              {`${formatNumber(index + 1)}.`}
            </span>
            <span className="truncate">{lesson.title}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-muted">
            <span>{tags.join(" + ")}</span>
            <Badge size="sm" tone={availabilityTone(lesson.availability)}>
              {t(`availability.${lesson.availability}`)}
            </Badge>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:w-56">
        <div className="flex-1">
          <ProgressBar
            label={t("myLessons.progress", { title: lesson.title })}
            value={lesson.progress.watchedPercent}
          />
        </div>
        <span className="w-10 text-end text-xs font-bold tabular-nums text-foreground">
          {t("myLessons.progressValue", { value: lesson.progress.watchedPercent })}
        </span>
      </div>

      <Button
        className={meta.inProgress ? "" : "shadow-none"}
        size="sm"
        to={getStudentLessonPath(lesson.id)}
        variant={meta.inProgress ? "primary" : "secondary"}
      >
        {ctaLabel}
      </Button>
    </div>
  );
}

function DesktopCourseCard({ group }: { group: CourseLessonGroup }) {
  const { t } = useTranslation("learning");
  const allCompleted = group.lessons.length > 0 && group.completedCount === group.lessons.length;

  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Heading level={2} size="md">
            {group.courseName}
          </Heading>
          <Badge
            className={allCompleted ? "bg-accent text-accent-foreground border-accent" : ""}
            size="sm"
            tone={allCompleted ? "warning" : "neutral"}
          >
            {allCompleted
              ? t("myLessons.completedBadge")
              : t("myLessons.lessonsCount", { count: group.lessons.length })}
          </Badge>
        </div>
        <Text size="sm" tone="muted">
          {t("myLessons.completedOfTotal", {
            completed: formatNumber(group.completedCount),
            total: formatNumber(group.lessons.length),
          })}
        </Text>
      </div>
      <div className="divide-y divide-border">
        {group.lessons.map((lesson, idx) => (
          <DesktopLessonRow index={idx} key={lesson.id} lesson={lesson} />
        ))}
      </div>
    </SurfacePanel>
  );
}

function summarizeVisibleLessons(groups: readonly CourseLessonGroup[], selectedCourseId: string) {
  const activeCourseId =
    selectedCourseId === "all" || groups.some((g) => g.courseId === selectedCourseId)
      ? selectedCourseId
      : "all";
  const visibleGroups =
    activeCourseId === "all" ? groups : groups.filter((g) => g.courseId === activeCourseId);
  const visibleLessons = visibleGroups.flatMap((g) => g.lessons);
  const resumeTarget =
    visibleLessons.find(
      (item) => item.availability === "available" && !item.progress.thresholdReached,
    ) ?? visibleLessons[0];
  const overallPercent =
    visibleLessons.length > 0
      ? Math.round(
          visibleLessons.reduce((sum, item) => sum + item.progress.watchedPercent, 0) /
            visibleLessons.length,
        )
      : 0;
  return { activeCourseId, visibleGroups, visibleLessons, resumeTarget, overallPercent };
}

/** Desktop My Lessons layout matching `تصميمات المنصه/حساب الطالب/نسخه الديسكتوب/photo_2026-12-06_11-13-05.jpg`. */
export function MyLessonsDesktopView({
  items,
  filterBar,
}: {
  items: readonly StudentLesson[];
  filterBar?: ReactNode;
}) {
  const { t } = useTranslation("learning");
  const groups = groupLessonsByCourse(items);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");
  const { activeCourseId, visibleGroups, visibleLessons, resumeTarget, overallPercent } =
    summarizeVisibleLessons(groups, selectedCourseId);
  const focusGroup = visibleGroups[0];
  const headingTitle =
    activeCourseId !== "all" && focusGroup ? focusGroup.courseName : t("myLessons.title");

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{headingTitle}</EditorialHighlight>
          </Heading>
          {focusGroup ? (
            <Text size="sm" tone="muted">
              {`${focusGroup.teacherName} · ${t("myLessons.lessonsCount", { count: visibleLessons.length })}`}
            </Text>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-accent-foreground border-accent"
            tone="warning"
          >
            {t("myLessons.completedPercent", { percent: formatNumber(overallPercent) })}
          </Badge>
          {resumeTarget ? (
            <Button size="sm" to={getStudentLessonPath(resumeTarget.id)}>
              <Icon name="play" size="sm" />
              <span>{t("myLessons.resumeLesson")}</span>
            </Button>
          ) : null}
        </div>
      </header>

      {filterBar || groups.length > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {groups.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                className="rounded-full shadow-none"
                onClick={() => setSelectedCourseId("all")}
                size="sm"
                variant={activeCourseId === "all" ? "primary" : "secondary"}
              >
                {t("myLessons.allCourses")}
              </Button>
              {groups.map((group) => (
                <Button
                  className="rounded-full shadow-none"
                  key={group.courseId}
                  onClick={() => setSelectedCourseId(group.courseId)}
                  size="sm"
                  variant={activeCourseId === group.courseId ? "primary" : "secondary"}
                >
                  {group.courseName}
                </Button>
              ))}
            </div>
          ) : null}
          {filterBar}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-5">
          {visibleGroups.map((group) => (
            <DesktopCourseCard group={group} key={group.courseId} />
          ))}
        </div>
        {focusGroup ? (
          <MyLessonsDesktopSidebar group={focusGroup} lessons={visibleLessons} />
        ) : null}
      </div>
    </div>
  );
}
