import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge, Button, Icon, Text, TextField } from "@noldg/ui";
import type { LessonChapter } from "@noldg/api/contracts/catalog";
import { formatChapterTime, parseChapterTime } from "../../../shared/media/chapter-time";

const MAX_CHAPTERS = 30;
const MIN_TITLE_LENGTH = 2;
const MAX_TITLE_LENGTH = 80;

export interface LessonChaptersSectionProps {
  chapters: readonly LessonChapter[];
  onChange: (next: LessonChapter[]) => void;
}

function sortChapters(chapters: readonly LessonChapter[]): LessonChapter[] {
  return [...chapters].sort((left, right) => left.startSeconds - right.startSeconds);
}

/** Lets teachers define optional ordered video chapters (timestamps + titles) in the lesson editor. */
export function LessonChaptersSection({ chapters, onChange }: LessonChaptersSectionProps) {
  const { t } = useTranslation("catalog");
  const [timeInput, setTimeInput] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [errorKey, setErrorKey] = useState<"chapterInvalidInput" | "chapterMaxLimit" | undefined>(
    undefined,
  );

  const handleAdd = () => {
    if (chapters.length >= MAX_CHAPTERS) {
      setErrorKey("chapterMaxLimit");
      return;
    }
    const startSeconds = parseChapterTime(timeInput);
    const trimmedTitle = titleInput.trim();
    const validTitle =
      trimmedTitle.length >= MIN_TITLE_LENGTH && trimmedTitle.length <= MAX_TITLE_LENGTH;
    const duplicateTime = chapters.some((item) => item.startSeconds === startSeconds);
    if (startSeconds === null || !validTitle || duplicateTime) {
      setErrorKey("chapterInvalidInput");
      return;
    }
    onChange(sortChapters([...chapters, { title: trimmedTitle, startSeconds }]));
    setTimeInput("");
    setTitleInput("");
    setErrorKey(undefined);
  };

  const handleRemove = (startSeconds: number) => {
    onChange(chapters.filter((item) => item.startSeconds !== startSeconds));
    setErrorKey(undefined);
  };

  return (
    <div className="space-y-4">
      <Text size="sm" tone="muted">
        {t("chaptersHint")}
      </Text>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
        <TextField
          dir="ltr"
          id="lesson-chapter-time"
          label={t("chapterTimeLabel")}
          onChange={(event) => setTimeInput(event.currentTarget.value)}
          placeholder={t("chapterTimePlaceholder")}
          value={timeInput}
        />
        <TextField
          id="lesson-chapter-title"
          label={t("chapterTitleLabel")}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => setTitleInput(event.currentTarget.value)}
          placeholder={t("chapterTitlePlaceholder")}
          value={titleInput}
        />
        <Button onClick={handleAdd} size="md" type="button" variant="secondary">
          <Icon name="plus" size="sm" />
          <span>{t("addChapter")}</span>
        </Button>
      </div>
      {errorKey ? (
        <Text role="alert" size="sm" tone="danger">
          {t(errorKey)}
        </Text>
      ) : null}
      {chapters.length > 0 ? (
        <div className="divide-y divide-border rounded-xl border border-border">
          {chapters.map((chapter) => (
            <div
              className="flex items-center justify-between gap-3 px-3 py-2.5"
              key={`${chapter.startSeconds}-${chapter.title}`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Badge size="sm" tone="neutral">
                  <span dir="ltr">{formatChapterTime(chapter.startSeconds)}</span>
                </Badge>
                <Text className="truncate font-medium" size="sm">
                  {chapter.title}
                </Text>
              </div>
              <Button
                aria-label={t("removeChapter", { title: chapter.title })}
                onClick={() => handleRemove(chapter.startSeconds)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Icon color="danger" name="trash" size="sm" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <Text size="sm" tone="muted">
          {t("chaptersEmpty")}
        </Text>
      )}
    </div>
  );
}
