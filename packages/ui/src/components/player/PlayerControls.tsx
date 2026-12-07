import { Button } from "../button/Button";
import { Icon } from "../icon/Icon";
import { Select } from "../forms/Select";
import { Text } from "../typography/Text";
import type { VideoChapter, VideoPlayerLabels, VideoQualityOption } from "./player-types";
import { PLAYBACK_RATES } from "./player-constants";
import { SeekBar } from "./SeekBar";

export interface PlayerControlsProps {
  id: string;
  labels: VideoPlayerLabels;
  playing: boolean;
  muted: boolean;
  volume: number;
  position: number;
  duration: number;
  rate: number;
  chapters: readonly VideoChapter[];
  activeChapterTitle?: string | undefined;
  qualities: readonly VideoQualityOption[];
  selectedQuality: string;
  onSelectQuality: (value: string) => void;
  onTogglePlayback: () => void;
  onRewind: () => void;
  onForward: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onSeek: (positionSeconds: number) => void;
  onRateChange: (rate: number) => void;
  onFullscreen: () => void;
}

function QualitySelect({
  id,
  labels,
  qualities,
  selectedQuality,
  onSelectQuality,
}: {
  id: string;
  labels: VideoPlayerLabels;
  qualities: readonly VideoQualityOption[];
  selectedQuality: string;
  onSelectQuality: (value: string) => void;
}) {
  const autoLabel = labels.qualityAuto ?? "Auto";
  const formatQuality = labels.qualityValue ?? ((height: number) => `${height}p`);
  const options = [
    { value: "auto", label: autoLabel },
    ...qualities.map((item) => ({ value: item.value, label: formatQuality(item.height) })),
  ];
  const currentOption = options.find((item) => item.value === selectedQuality) as {
    value: string;
    label: string;
  };
  return (
    <Select
      id={`${id}-quality`}
      label={labels.quality ?? autoLabel}
      onValueChange={onSelectQuality}
      options={options}
      placeholder={currentOption.label}
      value={selectedQuality}
    />
  );
}

/** Renders the accessible controls for VideoPlayer including skip ±10s, quality levels, speed, and chapter seek markers. */
export function PlayerControls(props: PlayerControlsProps) {
  const currentTimeLabel = props.labels.timeValue(
    Math.floor(props.position),
    Number.isFinite(props.duration) ? Math.floor(props.duration) : 0,
  );

  return (
    <div className="space-y-1.5 border-t border-border bg-surface p-3 text-foreground">
      {props.activeChapterTitle ? (
        <Text className="truncate text-xs font-medium" size="sm" tone="muted">
          {props.activeChapterTitle}
        </Text>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          aria-label={props.playing ? props.labels.pause : props.labels.play}
          onClick={props.onTogglePlayback}
          size="sm"
          variant="ghost"
        >
          <Icon name={props.playing ? "pause" : "play"} />
        </Button>
        {props.labels.rewind ? (
          <Button
            aria-label={props.labels.rewind}
            onClick={props.onRewind}
            size="sm"
            variant="ghost"
          >
            <Icon name="rotateCcw" size="sm" />
          </Button>
        ) : null}
        {props.labels.forward ? (
          <Button
            aria-label={props.labels.forward}
            onClick={props.onForward}
            size="sm"
            variant="ghost"
          >
            <Icon name="rotateCw" size="sm" />
          </Button>
        ) : null}
        <Text aria-label={currentTimeLabel} size="sm">
          {currentTimeLabel}
        </Text>
        <div className="min-w-32 flex-1">
          <SeekBar
            chapters={props.chapters}
            currentTime={props.position}
            duration={props.duration}
            label={props.labels.seek}
            onSeek={props.onSeek}
          />
        </div>
        <input
          aria-label={props.labels.volume}
          className="w-20 rounded-sm accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          max={1}
          min={0}
          onChange={(event) => props.onVolumeChange(Number(event.currentTarget.value))}
          step={0.05}
          type="range"
          value={props.volume}
        />
        <Button
          aria-label={props.muted ? props.labels.unmute : props.labels.mute}
          onClick={props.onToggleMute}
          size="sm"
          variant="ghost"
        >
          {props.muted ? props.labels.unmute : props.labels.mute}
        </Button>
        {props.qualities.length > 0 ? (
          <QualitySelect
            id={props.id}
            labels={props.labels}
            onSelectQuality={props.onSelectQuality}
            qualities={props.qualities}
            selectedQuality={props.selectedQuality}
          />
        ) : null}
        <Select
          id={`${props.id}-speed`}
          label={props.labels.speed}
          onValueChange={(value) => props.onRateChange(Number(value))}
          options={PLAYBACK_RATES.map((value) => ({
            value: String(value),
            label: props.labels.rateValue(value),
          }))}
          placeholder={props.labels.rateValue(props.rate)}
          value={String(props.rate)}
        />
        <Button
          aria-label={props.labels.fullscreen}
          onClick={props.onFullscreen}
          size="sm"
          variant="ghost"
        >
          <Icon name="maximize" size="sm" />
        </Button>
      </div>
    </div>
  );
}
