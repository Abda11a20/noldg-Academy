import { useTranslation } from "react-i18next";
import { Button, Icon, ProgressBar } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import type { usePlaybackSession } from "../hooks/usePlaybackSession";
import { LessonVideo } from "./LessonVideo";
import { PlaybackStatusNotice } from "./PlaybackStatusNotice";

type PlaybackController = ReturnType<typeof usePlaybackSession>;

/** Renders the editorial dark video launch stage, active player, and server progress bar. */
export function LessonPlaybackSection({
  lesson,
  playback,
  progress,
}: {
  lesson: StudentLesson;
  playback: PlaybackController;
  progress?: number;
}) {
  const { t } = useTranslation("learning");
  const session = playback.session;
  const canStart = lesson.availability === "available" && lesson.access !== "not_owned";
  const hasPlayer = canStart && session !== null;
  return (
    <div className="space-y-4">
      <PlaybackStatusNotice start={playback.start} status={playback.status} />
      {canStart && !session && playback.status !== "replaced" ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-sm bg-primary px-6 py-12 text-center text-primary-foreground sm:py-16">
          <span className="inline-flex size-16 items-center justify-center rounded-full border border-primary-foreground/80">
            <Icon name="play" size="lg" />
          </span>
          <Button
            className="border-primary-foreground bg-accent text-accent-foreground shadow-none hover:opacity-90"
            disabled={playback.status === "starting"}
            loading={playback.status === "starting"}
            onClick={() => void playback.start()}
            size="lg"
            variant="primary"
          >
            {t("player.start")}
          </Button>
        </div>
      ) : null}
      {hasPlayer && session ? (
        <LessonVideo lesson={lesson} playback={playback} session={session} />
      ) : null}
      {typeof progress === "number" ? (
        <ProgressBar label={t("myLessons.progress", { title: lesson.title })} value={progress} />
      ) : null}
    </div>
  );
}
