import { z } from "zod";
import {
  NotificationDataSchema,
  NotificationItemSchema,
  NotificationListResponseSchema,
  type NotificationItem,
  type NotificationListResponse,
} from "../contracts/notifications";

const LIVE_NOTIFICATION_TYPE_MAP: Readonly<Record<string, string>> = {
  order_approved: "order_completed",
  lesson_published: "lesson_new",
  assessment_published: "assessment_new",
};

const LegacyNotificationItemSchema = z
  .object({
    id: z.string().min(1),
    type: z.string().min(1),
    title: z.string().default(""),
    body: z.string().default(""),
    data: z.record(z.string(), z.unknown()).nullable().optional(),
    entityId: z.string().nullable().optional(),
    readAt: z.string().nullable().optional(),
    createdAt: z.string().min(1),
  })
  .passthrough();

export const LegacyNotificationListWireSchema = z
  .object({
    items: z.array(LegacyNotificationItemSchema).optional(),
    data: z.array(LegacyNotificationItemSchema).optional(),
    count: z.number().int().nonnegative().optional(),
    total: z.number().int().nonnegative().optional(),
    page: z.number().int().positive().optional(),
    pageSize: z.number().int().positive().optional(),
    unreadCount: z.number().int().nonnegative().optional(),
    pagination: z
      .object({
        page: z.number().int().positive().optional(),
        limit: z.number().int().positive().optional(),
        total: z.number().int().nonnegative().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

/** Maps legacy backend notification type names to target names while preserving unknown types. */
export function mapLiveNotificationType(type: string): string {
  return LIVE_NOTIFICATION_TYPE_MAP[type] ?? type;
}

function sanitizeNotificationData(raw: Record<string, unknown> | null | undefined) {
  if (!raw) return undefined;
  const entries = Object.entries(raw).filter(
    ([, value]) =>
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null,
  );
  if (entries.length === 0) return undefined;
  return NotificationDataSchema.parse(Object.fromEntries(entries));
}

/** Normalizes a current-backend notification record into the target notification contract. */
export function adaptLiveNotificationItem(value: unknown): NotificationItem {
  const raw = LegacyNotificationItemSchema.parse(value);
  const data = sanitizeNotificationData(raw.data);
  return NotificationItemSchema.parse({
    id: raw.id,
    type: mapLiveNotificationType(raw.type),
    title: raw.title,
    body: raw.body,
    ...(data ? { data } : {}),
    entityId: raw.entityId ?? null,
    readAt: raw.readAt ?? null,
    createdAt: raw.createdAt,
  });
}

function pickNumber(...values: Array<number | undefined>): number {
  return values.find((value): value is number => typeof value === "number") ?? 0;
}

function resolveNotificationPaging(
  raw: z.infer<typeof LegacyNotificationListWireSchema>,
  itemCount: number,
) {
  const paging = raw.pagination ?? {};
  return {
    page: pickNumber(raw.page, paging.page, 1),
    pageSize: pickNumber(raw.pageSize, paging.limit, 20),
    total: pickNumber(raw.total, paging.total, raw.count, itemCount),
  };
}

/** Normalizes the current backend inbox payload into the target list envelope with unreadCount. */
export function adaptLiveNotificationList(value: unknown): NotificationListResponse {
  const raw = LegacyNotificationListWireSchema.parse(value);
  const items = (raw.items ?? raw.data ?? []).map(adaptLiveNotificationItem);
  const unreadCount = raw.unreadCount ?? items.filter((item) => item.readAt === null).length;
  return NotificationListResponseSchema.parse({
    items,
    ...resolveNotificationPaging(raw, items.length),
    unreadCount,
  });
}
