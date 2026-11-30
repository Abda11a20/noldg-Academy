import type { NotificationItem } from "@noldg/api/contracts/notifications";
import { formatCairoDate, getCairoDayKey } from "../../../shared/time/time";

export interface NotificationDayGroup {
  dayKey: string;
  label: string;
  items: NotificationItem[];
}

/** Groups notifications by calendar day in the Africa/Cairo time zone while preserving order. */
export function groupNotificationsByCairoDay(
  items: readonly NotificationItem[],
  locale: string,
): NotificationDayGroup[] {
  const groups: NotificationDayGroup[] = [];
  const byKey = new Map<string, NotificationDayGroup>();

  for (const item of items) {
    const dayKey = getCairoDayKey(item.createdAt);
    const existing = byKey.get(dayKey);
    if (existing) {
      existing.items.push(item);
      continue;
    }
    const created: NotificationDayGroup = {
      dayKey,
      label: formatCairoDate(item.createdAt, locale),
      items: [item],
    };
    byKey.set(dayKey, created);
    groups.push(created);
  }
  return groups;
}
