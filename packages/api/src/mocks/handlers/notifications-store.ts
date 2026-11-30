import type { NotificationItem } from "../../contracts/notifications";
import { MOCK_NOTIFICATIONS } from "../fixtures/notifications";

let items: NotificationItem[] = structuredClone(MOCK_NOTIFICATIONS) as NotificationItem[];
let nextId = 100;

export function getMockNotifications(): NotificationItem[] {
  return items;
}

export function setMockNotifications(next: NotificationItem[]): void {
  items = next;
}

/** Prepends a newly generated notification to the mock inbox (used by cross-domain handlers). */
export function pushMockNotification(
  input: Omit<NotificationItem, "id" | "readAt" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  },
): NotificationItem {
  nextId += 1;
  const created: NotificationItem = {
    id: input.id ?? `notif-live-${nextId}`,
    type: input.type,
    title: input.title,
    body: input.body,
    ...(input.data ? { data: input.data } : {}),
    entityId: input.entityId ?? null,
    readAt: null,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
  items = [created, ...items];
  return created;
}

/** Resets mock notification records between isolated test runs. */
export function resetNotificationsMockState(): void {
  items = structuredClone(MOCK_NOTIFICATIONS) as NotificationItem[];
  nextId = 100;
}
