import type { VideoChapter } from "./player-types";

export interface SeekBarProps {
  label: string;
  currentTime: number;
  duration: number;
  onSeek: (positionSeconds: number) => void;
  chapters?: readonly VideoChapter[];
  disabled?: boolean;
}

/** Renders an accessible horizontal media seek control with optional proportional chapter markers.
 * @param props Current media position, seek event, and optional chapter timestamps.
 */
export function SeekBar({
  label,
  currentTime,
  duration,
  onSeek,
  chapters = [],
  disabled = false,
}: SeekBarProps) {
  const validDuration = Number.isFinite(duration) && duration > 0;
  const visibleMarkers = validDuration
    ? chapters.filter((chapter) => chapter.startSeconds > 0 && chapter.startSeconds < duration)
    : [];

  return (
    <div className="relative flex w-full items-center">
      <input
        aria-label={label}
        className="w-full rounded-sm accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        disabled={disabled || !validDuration}
        max={validDuration ? duration : 0}
        min={0}
        onChange={(event) => onSeek(Number(event.currentTarget.value))}
        type="range"
        value={Math.min(Math.max(currentTime, 0), validDuration ? duration : 0)}
      />
      {visibleMarkers.length > 0 ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-1/2 h-2.5 w-[calc(100%-0.75rem)] -translate-y-1/2"
          preserveAspectRatio="none"
          viewBox="0 0 100 10"
        >
          {visibleMarkers.map((chapter) => {
            const percent = (chapter.startSeconds / duration) * 100;
            return (
              <rect
                className="fill-accent"
                height="8"
                key={`${chapter.startSeconds}-${chapter.title}`}
                rx="0.4"
                width="0.9"
                x={percent}
                y="1"
              />
            );
          })}
        </svg>
      ) : null}
    </div>
  );
}
