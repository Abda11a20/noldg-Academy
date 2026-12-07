import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Alert, Text, VideoPlayer, type VideoPlayerLabels, type VideoSeekRequest } from "@noldg/ui";
import {
  readPlaybackRatePreference,
  writePlaybackRatePreference,
} from "@noldg/api/auth/preferences-store";
import { capabilities } from "@noldg/api/config/capabilities";
import type { PlaybackSession, StudentLesson } from "@noldg/api/contracts/learning";
import {
  setVideoFullscreenOrientation,
  setVideoProtectionMode,
} from "../../../shared/platform/native";
import type { usePlaybackSession } from "../hooks/usePlaybackSession";

type PlaybackController = ReturnType<typeof usePlaybackSession>;

function buildVideoPlayerLabels(t: TFunction<["learning", "common"]>): VideoPlayerLabels {
  const controls = t("player.controls", { returnObjects: true }) as Record<string, string>;
  const label = (key: string) => controls[key] ?? "";
  return {
    play: label("play"),
    pause: label("pause"),
    seek: label("seek"),
    volume: label("volume"),
    mute: label("mute"),
    unmute: label("unmute"),
    fullscreen: label("fullscreen"),
    speed: label("speed"),
    unsupported: label("unsupported"),
    rewind: label("rewind"),
    forward: label("forward"),
    quality: label("quality"),
    qualityAuto: label("qualityAuto"),
    qualityValue: (height) => t("player.controls.qualityValue", { height }),
    skipStepValue: (seconds) => t("player.controls.skipStepValue", { seconds }),
    error: t("player.failedTitle"),
    timeValue: (current, duration) => t("common:playerTime", { current, duration }),
    rateValue: (rate) => t("player.rateValue", { rate }),
  };
}

/** Renders an active protected video source with HLS qualities, ±10s skip controls, chapters, watermark, and native guards. */
export function LessonVideo({
  lesson,
  playback,
  session,
  seekRequest,
  onPositionSample,
}: {
  lesson: StudentLesson;
  playback: PlaybackController;
  session: PlaybackSession;
  seekRequest?: VideoSeekRequest;
  onPositionSample?: (positionSeconds: number) => void;
}) {
  const { t } = useTranslation(["learning", "common"]);

  useEffect(() => {
    void setVideoProtectionMode(true);
    return () => {
      void setVideoFullscreenOrientation(false);
      void setVideoProtectionMode(false);
    };
  }, []);

  const showDownloadWarning =
    capabilities.deliveryIsDownloadable && session.source.method !== "hls";

  return (
    <>
      {showDownloadWarning ? (
        <Alert tone="warning" title={t("player.downloadableWarning")}>
          <Text>{t("player.downloadableDescription")}</Text>
        </Alert>
      ) : null}
      <VideoPlayer
        chapters={lesson.chapters ?? []}
        id={`lesson-player-${lesson.id}`}
        initialRate={readPlaybackRatePreference()}
        labels={buildVideoPlayerLabels(t)}
        onEnded={playback.onEnded}
        onFullscreenChange={(isFullscreen) => {
          void setVideoFullscreenOrientation(isFullscreen);
        }}
        onPause={playback.onPause}
        onPlay={playback.onPlay}
        onRateChange={(nextRate) => {
          writePlaybackRatePreference(nextRate);
          playback.updateRate(nextRate);
        }}
        onSeek={(positionSeconds) => {
          onPositionSample?.(positionSeconds);
          playback.updatePosition(positionSeconds);
        }}
        onTimeUpdate={(positionSeconds) => {
          onPositionSample?.(positionSeconds);
          playback.updatePosition(positionSeconds);
        }}
        {...(seekRequest ? { seekRequest } : {})}
        source={{ method: session.source.method, url: session.source.url }}
        startPositionSeconds={session.startPositionSeconds}
        watermarkText={session.watermark.text}
      />
    </>
  );
}
