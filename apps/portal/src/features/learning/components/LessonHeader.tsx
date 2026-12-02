import { useTranslation } from "react-i18next";
import { Badge, Breadcrumbs, Heading, Text } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

function availabilityTone(availability: StudentLesson["availability"]) {
  if (availability === "available") return "warning" as const;
  if (availability === "upcoming") return "info" as const;
  return "neutral" as const;
}

/** Renders editorial lesson identity, teacher/course kicker, Cairo window, and availability pill. */
export function LessonHeader({ lesson, language }: { lesson: StudentLesson; language: string }) {
  const { t } = useTranslation("learning");
  return (
    <div className="space-y-4">
      <Breadcrumbs
        label={t("lesson.breadcrumbs")}
        items={[
          { label: t("myLessons.title"), to: ROUTE_PATHS.studentLessons },
          { label: lesson.title },
        ]}
      />
      <header className="space-y-2 border-b border-border-strong pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Text size="sm" tone="muted">
            {t("lesson.context", { teacher: lesson.teacher.name, course: lesson.course.name })}
          </Text>
          <Badge size="sm" tone={availabilityTone(lesson.availability)}>
            {t(`availability.${lesson.availability}`)}
          </Badge>
        </div>
        <Heading className="text-3xl sm:text-4xl" level={1} size="xl">
          {lesson.title}
        </Heading>
        <Text size="sm" tone="muted">
          {t("lesson.window", {
            from: formatCairoDateTime(lesson.availableFrom, language),
            to: formatCairoDateTime(lesson.availableUntil, language),
          })}
        </Text>
      </header>
    </div>
  );
}
