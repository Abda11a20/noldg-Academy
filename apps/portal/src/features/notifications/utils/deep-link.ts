import type { NotificationItem } from "@noldg/api/contracts/notifications";
import type { PortalRole } from "../../../shared/auth/auth-store";
import {
  getAdminOrderPath,
  getAdminTeacherApplicationPath,
  getStudentLessonPath,
  getStudentPurchasePath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";

const SAFE_ENTITY_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** Validates that a candidate entity identifier is strictly an opaque safe token (never a URL or path). */
export function sanitizeEntityId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return SAFE_ENTITY_ID_PATTERN.test(trimmed) ? trimmed : null;
}

function readEntityId(item: NotificationItem, dataKey?: string): string | null {
  const fromEntity = sanitizeEntityId(item.entityId);
  if (fromEntity) return fromEntity;
  if (dataKey && item.data) return sanitizeEntityId(item.data[dataKey]);
  return null;
}

function isAdminRole(role: PortalRole): boolean {
  return role === "admin" || role === "super_admin";
}

function resolveOrderRoute(role: PortalRole, item: NotificationItem): string | null {
  const orderId = readEntityId(item, "orderId");
  if (!orderId) return null;
  if (role === "student") return getStudentPurchasePath(orderId);
  return isAdminRole(role) ? getAdminOrderPath(orderId) : null;
}

function resolveTeacherApplicationRoute(role: PortalRole, item: NotificationItem): string | null {
  if (isAdminRole(role)) {
    const applicationId = readEntityId(item, "applicationId");
    return applicationId
      ? getAdminTeacherApplicationPath(applicationId)
      : ROUTE_PATHS.adminTeachers;
  }
  if (role !== "teacher") return null;
  if (item.type === "teacher_application_approved") return ROUTE_PATHS.teacher;
  return item.type === "teacher_application_rejected" ? ROUTE_PATHS.teacherPending : null;
}

function resolveLessonRoute(role: PortalRole, item: NotificationItem): string | null {
  if (role !== "student") return null;
  const lessonId = readEntityId(item, "lessonId");
  return lessonId ? getStudentLessonPath(lessonId) : null;
}

function resolveAssessmentRoute(role: PortalRole, item: NotificationItem): string | null {
  if (role !== "student") return null;
  const assessmentId = readEntityId(item, "assessmentId");
  return assessmentId
    ? `${ROUTE_PATHS.studentAssessments}/${encodeURIComponent(assessmentId)}`
    : null;
}

type DeepLinkResolver = (role: PortalRole, item: NotificationItem) => string | null;

const ROUTE_RESOLVERS: Readonly<Record<string, DeepLinkResolver>> = {
  order_completed: resolveOrderRoute,
  order_rejected: resolveOrderRoute,
  order_created: resolveOrderRoute,
  teacher_application_approved: resolveTeacherApplicationRoute,
  teacher_application_rejected: resolveTeacherApplicationRoute,
  teacher_application_submitted: resolveTeacherApplicationRoute,
  lesson_new: resolveLessonRoute,
  lesson_ending: resolveLessonRoute,
  assessment_new: resolveAssessmentRoute,
  assessment_closing: resolveAssessmentRoute,
  device_change_decided: (role) =>
    role === "student" ? `${ROUTE_PATHS.account}?tab=devices` : null,
  device_change_requested: (role) => (isAdminRole(role) ? ROUTE_PATHS.adminDeviceRequests : null),
};

/**
 * Central internal-only notification deep-link mapper.
 * Never reads or navigates to server-supplied URLs; unknown types always return null.
 */
export function resolveNotificationDeepLink(
  role: PortalRole,
  item: NotificationItem,
): string | null {
  const resolver = Object.hasOwn(ROUTE_RESOLVERS, item.type)
    ? ROUTE_RESOLVERS[item.type]
    : undefined;
  return resolver ? resolver(role, item) : null;
}
