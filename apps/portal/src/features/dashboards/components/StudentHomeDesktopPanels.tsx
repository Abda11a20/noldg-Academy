import { useTranslation } from "react-i18next";
import {
  Avatar,
  Badge,
  Button,
  Heading,
  Icon,
  Link,
  ProgressBar,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { formatNumber } from "../../../shared/i18n/formatting";
import {
  getStudentLessonPath,
  getStudentTeacherBrowsePath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

interface SubjectProgressRow {
  courseId: string;
  name: string;
  completed: number;
  total: number;
  percent: number;
}

function summarizeSubjectProgress(lessons: readonly StudentLesson[]): SubjectProgressRow[] {
  const map = new Map<string, { name: string; completed: number; total: number; sumPct: number }>();
  for (const lesson of lessons) {
    const entry = map.get(lesson.course.id) ?? {
      name: lesson.course.name,
      completed: 0,
      total: 0,
      sumPct: 0,
    };
    entry.total += 1;
    entry.sumPct += lesson.progress.watchedPercent;
    if (lesson.progress.thresholdReached) entry.completed += 1;
    map.set(lesson.course.id, entry);
  }
  return [...map.entries()].slice(0, 4).map(([courseId, value]) => ({
    courseId,
    name: value.name,
    completed: value.completed,
    total: value.total,
    percent: value.total > 0 ? Math.round(value.sumPct / value.total) : 0,
  }));
}

function teacherInitial(name: string): string {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim();
  return (cleaned || name).slice(0, 1);
}

interface ActiveLessonRow {
  lessonId: string;
  title: string;
  teacherName: string;
  windowEnd: string;
  ending: boolean;
}

function buildActiveLessonRows(
  data: StudentDashboard,
  lessons: readonly StudentLesson[],
): ActiveLessonRow[] {
  const fromDashboard: ActiveLessonRow[] = [...data.endingSoon, ...data.continueWatching]
    .filter(
      (item, index, arr) => arr.findIndex((other) => other.lessonId === item.lessonId) === index,
    )
    .map((item) => ({
      lessonId: item.lessonId,
      title: item.title,
      teacherName: item.teacherName,
      windowEnd: item.windowEnd,
      ending: item.availability === "ending_soon",
    }));
  if (fromDashboard.length > 0) return fromDashboard.slice(0, 4);
  return lessons
    .filter((lesson) => lesson.availability === "available")
    .slice(0, 4)
    .map((lesson) => ({
      lessonId: lesson.id,
      title: lesson.title,
      teacherName: lesson.teacher.name,
      windowEnd: lesson.availableUntil,
      ending: false,
    }));
}

/** Active lessons table card in the desktop student home primary column. */
export function DesktopActiveLessonsPanel({
  data,
  lessons,
  locale,
}: {
  data: StudentDashboard;
  lessons: readonly StudentLesson[];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  const rows = buildActiveLessonRows(data, lessons);

  return (
    <SurfacePanel className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} size="md">
          {t("student.desktop.scheduleTable.title")}
        </Heading>
        <Link className="text-xs font-medium" to={ROUTE_PATHS.studentLessons}>
          {t("common.viewAll")}
        </Link>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-5 text-center">
          <Text size="sm" tone="muted">
            {t("student.endingSoon.emptyBody")}
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {rows.map((lesson) => (
            <div
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              key={lesson.lessonId}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-foreground">
                  <Icon name="bookMarked" size="sm" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{lesson.title}</p>
                  <p className="truncate text-xs text-foreground-muted">
                    {`${lesson.teacherName} · ${formatCairoDateTime(lesson.windowEnd, locale)}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Badge size="sm" tone={lesson.ending ? "warning" : "neutral"}>
                  {t(
                    lesson.ending
                      ? "student.desktop.scheduleTable.statusEnding"
                      : "student.desktop.scheduleTable.statusActive",
                  )}
                </Badge>
                <Button
                  className="shadow-none"
                  size="sm"
                  to={getStudentLessonPath(lesson.lessonId)}
                  variant={lesson.ending ? "primary" : "secondary"}
                >
                  {t("student.desktop.scheduleTable.openCta")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SurfacePanel>
  );
}

/** Subject progress bars + enrolled teachers cards in the desktop student home primary column. */
export function DesktopSubjectsAndTeachersPanel({
  teachers,
  lessons,
}: {
  teachers: StudentDashboard["myTeachers"];
  lessons: readonly StudentLesson[];
}) {
  const { t } = useTranslation("dashboards");
  const subjects = summarizeSubjectProgress(lessons);

  return (
    <div className="space-y-6">
      {subjects.length > 0 ? (
        <SurfacePanel className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Heading level={2} size="md">
              {t("student.desktop.subjectProgressTitle")}
            </Heading>
            <Link className="text-xs font-medium" to={ROUTE_PATHS.studentLessons}>
              {t("student.desktop.subjectProgressDetails")}
            </Link>
          </div>
          <div className="space-y-4">
            {subjects.map((subject) => (
              <div
                className="grid grid-cols-[10rem_1fr_3rem] items-center gap-4"
                key={subject.courseId}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-foreground">
                    <Icon name="book" size="sm" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{subject.name}</p>
                    <p className="truncate text-xs text-foreground-muted">
                      {t("student.desktop.subjectLessonsCount", {
                        completed: formatNumber(subject.completed),
                        total: formatNumber(subject.total),
                      })}
                    </p>
                  </div>
                </div>
                <ProgressBar label={subject.name} value={subject.percent} />
                <span className="text-end font-display text-sm font-bold tabular-nums text-foreground">
                  {`${formatNumber(subject.percent)}%`}
                </span>
              </div>
            ))}
          </div>
        </SurfacePanel>
      ) : null}

      <SurfacePanel className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Heading level={2} size="md">
            {t("student.myTeachers.title")}
          </Heading>
          <Link className="text-xs font-medium" to={ROUTE_PATHS.studentTeachers}>
            {t("student.myTeachers.allLink")}
          </Link>
        </div>
        {teachers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-5 text-center">
            <Text size="sm" tone="muted">
              {t("student.myTeachers.emptyBody")}
            </Text>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {teachers.map((teacher) => (
              <Link
                className="flex items-center gap-3 rounded-xl border border-border bg-background/60 p-3 no-underline transition-colors hover:bg-surface-muted/70"
                key={teacher.id}
                to={getStudentTeacherBrowsePath(teacher.id)}
                tone="inherit"
              >
                <Avatar
                  initials={teacherInitial(teacher.name)}
                  label={teacher.name}
                  size="md"
                  {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-foreground">{teacher.name}</p>
                  <p className="truncate text-xs text-foreground-muted">
                    {teacher.newLessonsCount > 0
                      ? t("student.myTeachers.newLessons", { count: teacher.newLessonsCount })
                      : t("student.myTeachers.activeLabel")}
                  </p>
                </div>
                <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />
              </Link>
            ))}
          </div>
        )}
      </SurfacePanel>
    </div>
  );
}
