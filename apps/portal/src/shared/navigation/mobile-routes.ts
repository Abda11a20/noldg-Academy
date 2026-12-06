import { ROUTE_PATHS } from "./routes";

const STUDENT_TOP_LEVEL_TAB_ROUTES = new Set<string>([
  ROUTE_PATHS.student,
  ROUTE_PATHS.studentTeachers,
  ROUTE_PATHS.studentLessons,
  ROUTE_PATHS.studentAssessments,
  ROUTE_PATHS.studentResults,
  ROUTE_PATHS.account,
]);

export type MobileBackHeaderTitleKey =
  | "mobileHeaders.teacher"
  | "mobileHeaders.checkout"
  | "mobileHeaders.orderDetail"
  | "mobileHeaders.lesson"
  | "mobileHeaders.assessment"
  | "mobileHeaders.result"
  | "mobileHeaders.purchases"
  | "mobileHeaders.notifications";

/** Determines whether a student route shows the 5-tab mobile bottom bar (false on inner detail/checkout/attempt flows). */
export function isStudentTopLevelMobileRoute(pathname: string): boolean {
  return STUDENT_TOP_LEVEL_TAB_ROUTES.has(pathname);
}

/** Resolves the clean mobile back-header title for student inner pages. */
export function resolveStudentMobileHeaderKey(pathname: string): MobileBackHeaderTitleKey | null {
  if (pathname === ROUTE_PATHS.studentPurchases) return "mobileHeaders.purchases";
  if (pathname.startsWith(`${ROUTE_PATHS.studentPurchases}/`)) return "mobileHeaders.orderDetail";
  if (pathname.startsWith(`${ROUTE_PATHS.studentTeachers}/`)) return "mobileHeaders.teacher";
  if (pathname.startsWith("/student/checkout/")) return "mobileHeaders.checkout";
  if (pathname.startsWith(`${ROUTE_PATHS.studentLessons}/`)) return "mobileHeaders.lesson";
  if (pathname.startsWith(`${ROUTE_PATHS.studentAssessments}/`)) return "mobileHeaders.assessment";
  if (pathname.startsWith("/student/attempts/") && pathname.endsWith("/result")) {
    return "mobileHeaders.result";
  }
  if (pathname === ROUTE_PATHS.studentNotifications) return "mobileHeaders.notifications";
  return null;
}
