import { capabilities } from "../config/capabilities";
import type { NotificationItem } from "../contracts/notifications";
import { adaptLiveNotificationItem } from "../adapters/notifications";
import {
  createSseClient,
  type SseConnectionState,
  type SseSubscription,
  type SseTokenProvider,
} from "./sse-client";

export interface NotificationStreamOptions {
  onNotification: (notification: NotificationItem) => void;
  onStateChange?: (state: SseConnectionState) => void;
  signal?: AbortSignal;
  maxReconnectAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  fetchImpl?: typeof fetch;
  tokenProvider?: SseTokenProvider;
  random?: () => number;
}

function parseNotificationPayload(rawData: string): NotificationItem | null {
  try {
    const json: unknown = JSON.parse(rawData);
    return adaptLiveNotificationItem(json);
  } catch {
    return null;
  }
}

/** Subscribes to the authenticated `/notifications/stream` SSE feed with capability degradation. */
export function subscribeNotificationStream(options: NotificationStreamOptions): SseSubscription {
  if (!capabilities.notificationsSse) {
    options.onStateChange?.("degraded");
    return {
      close: () => undefined,
      getState: () => "degraded",
    };
  }
  const { onNotification, ...rest } = options;
  return createSseClient<NotificationItem>({
    ...rest,
    path: "/notifications/stream",
    eventName: "notification",
    parseData: (rawData) => parseNotificationPayload(rawData),
    onMessage: (notification) => {
      onNotification(notification);
    },
  });
}
