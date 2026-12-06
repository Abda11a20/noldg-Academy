import { useTranslation } from "react-i18next";
import { Button, Icon, ProgressBar } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import type { usePlaybackSession } from "../hooks/usePlaybackSession";
import { LessonVideo } from "./LessonVideo";
import { PlaybackStatusNotice } from "./PlaybackStatusNotice";

type PlaybackController = ReturnType<typeof usePlaybackSession>;

function VideoLaunchStage({
  edgeToEdge,
  starting,
  onStart,
}: {
  edgeToEdge: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  const { t } = useTranslation("learning");
  const stageShape = edgeToEdge ? "-mx-5 -mt-4 rounded-none py-14" : "rounded-2xl py-16 sm:py-24";
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 bg-primary px-6 text-center text-primary-foreground ${stageShape}`}
    >
      <span className="inline-flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm">
        <Icon name="play" size="lg" />
      </span>
      <span className="inline-flex overflow-hidden rounded-xl bg-background shadow-sm">
        <Button disabled={starting} loading={starting} onClick={onStart} size="lg" variant="ghost">
          {t("player.start")}
        </Button>
      </span>
    </div>
  );
}

/** Renders the protected dark video launch stage, active player, and server progress bar. */
export function LessonPlaybackSection({
  lesson,
  playback,
  progress,
  edgeToEdge = false,
}: {
  lesson: StudentLesson;
  playback: PlaybackController;
  progress?: number;
  edgeToEdge?: boolean;
}) {
  const { t } = useTranslation("learning");
  const session = playback.session;
  const canStart = lesson.availability === "available" && lesson.access !== "not_owned";
  const showLaunch = canStart && !session && playback.status !== "replaced";

  return (
    <div className="space-y-4">
      <PlaybackStatusNotice start={playback.start} status={playback.status} />
      {showLaunch ? (
        <VideoLaunchStage
          edgeToEdge={edgeToEdge}
          onStart={() => void playback.start()}
          starting={playback.status === "starting"}
        />
      ) : null}
      {canStart && session ? (
        <div className={edgeToEdge ? "-mx-5 -mt-4 overflow-hidden" : "overflow-hidden rounded-2xl"}>
          <LessonVideo lesson={lesson} playback={playback} session={session} />
        </div>
      ) : null}
      {typeof progress === "number" ? (
        <ProgressBar label={t("myLessons.progress", { title: lesson.title })} value={progress} />
      ) : null}
    </div>
  );
}
