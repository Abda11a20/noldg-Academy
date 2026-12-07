import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Text } from "../typography/Text";
import { PlayerControls } from "./PlayerControls";
import { VideoViewport } from "./VideoViewport";
import { SEEK_STEP_SECONDS } from "./player-constants";
import type { VideoChapter, VideoPlayerProps } from "./player-types";
import { useHlsSource } from "./useHlsSource";

export { PLAYBACK_RATES } from "./player-constants";
export type {
  VideoChapter,
  VideoPlayerLabels,
  VideoPlayerProps,
  VideoSeekRequest,
} from "./player-types";

const SKIP_FEEDBACK_MS = 650;

interface VideoKeyActions {
  togglePlayback: () => void;
  rewind: () => void;
  forward: () => void;
  toggleMute: () => void;
  toggleFullscreen: () => void;
}

function isSupportedPlaybackMethod(method: string): boolean {
  return method === "file" || method === "hls";
}

function findActiveChapterTitle(
  chapters: readonly VideoChapter[] | undefined,
  positionSeconds: number,
): string | undefined {
  if (!chapters || chapters.length === 0) return undefined;
  let active: VideoChapter | undefined;
  for (const chapter of chapters) {
    if (chapter.startSeconds <= positionSeconds) active = chapter;
  }
  return active?.title;
}

function handleVideoKeyDown(event: KeyboardEvent<HTMLVideoElement>, actions: VideoKeyActions) {
  const keys: Record<string, () => void> = {
    " ": actions.togglePlayback,
    Space: actions.togglePlayback,
    k: actions.togglePlayback,
    K: actions.togglePlayback,
    ArrowLeft: actions.rewind,
    ArrowRight: actions.forward,
    m: actions.toggleMute,
    M: actions.toggleMute,
    f: actions.toggleFullscreen,
    F: actions.toggleFullscreen,
  };
  const action = keys[event.key];
  if (action) {
    event.preventDefault();
    action();
  }
}

