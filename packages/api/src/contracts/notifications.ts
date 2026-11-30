import { z } from "zod";

export const KNOWN_NOTIFICATION_TYPES = [
  "order_completed",
  "order_rejected",
  "order_created",
  "teacher_application_approved",
  "teacher_application_rejected",
  "teacher_application_submitted",
  "lesson_new",
  "lesson_ending",
  "assessment_new",
  "assessment_closing",
  "device_change_decided",
  "device_change_requested",
] as const;

export const KnownNotificationTypeSchema = z.enum(KNOWN_NOTIFICATION_TYPES);
export type KnownNotificationType = z.infer<typeof KnownNotificationTypeSchema>;

export const NotificationScalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export const NotificationDataSchema = z.record(z.string(), NotificationScalarSchema);
export type NotificationData = z.infer<typeof NotificationDataSchema>;

export const NotificationItemSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  title: z.string(),
  body: z.string(),
  data: NotificationDataSchema.optional(),
  entityId: z.string().nullable().optional(),
  readAt: z.string().nullable(),
  createdAt: z.string().min(1),
});
export type NotificationItem = z.infer<typeof NotificationItemSchema>;

export const NotificationListQuerySchema = z.object({
  page: z.number().int().positive().optional(),
  limit: z.number().int().positive().max(100).optional(),
  unread: z.boolean().optional(),
  type: z.string().trim().min(1).max(64).optional(),
});
export type NotificationListQuery = z.infer<typeof NotificationListQuerySchema>;

export const NotificationListResponseSchema = z.object({
  items: z.array(NotificationItemSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  unreadCount: z.number().int().nonnegative(),
});
export type NotificationListResponse = z.infer<typeof NotificationListResponseSchema>;

export const MarkNotificationReadResponseSchema = z
  .object({
    id: z.string().min(1).optional(),
    readAt: z.string().nullable().optional(),
    unreadCount: z.number().int().nonnegative().optional(),
    success: z.boolean().optional(),
  })
  .passthrough();
export type MarkNotificationReadResponse = z.infer<typeof MarkNotificationReadResponseSchema>;
