import { useTranslation } from "react-i18next";
import { Heading, Link, ProgressBar, SurfacePanel, Text } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getStudentLessonPath } from "../../../shared/navigation/routes";

/** Left-column course syllabus + course completion progress cards on Desktop Lesson Player. */
export function LessonDesktopSidebar({
  currentLesson,
  courseLessons,
}: {
  currentLesson: StudentLesson;
  courseLessons: readonly StudentLesson[];
}) {
  const { t } = useTranslation("learning");
  const list = courseLessons.length > 0 ? courseLessons : [currentLesson];
  const completedCount = list.filter(
    (item) => item.progress.thresholdReached || item.progress.watchedPercent >= 80,
  ).length;
  const averagePercent = Math.round(
    list.reduce((sum, item) => sum + item.progress.watchedPercent, 0) / Math.max(1, list.length),
  );

  return (
    <div className="space-y-5">
      <SurfacePanel className="space-y-3">
        <Heading level={2} size="md">
          {t("lesson.courseLessonsTitle")}
        </Heading>
        <div className="space-y-1.5">
          {list.map((item, idx) => {
            const isCurrent = item.id === currentLesson.id;
            const isCompleted =
              item.progress.thresholdReached || item.progress.watchedPercent >= 80;
            const badgeClass = isCurrent
              ? "bg-accent text-accent-foreground"
              : isCompleted
                ? "bg-primary text-primary-foreground"
                : "bg-surface-muted text-foreground-muted";
            return (
              <Link
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm no-underline transition-colors ${
                  isCurrent
                    ? "border-s-4 border-accent bg-surface-muted font-bold text-foreground"
                    : "text-foreground-muted hover:bg-surface-muted/60 hover:text-foreground"
                }`}
                key={item.id}
                to={getStudentLessonPath(item.id)}
                tone="inherit"
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${badgeClass}`}
                >
                  {formatNumber(idx + 1)}
                </span>
                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                <span className="shrink-0 text-xs tabular-nums">
                  {t("myLessons.progressValue", { value: item.progress.watchedPercent })}
                </span>
              </Link>
            );
          })}
        </div>
      </SurfacePanel>

      <SurfacePanel className="space-y-3">
        <Heading level={2} size="md">
          {t("lesson.courseProgressTitle")}
        </Heading>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <ProgressBar label={t("lesson.courseProgressTitle")} value={averagePercent} />
          </div>
          <span className="font-display text-sm font-bold tabular-nums text-foreground">
            {t("myLessons.progressValue", { value: averagePercent })}
          </span>
        </div>
        <Text size="sm" tone="muted">
          {t("lesson.courseProgressDetail", {
            completed: formatNumber(completedCount),
            total: formatNumber(list.length),
          })}
        </Text>
      </SurfacePanel>
    </div>
  );
}
