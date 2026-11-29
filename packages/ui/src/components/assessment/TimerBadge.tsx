import { Badge } from "../feedback/Badge";
import { Countdown } from "../feedback/Countdown";
import { Icon } from "../icon/Icon";
import { VisuallyHidden } from "../visually-hidden/VisuallyHidden";

const DEFAULT_WARNING_SECONDS = 300;
const DEFAULT_DANGER_SECONDS = 60;

export interface TimerBadgeProps {
  remainingSeconds: number;
  label: string;
  warningThresholdSeconds?: number;
  dangerThresholdSeconds?: number;
  announcement?: string;
}

/** Renders a display-only countdown badge with low-time semantic tones and polite announcements.
 * @param props Server-derived remaining seconds, accessible label, thresholds, and threshold notice.
 */
export function TimerBadge({
  remainingSeconds,
  label,
  warningThresholdSeconds = DEFAULT_WARNING_SECONDS,
  dangerThresholdSeconds = DEFAULT_DANGER_SECONDS,
  announcement = "",
}: TimerBadgeProps) {
  const safeSeconds = Math.max(0, Math.floor(remainingSeconds));
  const tone =
    safeSeconds <= dangerThresholdSeconds
      ? "danger"
      : safeSeconds <= warningThresholdSeconds
        ? "warning"
        : "neutral";

  return (
    <div className="inline-flex items-center gap-1.5">
      <Badge className="gap-1.5 font-mono" data-timer-tone={tone} tone={tone}>
        <Icon color="current" name="clock" size="sm" />
        <Countdown label={label} remainingSeconds={safeSeconds} />
      </Badge>
      <VisuallyHidden aria-live="polite" role="status">
        {announcement}
      </VisuallyHidden>
    </div>
  );
}
