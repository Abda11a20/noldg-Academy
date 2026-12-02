import { useTranslation } from "react-i18next";
import type { BrowseLesson } from "@noldg/api/contracts/browse";
import { Badge, Text } from "@noldg/ui";
import { formatCairoDateTime } from "../../../shared/time/time";

interface LessonPreviewRowProps {
  lesson: BrowseLesson;
  locale: string;
}

/** Editorial hairline row showing server-provided availability and access for a lesson preview. */
export function LessonPreviewRow({ lesson, locale }: LessonPreviewRowProps) {
  const { t } = useTranslation("browse");
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3.5">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-display text-base font-bold text-foreground">{lesson.title}</p>
        <Text size="sm" tone="muted">
          {t("lessonWindow", {
            from: formatCairoDateTime(lesson.availableFrom, locale),
            until: formatCairoDateTime(lesson.availableUntil, locale),
          })}
        </Text>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge size="sm" tone={lesson.availability === "available" ? "success" : "neutral"}>
          {t(`availability.${lesson.availability}`)}
        </Badge>
        <Badge size="sm" tone="primary">
          {t(`access.${lesson.access}`)}
        </Badge>
      </div>
    </div>
  );
}