function useFullscreenListener(onFullscreenChange?: (isFullscreen: boolean) => void) {
  useEffect(() => {
    if (!onFullscreenChange) return;
    const handleChange = () => onFullscreenChange(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, [onFullscreenChange]);
}

function useSkipFeedback() {
  const [feedback, setFeedback] = useState<{ direction: "back" | "forward"; token: number } | null>(
    null,
  );
  const timerRef = useRef<number | undefined>(undefined);

  const flash = useCallback((direction: "back" | "forward") => {
    if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    setFeedback({ direction, token: Date.now() });
    timerRef.current = window.setTimeout(() => {
      setFeedback(null);
      timerRef.current = undefined;
    }, SKIP_FEEDBACK_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  return { feedback, flash };
}

/** Renders the protected video player (`file` & adaptive `hls`) with quality selection, ±10s skip controls, chapters, and watermark. */
export function VideoPlayer(props: VideoPlayerProps) {
  const { onError, onSeek, seekRequest, source } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [position, setPosition] = useState(props.startPositionSeconds ?? 0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(props.initialRate ?? 1);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const skipFeedback = useSkipFeedback();
  useFullscreenListener(props.onFullscreenChange);

  const handleFatalError = useCallback(() => {
    setFailedUrl(source.url);
    onError?.();
  }, [source.url, onError]);

  const hls = useHlsSource({
    mediaRef,
    source,
    ...(props.hlsLoader ? { hlsLoader: props.hlsLoader } : {}),
    onFatalError: handleFatalError,
  });

  const seek = useCallback(
    (next: number) => {
      const media = mediaRef.current as HTMLVideoElement;
      media.currentTime = Math.max(0, Math.min(next, media.duration || next));
      setPosition(media.currentTime);
      onSeek?.(media.currentTime);
    },
    [onSeek],
  );

  useEffect(() => {
    if (!seekRequest || !mediaRef.current) return;
    seek(seekRequest.positionSeconds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seekRequest?.token]);

  const skipBy = (deltaSeconds: number) => {
    seek(position + deltaSeconds);
    skipFeedback.flash(deltaSeconds < 0 ? "back" : "forward");
  };
  const togglePlayback = () => {
    const media = mediaRef.current as HTMLVideoElement;
    if (media.paused) void Promise.resolve(media.play()).catch(() => undefined);
    else media.pause();
  };
  const toggleFullscreen = () => {
    const action = document.fullscreenElement
      ? document.exitFullscreen()
      : rootRef.current?.requestFullscreen();
    void Promise.resolve(action).catch(() => undefined);
  };
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    (mediaRef.current as HTMLVideoElement).muted = next;
  };
  const setVolumeValue = (next: number) => {
    setVolume(next);
    (mediaRef.current as HTMLVideoElement).volume = next;
  };
  const setPlaybackRate = (next: number) => {
    setRate(next);
    (mediaRef.current as HTMLVideoElement).playbackRate = next;
    props.onRateChange?.(next);
  };
  const onVideoDoubleClick = (event: MouseEvent<HTMLVideoElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const isRightHalf = rect.width > 0 && event.clientX - rect.left >= rect.width / 2;
    skipBy(isRightHalf ? SEEK_STEP_SECONDS : -SEEK_STEP_SECONDS);
  };

  if (!isSupportedPlaybackMethod(source.method)) {
    return <Text role="status">{props.labels.unsupported}</Text>;
  }

  return (
    <div
      className="relative select-none overflow-hidden rounded-sm border border-border-strong bg-foreground text-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      ref={rootRef}
    >
      <VideoViewport
        directSrc={hls.directSrc}
        hasFailed={failedUrl === source.url}
        labels={props.labels}
        mediaRef={mediaRef}
        onClearFailed={() => setFailedUrl(null)}
        onDoubleClick={onVideoDoubleClick}
        onDurationChange={setDuration}
        onEnded={() => {
          setPlaying(false);
          props.onEnded?.();
        }}
        onError={handleFatalError}
        onKeyDown={(event) =>
          handleVideoKeyDown(event, {
            togglePlayback,
            rewind: () => skipBy(-SEEK_STEP_SECONDS),
            forward: () => skipBy(SEEK_STEP_SECONDS),
            toggleMute,
            toggleFullscreen,
          })
        }
        onLoadedMetadata={(nextPosition, nextDuration) => {
          setDuration(nextDuration);
          setPosition(nextPosition);
        }}
        onPause={() => {
          setPlaying(false);
          props.onPause?.();
        }}
        onPlay={() => {
          setPlaying(true);
          props.onPlay?.();
        }}
        onTimeUpdate={(nextPosition, nextDuration) => {
          setPosition(nextPosition);
          setDuration(nextDuration);
          props.onTimeUpdate?.(nextPosition);
        }}
        rate={rate}
        skipDirection={skipFeedback.feedback?.direction ?? null}
        startPositionSeconds={props.startPositionSeconds}
        watermarkText={props.watermarkText ?? ""}
      />
      <PlayerControls
        activeChapterTitle={findActiveChapterTitle(props.chapters, position)}
        chapters={props.chapters ?? []}
        duration={duration}
        id={props.id}
        labels={props.labels}
        muted={muted}
        onForward={() => skipBy(SEEK_STEP_SECONDS)}
        onFullscreen={toggleFullscreen}
        onRateChange={setPlaybackRate}
        onRewind={() => skipBy(-SEEK_STEP_SECONDS)}
        onSeek={seek}
        onSelectQuality={hls.selectQuality}
        onToggleMute={toggleMute}
        onTogglePlayback={togglePlayback}
        onVolumeChange={setVolumeValue}
        playing={playing}
        position={position}
        qualities={hls.qualities}
        rate={rate}
        selectedQuality={hls.selectedQuality}
        volume={volume}
      />
    </div>
  );
}
