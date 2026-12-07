import { useTranslation } from "react-i18next";
import { Badge, EditorialRow, Heading, Icon, SurfacePanel, Text } from "@noldg/ui";
import type { VideoChapter } from "@noldg/ui";
import { formatChapterTime } from "../../../shared/media/chapter-time";

export interface LessonChaptersListProps {
  chapters: readonly VideoChapter[];
  activeStartSeconds?: number;
  onSelectChapter: (startSeconds: number) => void;
}

/** Displays ordered video chapters so students can jump directly to any topic timestamp. */
export function LessonChaptersList({
  chapters,
  activeStartSeconds,
  onSelectChapter,
}: LessonChaptersListProps) {
  const { t } = useTranslation("learning");
  if (chapters.length === 0) return null;

  return (
    <SurfacePanel className="space-y-2.5">
      <div className="space-y-0.5">
        <Heading level={2} size="sm">
          {t("lesson.chaptersTitle")}
        </Heading>
        <Text className="text-xs" size="sm" tone="muted">
          {t("lesson.chaptersJumpHint")}
        </Text>
      </div>
      <div className="divide-y divide-border">
        {chapters.map((chapter) => {
          const isActive = activeStartSeconds === chapter.startSeconds;
          return (
            <EditorialRow
              key={`${chapter.startSeconds}-${chapter.title}`}
              leading={
                <Badge size="sm" tone={isActive ? "success" : "neutral"}>
                  <span dir="ltr">{formatChapterTime(chapter.startSeconds)}</span>
                </Badge>
              }
              onClick={() => onSelectChapter(chapter.startSeconds)}
              title={chapter.title}
              trailing={<Icon color={isActive ? "primary" : "muted"} name="play" size="sm" />}
            />
          );
        })}
      </div>
    </SurfacePanel>
  );
}
