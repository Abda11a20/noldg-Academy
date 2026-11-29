import { useEffect, useRef } from "react";
import { ATTEMPT_TAB_LEAVE_DEDUP_MS } from "../constants";

interface UseAttemptListenersOptions {
  isActive: () => boolean;
  onOffline: () => void;
  onOnline: () => void;
  onTabLeave: () => void;
}

/** Subscribes to connectivity and visibility/blur events during an active attempt and cleans up on unmount.
 * @param options Active-phase check and handlers for offline, online, and deduplicated tab leaves.
 */
export function useAttemptListeners({
  isActive,
  onOffline,
  onOnline,
  onTabLeave,
}: UseAttemptListenersOptions): void {
  const lastLeaveAtRef = useRef(0);

  useEffect(() => {
    const handleOffline = () => {
      if (isActive()) onOffline();
    };
    const handleOnline = () => {
      if (isActive()) onOnline();
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [isActive, onOffline, onOnline]);

  useEffect(() => {
    const recordLeave = () => {
      if (!isActive()) return;
      const now = Date.now();
      if (now - lastLeaveAtRef.current < ATTEMPT_TAB_LEAVE_DEDUP_MS) return;
      lastLeaveAtRef.current = now;
      onTabLeave();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") recordLeave();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", recordLeave);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", recordLeave);
    };
  }, [isActive, onTabLeave]);
}
