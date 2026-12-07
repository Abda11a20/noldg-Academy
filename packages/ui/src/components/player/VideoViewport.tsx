import type { KeyboardEvent, MouseEvent, RefObject, SyntheticEvent } from "react";
import { Text } from "../typography/Text";
import { Watermark } from "./Watermark";
import { SEEK_STEP_SECONDS } from "./player-constants";
import type { VideoPlayerLabels } from "./player-types";

function mediaTime(event: SyntheticEvent<HTMLVideoElement>) {
  return { currentTime: event.currentTarget.currentTime, duration: event.currentTarget.duration };
}

function resolveStartPosition(media: HTMLVideoElement, startPositionSeconds?: number): number {
  const start = startPositionSeconds ?? 0;
  return Number.isFinite(media.duration) && media.duration > 0
    ? Math.min(Math.max(start, 0), media.duration)
    : start;
}

function SkipFeedbackOverlay({
  direction,
  skipStepValue,
}: {
  direction: "back" | "forward";
  skipStepValue?: (seconds: number) => string;
}) {
  const stepText = skipStepValue ? skipStepValue(SEEK_STEP_SECONDS) : `${SEEK_STEP_SECONDS}s`;
  const text = direction === "back" ? `-${stepText}` : `+${stepText}`;
  const sideClass = direction === "back" ? "left-6" : "right-6";
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full bg-foreground/80 px-3 py-1.5 text-xs font-semibold text-surface shadow-sm ${sideClass}`}
    >
      {text}
    </div>
  );
}

interface VideoViewportProps {
  directSrc: string | undefined;
  hasFailed: boolean;
  labels: VideoPlayerLabels;
  mediaRef: RefObject<HTMLVideoElement | null>;
  rate: number;
  skipDirection: "back" | "forward" | null;
  startPositionSeconds: number | undefined;
  watermarkText: string;
  onClearFailed: () => void;
  onDoubleClick: (event: MouseEvent<HTMLVideoElement>) => void;
  onDurationChange: (duration: number) => void;
  onEnded: () => void;
  onError: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLVideoElement>) => void;
  onLoadedMetadata: (position: number, duration: number) => void;
  onPause: () => void;
  onPlay: () => void;
  onTimeUpdate: (position: number, duration: number) => void;
}

/** Renders the protected `<video>` viewport with skip-feedback, error overlay, and dynamic watermark. */
export function VideoViewport({
  directSrc,
  hasFailed,
  labels,
  mediaRef,
  rate,
  skipDirection,
  startPositionSeconds,
  watermarkText,
  onClearFailed,
  onDoubleClick,
  onDurationChange,
  onEnded,
  onError,
  onKeyDown,
  onLoadedMetadata,
  onPause,
  onPlay,
  onTimeUpdate,
}: VideoViewportProps) {
  return (
    <div className="relative">
      <video
        aria-label={labels.play}
        className="aspect-video w-full"
        controlsList="nodownload noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        draggable={false}
        onContextMenu={(event) => event.preventDefault()}
        onDoubleClick={onDoubleClick}
        onDurationChange={(event) => onDurationChange(event.currentTarget.duration)}
        onEnded={onEnded}
        onError={onError}
        onKeyDown={onKeyDown}
        onLoadedData={onClearFailed}
        onLoadedMetadata={(event) => {
          const media = event.currentTarget;
          media.currentTime = resolveStartPosition(media, startPositionSeconds);
          media.playbackRate = rate;
          onLoadedMetadata(media.currentTime, media.duration);
        }}
        onPause={onPause}
        onPlay={onPlay}
        onTimeUpdate={(event) => {
          const time = mediaTime(event);
          onTimeUpdate(time.currentTime, time.duration);
        }}
        playsInline
        ref={mediaRef}
        src={directSrc}
        tabIndex={0}
      >
        <track kind="captions" label={labels.play} srcLang="en" />
      </video>
      {skipDirection ? (
        <SkipFeedbackOverlay
          direction={skipDirection}
          {...(labels.skipStepValue ? { skipStepValue: labels.skipStepValue } : {})}
        />
      ) : null}
      {hasFailed ? (
        <div
          className="absolute inset-0 flex items-center justify-center bg-foreground/90 p-4 text-center"
          role="alert"
        >
          <Text className="text-surface">{labels.error ?? labels.unsupported}</Text>
        </div>
      ) : null}
      <Watermark text={watermarkText} />
    </div>
  );
}
