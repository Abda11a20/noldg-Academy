import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Icon, ProgressBar, type VideoSeekRequest } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import type { usePlaybackSession } from "../hooks/usePlaybackSession";
import { LessonChaptersList } from "./LessonChaptersList";
import { LessonVideo } from "./LessonVideo";
import { PlaybackStatusNotice } from "./PlaybackStatusNotice";

type PlaybackController = ReturnType<typeof usePlaybackSession>;

function findActiveChapterStart(
  chapters: readonly { startSeconds: number }[],
  positionSeconds: number,
): number | undefined {
  let active: number | undefined;
  for (const chapter of chapters) {
    if (chapter.startSeconds <= positionSeconds) active = chapter.startSeconds;
  }
  return active;
}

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

function PlaybackStage({
  canStart,
  edgeToEdge,
  lesson,
  playback,
  seekRequest,
  onPositionSample,
}: {
  canStart: boolean;
  edgeToEdge: boolean;
  lesson: StudentLesson;
  playback: PlaybackController;
  seekRequest?: VideoSeekRequest;
  onPositionSample: (positionSeconds: number) => void;
}) {
  if (!canStart) return null;
  if (playback.session) {
    return (
      <div className={edgeToEdge ? "-mx-5 -mt-4 overflow-hidden" : "overflow-hidden rounded-2xl"}>
        <LessonVideo
          lesson={lesson}
          onPositionSample={onPositionSample}
          playback={playback}
          {...(seekRequest ? { seekRequest } : {})}
          session={playback.session}
        />
      </div>
    );
  }
  if (playback.status === "replaced") return null;
  return (
    <VideoLaunchStage
      edgeToEdge={edgeToEdge}
      onStart={() => void playback.start()}
      starting={playback.status === "starting"}
    />
  );
}

/** Renders the protected dark video launch stage, active player, interactive chapter jumps, and server progress bar. */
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
  const [seekRequest, setSeekRequest] = useState<VideoSeekRequest | undefined>(undefined);
  const [livePosition, setLivePosition] = useState<number>(lesson.progress.lastPositionSeconds);
  const canStart = lesson.availability === "available" && lesson.access !== "not_owned";
  const chapters = lesson.chapters ?? [];
  const activeStartSeconds = findActiveChapterStart(chapters, livePosition);

  const handleSelectChapter = (startSeconds: number) => {
    setLivePosition(startSeconds);
    setSeekRequest((prev) => ({ positionSeconds: startSeconds, token: (prev?.token ?? 0) + 1 }));
    if (canStart && !playback.session && playback.status !== "starting") {
      void playback.start();
    }
  };

  return (
    <div className="space-y-4">
      <PlaybackStatusNotice start={playback.start} status={playback.status} />
      <PlaybackStage
        canStart={canStart}
        edgeToEdge={edgeToEdge}
        lesson={lesson}
        onPositionSample={setLivePosition}
        playback={playback}
        {...(seekRequest ? { seekRequest } : {})}
      />
      {typeof progress === "number" ? (
        <ProgressBar label={t("myLessons.progress", { title: lesson.title })} value={progress} />
      ) : null}
      {chapters.length > 0 ? (
        <LessonChaptersList
          {...(activeStartSeconds !== undefined ? { activeStartSeconds } : {})}
          chapters={chapters}
          onSelectChapter={handleSelectChapter}
        />
      ) : null}
    </div>
  );
}
