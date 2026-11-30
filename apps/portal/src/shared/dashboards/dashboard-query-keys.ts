import type { QueryClient } from "@tanstack/react-query";

/** Shared React Query keys for student, teacher, and admin dashboards. */
export const DASHBOARD_QUERY_KEYS = {
  student: ["dashboard", "student"] as const,
  teacherRoot: ["dashboard", "teacher"] as const,
  teacher: (courseId: string | undefined, period: "today" | "7d" | "30d") =>
    ["dashboard", "teacher", { courseId: courseId ?? "all", period }] as const,
  admin: ["dashboard", "admin"] as const,
} as const;

const ORDER_NOTIFICATION_TYPES = new Set(["order_completed", "order_rejected", "order_created"]);
const STUDY_NOTIFICATION_TYPES = new Set([
  "lesson_new",
  "lesson_ending",
  "assessment_new",
  "assessment_closing",
]);
const ADMIN_QUEUE_NOTIFICATION_TYPES = new Set([
  "teacher_application_submitted",
  "teacher_application_approved",
  "teacher_application_rejected",
  "device_change_requested",
  "device_change_decided",
]);

/** Invalidates role dashboards impacted by an arriving live notification. */
export function invalidateDashboardsForNotification(
  queryClient: QueryClient,
  notificationType: string,
): void {
  if (ORDER_NOTIFICATION_TYPES.has(notificationType)) {
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEYS.student });
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEYS.teacherRoot });
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEYS.admin });
    return;
  }
  if (STUDY_NOTIFICATION_TYPES.has(notificationType)) {
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEYS.student });
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEYS.teacherRoot });
    return;
  }
  if (ADMIN_QUEUE_NOTIFICATION_TYPES.has(notificationType)) {
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEYS.admin });
  }
}
