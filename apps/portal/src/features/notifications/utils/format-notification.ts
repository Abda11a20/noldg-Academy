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

type ServerTitleKey =
  | "newQuiz"
  | "newExam"
  | "newHomework"
  | "assessmentClosed"
  | "assessmentSubmitted"
  | "assessmentResultAvailable"
  | "lessonPublished"
  | "lessonUnavailable"
  | "lessonUpdated"
  | "newLearningProduct"
  | "learningProductUpdated"
  | "newPurchaseOrder"
  | "purchaseApproved"
  | "purchaseRejected"
  | "purchaseExpired"
  | "paymentSubmitted"
  | "complimentaryAccessGranted"
  | "teacherPayoutRecorded"
  | "teacherCommissionUpdated"
  | "newTeacherRating"
  | "teacherRatingUpdated"
  | "platformSettingsUpdated"
  | "teacherApplicationSubmitted"
  | "teacherApplicationResubmitted"
  | "teacherApplicationApproved"
  | "teacherApplicationRejected"
  | "deviceChangeRequested"
  | "deviceChangeApproved"
  | "deviceChangeRejected"
  | "studentAccountCreated"
  | "adminAccountCreated"
  | "accountStatusChanged";

const SERVER_TITLE_MAP: Readonly<Record<string, ServerTitleKey>> = {
  "new quiz": "newQuiz",
  "new exam": "newExam",
  "new homework": "newHomework",
  "assessment closed": "assessmentClosed",
  "assessment submitted": "assessmentSubmitted",
  "assessment result available": "assessmentResultAvailable",
  "lesson published": "lessonPublished",
  "lesson unavailable": "lessonUnavailable",
  "lesson updated": "lessonUpdated",
  "new learning product": "newLearningProduct",
  "learning product updated": "learningProductUpdated",
  "new purchase order": "newPurchaseOrder",
  "purchase approved": "purchaseApproved",
  "purchase rejected": "purchaseRejected",
  "purchase expired": "purchaseExpired",
  "payment submitted for review": "paymentSubmitted",
  "complimentary access granted": "complimentaryAccessGranted",
  "teacher payout recorded": "teacherPayoutRecorded",
  "teacher commission updated": "teacherCommissionUpdated",
  "new teacher rating": "newTeacherRating",
  "teacher rating updated": "teacherRatingUpdated",
  "platform settings updated": "platformSettingsUpdated",
  "teacher application submitted": "teacherApplicationSubmitted",
  "teacher application resubmitted": "teacherApplicationResubmitted",
  "teacher application approved": "teacherApplicationApproved",
  "teacher application rejected": "teacherApplicationRejected",
  "device change request submitted": "deviceChangeRequested",
  "device change request approved": "deviceChangeApproved",
  "device change request rejected": "deviceChangeRejected",
  "student account created": "studentAccountCreated",
  "admin account created": "adminAccountCreated",
  "account status changed": "accountStatusChanged",
};

type ExactServerBodyKey =
  | "newDeviceRegistered"
  | "teacherApplicationApproved"
  | "teacherApplicationRejected"
  | "platformDefault";

const EXACT_SERVER_BODY_MAP: Readonly<Record<string, ExactServerBodyKey>> = {
  "your new device is now registered.": "newDeviceRegistered",
  "your teacher application has been approved.": "teacherApplicationApproved",
  "your teacher application has been rejected.": "teacherApplicationRejected",
  "platform default": "platformDefault",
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

function localizeServerTitle(title: string, t: TFunction<"notifications">): string {
  const key = SERVER_TITLE_MAP[title.trim().toLowerCase()];
  return key ? t(`serverTitles.${key}`, { defaultValue: title }) : title;
}

function localizeAccountStatusBody(trimmed: string, t: TFunction<"notifications">): string | null {
  const match = /^(.+):\s*(active|suspended)$/i.exec(trimmed);
  if (!match?.[1] || !match[2]) return null;
  const key =
    match[2].toLowerCase() === "active" ? "accountStatusActive" : "accountStatusSuspended";
  return t(`serverBodies.${key}`, { name: match[1], defaultValue: trimmed });
}

function localizeServerBody(body: string, t: TFunction<"notifications">): string {
  const trimmed = body.trim();
  const exactKey = EXACT_SERVER_BODY_MAP[trimmed.toLowerCase()];
  if (exactKey) return t(`serverBodies.${exactKey}`, { defaultValue: body });

  const orderMatch = /^Order\s+([^:]+):\s*(.+)$/i.exec(trimmed);
  if (orderMatch?.[1] && orderMatch[2]) {
    return t("serverBodies.orderPrefix", {
      orderNumber: orderMatch[1],
      rest: orderMatch[2],
      defaultValue: body,
    });
  }
  const payoutMatch = /^Payout\s+(.+)$/i.exec(trimmed);
  if (payoutMatch?.[1]) {
    return t("serverBodies.payoutPrefix", { rest: payoutMatch[1], defaultValue: body });
  }
  return localizeAccountStatusBody(trimmed, t) ?? body;
}

/**
 * Formats a notification into plain-text title and body.
 * Prefers localized i18n templates when typed `data` is available; otherwise localizes known server strings.
 */
export function formatNotificationText(
  item: NotificationItem,
  t: TFunction<"notifications">,
): { title: string; body: string } {
  if (capabilities.notificationData && isKnownType(item.type)) {
    const params = toStringParams(item.data);
    const required = REQUIRED_DATA_KEYS[item.type];
    if (required.every((key) => Boolean(params[key]))) {
      const localeKey = NOTIFICATION_LOCALE_KEYS[item.type];
      return {
        title: t(`types.${localeKey}.title`, { ...params, defaultValue: item.title }),
        body: t(`types.${localeKey}.body`, { ...params, defaultValue: item.body }),
      };
    }
  }
  return {
    title: localizeServerTitle(item.title, t),
    body: localizeServerBody(item.body, t),
  };
}
