import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  Heading,
  SaveIndicator,
  SegmentedProgress,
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

/** Editorial attempt header with server timer, save status, segmented tick progress, and mobile palette trigger. */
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

  const segmentTotal = Math.max(1, Math.min(20, totalQuestions));
  const segmentCompleted =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * segmentTotal) : 0;

  return (
    <header className="flex flex-col gap-3 border-b border-border-strong pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading className="text-2xl sm:text-3xl" level={1} size="lg">
          {title}
        </Heading>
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

      <SegmentedProgress
        completed={segmentCompleted}
        label={t("attempt.paletteLabel")}
        showCurrent={segmentCompleted < segmentTotal}
        total={segmentTotal}
      />
    </header>
  );
}
