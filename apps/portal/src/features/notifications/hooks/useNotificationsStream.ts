import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { AUTH_LOGOUT_EVENT } from "@noldg/api/auth/events";
import type { NotificationItem } from "@noldg/api/contracts/notifications";
import { subscribeNotificationStream, type SseConnectionState } from "@noldg/api/realtime";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { invalidateDashboardsForNotification } from "../../../shared/dashboards/dashboard-query-keys";
import { syncNativePushToken } from "../../../shared/platform/push-bridge";
import { formatNotificationText } from "../utils/format-notification";
import {
  HIGH_VALUE_TOAST_TYPES,
  NOTIFICATIONS_QUERY_ROOT,
  prependNotificationToCache,
} from "./notification-cache";

const POLLING_FALLBACK_INTERVAL_MS = 60_000;

interface E2eNotificationsBridge {
  emit: (item: NotificationItem) => void;
  dropStream: () => void;
}

declare global {
  interface Window {
    __NOLDG_E2E_NOTIFICATIONS__?: E2eNotificationsBridge;
  }
}

let activeStreamUsers = 0;

/** Polls the notifications inbox every 60 seconds while active and visible; pauses when hidden. */
export function useNotificationsPolling(
  active: boolean,
  intervalMs = POLLING_FALLBACK_INTERVAL_MS,
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!active) return undefined;
    let timer: ReturnType<typeof setInterval> | undefined;

    const triggerPoll = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_ROOT });
    };

    const startTimer = () => {
      if (timer !== undefined) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      timer = setInterval(triggerPoll, intervalMs);
    };

    const stopTimer = () => {
      if (timer !== undefined) {
        clearInterval(timer);
        timer = undefined;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        stopTimer();
      } else {
        triggerPoll();
        startTimer();
      }
    };

    const onLogout = () => {
      stopTimer();
    };

    startTimer();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener(AUTH_LOGOUT_EVENT, onLogout);
    }

    return () => {
      stopTimer();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (typeof window !== "undefined") {
        window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout);
      }
    };
  }, [active, intervalMs, queryClient]);
}

/**
 * Maintains at most one authenticated SSE stream per tab, updates the query cache in-place,
 * emits calm toasts for high-value events, and degrades gracefully to 60s visibility-aware polling.
 */
export function useNotificationsStream() {
  const { status } = useAuthSnapshot();
  const authenticated = status === "authenticated";
  const queryClient = useQueryClient();
  const { t } = useTranslation("notifications");
  const { notify } = useToast();
  const [connectionState, setConnectionState] = useState<SseConnectionState>(() =>
    capabilities.notificationsSse ? "idle" : "degraded",
  );
  const [announcement, setAnnouncement] = useState("");
  const seenIdsRef = useRef<Set<string>>(new Set());

  const handleIncoming = useCallback(
    (item: NotificationItem) => {
      if (seenIdsRef.current.has(item.id)) return;
      seenIdsRef.current.add(item.id);
      const inserted = prependNotificationToCache(queryClient, item);
      if (!inserted) return;
      invalidateDashboardsForNotification(queryClient, item.type);
      const formatted = formatNotificationText(item, t);
      setAnnouncement(t("newAnnouncement", { title: formatted.title }));
      if (HIGH_VALUE_TOAST_TYPES.has(item.type)) {
        const tone = item.type === "order_rejected" ? "warning" : "info";
        notify({ title: formatted.title, description: formatted.body, tone });
      }
    },
    [notify, queryClient, t],
  );

  useEffect(() => {
    if (!authenticated || activeStreamUsers > 0) return undefined;
    activeStreamUsers += 1;
    const controller = new AbortController();
    const subscription = subscribeNotificationStream({
      onNotification: handleIncoming,
      onStateChange: setConnectionState,
      signal: controller.signal,
    });

    if (import.meta.env.VITE_E2E_MOCKS === "true" && typeof window !== "undefined") {
      window.__NOLDG_E2E_NOTIFICATIONS__ = {
        emit: handleIncoming,
        dropStream: () => {
          subscription.close();
          setConnectionState("degraded");
        },
      };
    }

    return () => {
      activeStreamUsers = Math.max(0, activeStreamUsers - 1);
      controller.abort();
      subscription.close();
      if (import.meta.env.VITE_E2E_MOCKS === "true" && typeof window !== "undefined") {
        delete window.__NOLDG_E2E_NOTIFICATIONS__;
      }
    };
  }, [authenticated, handleIncoming]);

  useEffect(() => {
    if (!authenticated) return;
    void syncNativePushToken();
  }, [authenticated]);

  const effectiveState: SseConnectionState = authenticated ? connectionState : "closed";
  const pollingActive =
    authenticated && (!capabilities.notificationsSse || effectiveState === "degraded");
  useNotificationsPolling(pollingActive);

  return {
    connectionState: effectiveState,
    pollingActive,
    announcement,
  };
}
