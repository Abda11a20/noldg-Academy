import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NotificationListQuery } from "@noldg/api/contracts/notifications";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@noldg/api/endpoints/notifications";
import {
  applyMarkAllReadToCache,
  applyMarkReadToCache,
  BELL_PREVIEW_LIMIT,
  notificationsListQueryKey,
  notificationsPreviewQueryKey,
  NOTIFICATIONS_QUERY_ROOT,
} from "./notification-cache";

/** Queries the latest 5 notifications and unread count for the topbar bell popover. */
export function useNotificationPreviewQuery(enabled: boolean) {
  return useQuery({
    queryKey: notificationsPreviewQueryKey(),
    queryFn: () => listNotifications({ page: 1, limit: BELL_PREVIEW_LIMIT }),
    enabled,
  });
}

/** Queries a filtered, paginated notifications page. */
export function useNotificationsListQuery(query: NotificationListQuery) {
  return useQuery({
    queryKey: notificationsListQueryKey(query),
    queryFn: () => listNotifications(query),
  });
}

/** Marks a single notification as read and reconciles cached unread totals. */
export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) => markNotificationRead(notificationId),
    onSuccess: (response, notificationId) => {
      applyMarkReadToCache(
        queryClient,
        notificationId,
        response.readAt ?? new Date().toISOString(),
        response.unreadCount,
      );
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_ROOT });
    },
  });
}

/** Marks all notifications as read and reconciles cached unread totals. */
export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      applyMarkAllReadToCache(queryClient, new Date().toISOString());
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_ROOT });
    },
  });
}
