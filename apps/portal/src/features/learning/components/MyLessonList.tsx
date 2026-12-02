import { useTranslation } from "react-i18next";
import { Badge, Icon, Link, SegmentedProgress, Text } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { getStudentLessonPath } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

function availabilityTone(availability: StudentLesson["availability"]) {
  if (availability === "available") return "warning" as const;
  if (availability === "upcoming") return "info" as const;
  return "neutral" as const;
}

function lessonStatusIcon(lesson: StudentLesson): "check" | "play" | "clock" | "lock" {
  if (lesson.progress.watchedPercent >= 80) return "check";
  if (lesson.availability === "available") return "play";
  if (lesson.availability === "upcoming") return "clock";
  return "lock";
}

/** Renders an editorial hairline list of student lessons with segmented progress ticks. */
export function MyLessonList({ items }: { items: readonly StudentLesson[] }) {
  const { t, i18n } = useTranslation("learning");
  return (
    <ul
      aria-label={t("myLessons.title")}
      className="divide-y divide-border border-t border-border-strong"
    >
      {items.map((lesson) => {
        const completedTicks = Math.min(10, Math.round(lesson.progress.watchedPercent / 10));
        return (
          <li className="py-4" key={lesson.id}>
            <div className="flex items-start gap-3">
              <Icon
                className="mt-1 shrink-0"
                color={lesson.availability === "available" ? "primary" : "muted"}
                name={lessonStatusIcon(lesson)}
                size="sm"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <Link
                      className="block font-display text-lg font-bold text-foreground no-underline hover:text-link"
                      to={getStudentLessonPath(lesson.id)}
                    >
                      {lesson.title}
                    </Link>
                    <Text size="sm" tone="muted">
                      {t("myLessons.lessonContext", {
                        teacher: lesson.teacher.name,
                        course: lesson.course.name,
                      })}
                    </Text>
                    <Text size="sm" tone="muted">
                      {t("myLessons.lessonWindow", {
                        from: formatCairoDateTime(lesson.availableFrom, i18n.language),
                        to: formatCairoDateTime(lesson.availableUntil, i18n.language),
                      })}
                    </Text>
                  </div>
                  <Badge size="sm" tone={availabilityTone(lesson.availability)}>
                    {t(`availability.${lesson.availability}`)}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <div className="flex-1">
                    <SegmentedProgress
                      completed={completedTicks}
                      label={t("myLessons.progress", { title: lesson.title })}
                      showCurrent={completedTicks < 10 && lesson.availability === "available"}
                      total={10}
                    />
                  </div>
                  <span className="shrink-0 font-display text-sm font-bold text-foreground">
                    {t("myLessons.progressValue", { value: lesson.progress.watchedPercent })}
                  </span>
                </div>
                <Text size="sm" tone="muted">
                  {t(`myLessons.action.${lesson.availability}`)}
                </Text>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
