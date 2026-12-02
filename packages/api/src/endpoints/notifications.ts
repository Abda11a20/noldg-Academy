import { apiMode } from "../mocks/mode";
import { request } from "../http/client";
import {
  MarkNotificationReadResponseSchema,
  NotificationListQuerySchema,
  NotificationListResponseSchema,
  RegisterPushTokenInputSchema,
  RegisterPushTokenResponseSchema,
  UnregisterPushTokenInputSchema,
  UnregisterPushTokenResponseSchema,
  type MarkNotificationReadResponse,
  type NotificationListQuery,
  type NotificationListResponse,
  type RegisterPushTokenInput,
  type RegisterPushTokenResponse,
  type UnregisterPushTokenInput,
  type UnregisterPushTokenResponse,
} from "../contracts/notifications";
import {
  adaptLiveNotificationList,
  LegacyNotificationListWireSchema,
} from "../adapters/notifications";

function buildNotificationsQuery(query?: NotificationListQuery): string {
  const parsed = NotificationListQuerySchema.parse(query ?? {});
  const params = new URLSearchParams();
  if (parsed.page !== undefined) params.set("page", String(parsed.page));
  if (parsed.limit !== undefined) params.set("limit", String(parsed.limit));
  if (parsed.unread !== undefined) params.set("unread", String(parsed.unread));
  if (parsed.type) params.set("type", parsed.type);
  const encoded = params.toString();
  return encoded ? `/notifications?${encoded}` : "/notifications";
}

/** Fetches the authenticated user's notification list and unread count. */
export async function listNotifications(
  query?: NotificationListQuery,
): Promise<NotificationListResponse> {
  const path = buildNotificationsQuery(query);
  if (apiMode === "mock") {
    return request(path, NotificationListResponseSchema);
  }
  const raw = await request(path, LegacyNotificationListWireSchema);
  return adaptLiveNotificationList(raw);
}

/** Marks a single notification owned by the authenticated user as read. */
export function markNotificationRead(
  notificationId: string,
): Promise<MarkNotificationReadResponse> {
  return request(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    MarkNotificationReadResponseSchema,
    { method: "PATCH" },
  );
}

/** Marks every unread notification for the authenticated user as read. */
export function markAllNotificationsRead(): Promise<MarkNotificationReadResponse> {
  return request("/notifications/read-all", MarkNotificationReadResponseSchema, {
    method: "PATCH",
  });
}

/** Registers a native or web push device token for the authenticated user. */
export function registerPushToken(
  input: RegisterPushTokenInput,
): Promise<RegisterPushTokenResponse> {
  const payload = RegisterPushTokenInputSchema.parse(input);
  return request("/notifications/push-tokens", RegisterPushTokenResponseSchema, {
    method: "POST",
    body: payload,
  });
}

/** Unregisters a previously saved push device token for the authenticated user. */
export function unregisterPushToken(
  input: UnregisterPushTokenInput,
): Promise<UnregisterPushTokenResponse> {
  const payload = UnregisterPushTokenInputSchema.parse(input);
  return request("/notifications/push-tokens", UnregisterPushTokenResponseSchema, {
    method: "DELETE",
    body: payload,
  });
}
