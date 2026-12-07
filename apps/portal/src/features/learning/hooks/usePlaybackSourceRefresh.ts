import { useEffect } from "react";
import type { PlaybackSession } from "@noldg/api/contracts/learning";
import { refreshPlaybackSource } from "@noldg/api/endpoints/learning";
import type { PlaybackMutableState } from "./playback-state";

const REFRESH_LEAD_MS = 120_000;
const MIN_REFRESH_DELAY_MS = 15_000;

interface SourceRefreshOptions {
  session: PlaybackSession | null;
  stateRef: { current: PlaybackMutableState };
  setSession: (updater: (current: PlaybackSession | null) => PlaybackSession | null) => void;
}

/** Silently renews a short-lived signed video source before expiry so long lessons play uninterrupted. */
export function usePlaybackSourceRefresh({
  session,
  stateRef,
  setSession,
}: SourceRefreshOptions): void {
  const sessionId = session?.sessionId;
  const expiresAt = session?.source.expiresAt;

  useEffect(() => {
    if (!sessionId || !expiresAt) return undefined;
    const expiresMs = Date.parse(expiresAt);
    if (!Number.isFinite(expiresMs)) return undefined;
    const delayMs = Math.max(MIN_REFRESH_DELAY_MS, expiresMs - Date.now() - REFRESH_LEAD_MS);
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      void refreshPlaybackSource(sessionId, controller.signal)
        .then((refreshed) => {
          if (!stateRef.current.mounted || stateRef.current.session?.sessionId !== sessionId) {
            return;
          }
          const updated: PlaybackSession = {
            ...stateRef.current.session,
            source: refreshed.source,
            serverNow: refreshed.serverNow,
          };
          stateRef.current.session = updated;
          setSession((current) =>
            current?.sessionId === sessionId
              ? { ...current, source: refreshed.source, serverNow: refreshed.serverNow }
              : current,
          );
        })
        .catch(() => undefined);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [expiresAt, sessionId, setSession, stateRef]);
}
