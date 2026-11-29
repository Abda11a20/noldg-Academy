import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  Heading,
  ProgressBar,
  SaveIndicator,
  TimerBadge,
  type SaveIndicatorStatus,
} from "@noldg/ui";
import { ATTEMPT_WARNING_FIVE_MIN_SECONDS, ATTEMPT_WARNING_ONE_MIN_SECONDS } from "../constants";
import type { AttemptTimerAnnouncement } from "../hooks/attempt-session-helpers";

export interface AttemptHeaderBarProps {
  title: string;
  saveStatus: SaveIndicatorStatus;
  hasTimer: boolean;
  remainingSeconds: number;
  timerAnnouncement: AttemptTimerAnnouncement;
  answeredCount: number;
  totalQuestions: number;
  unansweredCount: number;
  onOpenMobilePalette: () => void;
}

function getAnnouncementText(
  announcement: AttemptTimerAnnouncement,
  t: (key: "attempt.timerWarnings.fiveMinutes" | "attempt.timerWarnings.oneMinute") => string,
): string {
  if (announcement === "one_minute") return t("attempt.timerWarnings.oneMinute");
  if (announcement === "five_minutes") return t("attempt.timerWarnings.fiveMinutes");
  return "";
}

/** Displays the attempt header with title, save status, display-only server timer, progress, and mobile palette button.
 * @param props Attempt title, sync/timer state, counts, and mobile palette trigger.
 */
export function AttemptHeaderBar({
  title,
  saveStatus,
  hasTimer,
  remainingSeconds,
  timerAnnouncement,
  answeredCount,
  totalQuestions,
  unansweredCount,
  onOpenMobilePalette,
}: AttemptHeaderBarProps) {
  const { t } = useTranslation("studentAssessments");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canFullscreen =
    typeof document !== "undefined" &&
    typeof document.documentElement?.requestFullscreen === "function";

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Optional convenience deterrent; ignore unsupported or denied fullscreen requests.
    }
  };

  const progress = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  return (
    <header className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading level={1}>{title}</Heading>
        <div className="flex flex-wrap items-center gap-2">
          <SaveIndicator label={t(`attempt.saveStatus.${saveStatus}`)} status={saveStatus} />
          {hasTimer ? (
            <TimerBadge
              announcement={getAnnouncementText(timerAnnouncement, t)}
              dangerThresholdSeconds={ATTEMPT_WARNING_ONE_MIN_SECONDS}
              label={t("attempt.timerLabel")}
              remainingSeconds={remainingSeconds}
              warningThresholdSeconds={ATTEMPT_WARNING_FIVE_MIN_SECONDS}
            />
          ) : null}
          {canFullscreen ? (
            <Button onClick={() => void toggleFullscreen()} size="sm" variant="ghost">
              {isFullscreen ? t("attempt.exitFullscreen") : t("attempt.enterFullscreen")}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge size="sm" tone={unansweredCount === 0 ? "success" : "warning"}>
          {unansweredCount === 0
            ? t("attempt.allAnswered")
            : t("attempt.unansweredCount", { count: unansweredCount })}
        </Badge>
        <Button className="md:hidden" onClick={onOpenMobilePalette} size="sm" variant="secondary">
          {t("attempt.paletteButton", { answered: answeredCount, total: totalQuestions })}
        </Button>
      </div>

      <ProgressBar label={t("attempt.paletteLabel")} value={progress} />
    </header>
  );
}
