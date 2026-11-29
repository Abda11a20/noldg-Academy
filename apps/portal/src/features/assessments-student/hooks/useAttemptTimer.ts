import { useEffect, useRef, useState } from "react";
import { useServerCountdown } from "../../../shared/time/useServerCountdown";
import { ATTEMPT_WARNING_FIVE_MIN_SECONDS, ATTEMPT_WARNING_ONE_MIN_SECONDS } from "../constants";
import type { AttemptClockState, AttemptTimerAnnouncement } from "./attempt-session-helpers";

interface UseAttemptTimerOptions {
  clock: AttemptClockState | null;
  active: boolean;
  onZero: () => void;
}

/** Runs the display-only server-offset countdown, polite 5m/1m announcements, and one-shot submit at zero.
 * @param options Server clock snapshot, active flag, and idempotent expiry callback.
 */
export function useAttemptTimer({ clock, active, onZero }: UseAttemptTimerOptions) {
  const [announcement, setAnnouncement] = useState<AttemptTimerAnnouncement>(null);
  const announcedFiveRef = useRef(false);
  const announcedOneRef = useRef(false);
  const autoSubmittedRef = useRef(false);

  const hasTimer = Boolean(clock?.deadlineAt);
  const remainingSeconds = useServerCountdown(
    clock?.deadlineAt ?? "",
    clock?.serverNow ?? "",
    clock?.receivedAtMs ?? 0,
  );

  useEffect(() => {
    if (!hasTimer || !active) return;
    if (remainingSeconds <= ATTEMPT_WARNING_FIVE_MIN_SECONDS && !announcedFiveRef.current) {
      announcedFiveRef.current = true;
      setAnnouncement("five_minutes");
    }
    if (remainingSeconds <= ATTEMPT_WARNING_ONE_MIN_SECONDS && !announcedOneRef.current) {
      announcedOneRef.current = true;
      setAnnouncement("one_minute");
    }
    if (remainingSeconds === 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      onZero();
    }
  }, [active, hasTimer, onZero, remainingSeconds]);

  return { hasTimer, remainingSeconds, timerAnnouncement: announcement };
}
