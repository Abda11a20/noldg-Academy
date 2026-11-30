import {
  KNOWN_NOTIFICATION_TYPES,
  type KnownNotificationType,
  type NotificationItem,
} from "@noldg/api/contracts/notifications";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TFunction } from "i18next";

export type NotificationLocaleKey =
  | "orderCompleted"
  | "orderRejected"
  | "orderCreated"
  | "teacherApplicationApproved"
  | "teacherApplicationRejected"
  | "teacherApplicationSubmitted"
  | "lessonNew"
  | "lessonEnding"
  | "assessmentNew"
  | "assessmentClosing"
  | "deviceChangeDecided"
  | "deviceChangeRequested";

export const NOTIFICATION_LOCALE_KEYS: Readonly<
  Record<KnownNotificationType, NotificationLocaleKey>
> = {
  order_completed: "orderCompleted",
  order_rejected: "orderRejected",
  order_created: "orderCreated",
  teacher_application_approved: "teacherApplicationApproved",
  teacher_application_rejected: "teacherApplicationRejected",
  teacher_application_submitted: "teacherApplicationSubmitted",
  lesson_new: "lessonNew",
  lesson_ending: "lessonEnding",
  assessment_new: "assessmentNew",
  assessment_closing: "assessmentClosing",
  device_change_decided: "deviceChangeDecided",
  device_change_requested: "deviceChangeRequested",
};

const KNOWN_TYPE_SET = new Set<string>(KNOWN_NOTIFICATION_TYPES);

const REQUIRED_DATA_KEYS: Readonly<Record<KnownNotificationType, readonly string[]>> = {
  order_completed: ["orderNumber", "productName"],
  order_rejected: ["orderNumber", "productName"],
  order_created: ["orderNumber", "productName"],
  teacher_application_approved: [],
  teacher_application_rejected: [],
  teacher_application_submitted: ["teacherName"],
  lesson_new: ["lessonTitle", "courseName"],
  lesson_ending: ["lessonTitle"],
  assessment_new: ["assessmentTitle", "courseName"],
  assessment_closing: ["assessmentTitle"],
  device_change_decided: [],
  device_change_requested: ["studentName"],
};

function isKnownType(type: string): type is KnownNotificationType {
  return KNOWN_TYPE_SET.has(type);
}

function toStringParams(data: NotificationItem["data"]): Record<string, string> {
  if (!data) return {};
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== null && value !== undefined) params[key] = String(value);
  }
  return params;
}

/**
 * Formats a notification into plain-text title and body.
 * Prefers localized i18n templates when typed `data` is available; otherwise renders server fallback text.
 */
export function formatNotificationText(
  item: NotificationItem,
  t: TFunction<"notifications">,
): { title: string; body: string } {
  if (!capabilities.notificationData || !isKnownType(item.type)) {
    return { title: item.title, body: item.body };
  }
  const params = toStringParams(item.data);
  const required = REQUIRED_DATA_KEYS[item.type];
  if (!required.every((key) => Boolean(params[key]))) {
    return { title: item.title, body: item.body };
  }
  const localeKey = NOTIFICATION_LOCALE_KEYS[item.type];
  return {
    title: t(`types.${localeKey}.title`, { ...params, defaultValue: item.title }),
    body: t(`types.${localeKey}.body`, { ...params, defaultValue: item.body }),
  };
}
