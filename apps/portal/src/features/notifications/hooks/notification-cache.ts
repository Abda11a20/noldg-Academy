import type { QueryClient } from "@tanstack/react-query";
import type {
  NotificationItem,
  NotificationListQuery,
  NotificationListResponse,
} from "@noldg/api/contracts/notifications";

export const NOTIFICATIONS_QUERY_ROOT = ["notifications"] as const;
export const BELL_PREVIEW_LIMIT = 5;

export const HIGH_VALUE_TOAST_TYPES = new Set<string>([
  "order_completed",
  "order_rejected",
  "device_change_decided",
]);

export function notificationsListQueryKey(query: NotificationListQuery) {
  return [...NOTIFICATIONS_QUERY_ROOT, "list", query] as const;
}

export function notificationsPreviewQueryKey() {
  return [...NOTIFICATIONS_QUERY_ROOT, "list", { page: 1, limit: BELL_PREVIEW_LIMIT }] as const;
}

function matchesListFilter(
  queryKey: readonly unknown[],
  item: NotificationItem,
): { matches: boolean; page: number; limit: number } {
  const filter = (queryKey[2] ?? {}) as NotificationListQuery;
  const page = filter.page ?? 1;
  const limit = filter.limit ?? 20;
  if (filter.unread === true && item.readAt !== null) return { matches: false, page, limit };
  if (filter.unread === false && item.readAt === null) return { matches: false, page, limit };
  if (filter.type && filter.type !== item.type) return { matches: false, page, limit };
  return { matches: true, page, limit };
}

function updateEntryWithIncoming(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  data: NotificationListResponse,
  incoming: NotificationItem,
  unreadDelta: number,
): void {
  const alreadyInList = data.items.some((existing) => existing.id === incoming.id);
  const { matches, page, limit } = matchesListFilter(queryKey, incoming);
  const nextUnread = data.unreadCount + unreadDelta;
  if (alreadyInList || !matches) {
    if (unreadDelta > 0) {
      queryClient.setQueryData<NotificationListResponse>(queryKey, {
        ...data,
        unreadCount: nextUnread,
      });
    }
    return;
  }
  const nextItems = page === 1 ? [incoming, ...data.items].slice(0, limit) : data.items;
  queryClient.setQueryData<NotificationListResponse>(queryKey, {
    ...data,
    items: nextItems,
    total: data.total + 1,
    unreadCount: nextUnread,
  });
}

/** Inserts a live notification into every matching notifications cache entry without duplicates. */
export function prependNotificationToCache(
  queryClient: QueryClient,
  incoming: NotificationItem,
): boolean {
  const entries = queryClient.getQueriesData<NotificationListResponse>({
    queryKey: NOTIFICATIONS_QUERY_ROOT,
  });
  const isNewOverall = !entries.some(([, data]) =>
    data?.items.some((existing) => existing.id === incoming.id),
  );
  const unreadDelta = isNewOverall && incoming.readAt === null ? 1 : 0;
  for (const [queryKey, data] of entries) {
    if (data) updateEntryWithIncoming(queryClient, queryKey, data, incoming, unreadDelta);
  }
  return isNewOverall;
}

/** Marks a single notification read across all cached inbox queries. */
export function applyMarkReadToCache(
  queryClient: QueryClient,
  notificationId: string,
  readAt: string,
  serverUnreadCount?: number,
): void {
  const entries = queryClient.getQueriesData<NotificationListResponse>({
    queryKey: NOTIFICATIONS_QUERY_ROOT,
  });
  for (const [queryKey, data] of entries) {
    if (!data) continue;
    const target = data.items.find((item) => item.id === notificationId);
    const wasUnread = Boolean(target && target.readAt === null);
    const unreadCount = serverUnreadCount ?? Math.max(0, data.unreadCount - (wasUnread ? 1 : 0));
    const filter = (queryKey[2] ?? {}) as NotificationListQuery;
    const updatedItems =
      filter.unread === true
        ? data.items.filter((item) => item.id !== notificationId)
        : data.items.map((item) =>
            item.id === notificationId ? { ...item, readAt: item.readAt ?? readAt } : item,
          );
    queryClient.setQueryData<NotificationListResponse>(queryKey, {
      ...data,
      items: updatedItems,
      total: filter.unread === true && wasUnread ? Math.max(0, data.total - 1) : data.total,
      unreadCount,
    });
  }
}

/** Marks every cached notification read and resets unread counts to zero. */
export function applyMarkAllReadToCache(queryClient: QueryClient, readAt: string): void {
  const entries = queryClient.getQueriesData<NotificationListResponse>({
    queryKey: NOTIFICATIONS_QUERY_ROOT,
  });
  for (const [queryKey, data] of entries) {
    if (!data) continue;
    const filter = (queryKey[2] ?? {}) as NotificationListQuery;
    queryClient.setQueryData<NotificationListResponse>(queryKey, {
      ...data,
      items:
        filter.unread === true
          ? []
          : data.items.map((item) => ({ ...item, readAt: item.readAt ?? readAt })),
      total: filter.unread === true ? 0 : data.total,
      unreadCount: 0,
    });
  }
}
