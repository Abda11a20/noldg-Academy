import type { PortalRole } from "../auth/auth-store";
import { ROUTE_PATHS } from "./routes";

const TOP_LEVEL_ROUTES_BY_ROLE: Readonly<Record<PortalRole, ReadonlySet<string>>> = {
  student: new Set<string>([
    ROUTE_PATHS.student,
    ROUTE_PATHS.studentTeachers,
    ROUTE_PATHS.studentLessons,
    ROUTE_PATHS.studentAssessments,
    ROUTE_PATHS.studentResults,
    ROUTE_PATHS.account,
  ]),
  teacher: new Set<string>([
    ROUTE_PATHS.teacher,
    ROUTE_PATHS.teacherCourses,
    ROUTE_PATHS.teacherStudents,
    ROUTE_PATHS.teacherQuestions,
    ROUTE_PATHS.account,
  ]),
  admin: new Set<string>([
    ROUTE_PATHS.admin,
    ROUTE_PATHS.adminOrders,
    ROUTE_PATHS.adminTeachers,
    ROUTE_PATHS.adminStudents,
    ROUTE_PATHS.account,
  ]),
  super_admin: new Set<string>([
    ROUTE_PATHS.admin,
    ROUTE_PATHS.adminAdmins,
    ROUTE_PATHS.adminSettings,
    ROUTE_PATHS.adminAudit,
    ROUTE_PATHS.account,
  ]),
};

export type MobileBackHeaderTitleKey =
  | "mobileHeaders.teacher"
  | "mobileHeaders.checkout"
  | "mobileHeaders.orderDetail"
  | "mobileHeaders.lesson"
  | "mobileHeaders.assessment"
  | "mobileHeaders.result"
  | "mobileHeaders.purchases"
  | "mobileHeaders.notifications"
  | "mobileHeaders.course"
  | "mobileHeaders.lessonNew"
  | "mobileHeaders.lessonEdit"
  | "mobileHeaders.assessmentNew"
  | "mobileHeaders.assessmentEdit"
  | "mobileHeaders.assessmentResults"
  | "mobileHeaders.attemptDetail"
  | "mobileHeaders.studentDetail"
  | "mobileHeaders.earnings"
  | "mobileHeaders.adminOrderDetail"
  | "mobileHeaders.adminManualOrder"
  | "mobileHeaders.adminTeacherApplication"
  | "mobileHeaders.adminStudentDetail"
  | "mobileHeaders.adminDeviceRequests"
  | "mobileHeaders.adminAcademic"
  | "mobileHeaders.adminFinance"
  | "mobileHeaders.adminFinanceStatement"
  | "mobileHeaders.adminFinanceTeacher"
  | "mobileHeaders.adminOrders"
  | "mobileHeaders.adminTeachers"
  | "mobileHeaders.adminStudents";

/** Determines whether a role route displays the 5-tab mobile bottom bar (false on inner detail/editor flows). */
export function isTopLevelMobileRoute(role: PortalRole, pathname: string): boolean {
  return TOP_LEVEL_ROUTES_BY_ROLE[role].has(pathname);
}

function resolveStudentMobileHeaderKey(pathname: string): MobileBackHeaderTitleKey | null {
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

function resolveTeacherCourseChildHeaderKey(segments: readonly string[]): MobileBackHeaderTitleKey {
  if (segments[3] === "lessons") {
    return segments[4] === "new" ? "mobileHeaders.lessonNew" : "mobileHeaders.lessonEdit";
  }
  if (segments[3] === "assessments") {
    if (segments[4] === "new") return "mobileHeaders.assessmentNew";
    if (segments[5] === "edit") return "mobileHeaders.assessmentEdit";
    return segments.length >= 7 ? "mobileHeaders.attemptDetail" : "mobileHeaders.assessmentResults";
  }
  return "mobileHeaders.course";
}

function resolveTeacherMobileHeaderKey(pathname: string): MobileBackHeaderTitleKey | null {
  if (pathname === ROUTE_PATHS.teacherEarnings) return "mobileHeaders.earnings";
  if (pathname === ROUTE_PATHS.teacherNotifications) return "mobileHeaders.notifications";
  if (pathname.startsWith(`${ROUTE_PATHS.teacherStudents}/`)) return "mobileHeaders.studentDetail";
  if (pathname.startsWith(`${ROUTE_PATHS.teacherCourses}/`)) {
    return resolveTeacherCourseChildHeaderKey(pathname.split("/").filter(Boolean));
  }
  return null;
}

const ADMIN_EXACT_HEADER_MAP: Readonly<Record<string, MobileBackHeaderTitleKey>> = {
  [ROUTE_PATHS.adminManualOrder]: "mobileHeaders.adminManualOrder",
  [ROUTE_PATHS.adminDeviceRequests]: "mobileHeaders.adminDeviceRequests",
  [ROUTE_PATHS.adminAcademic]: "mobileHeaders.adminAcademic",
  [ROUTE_PATHS.adminFinance]: "mobileHeaders.adminFinance",
  [ROUTE_PATHS.adminFinanceStatement]: "mobileHeaders.adminFinanceStatement",
  [ROUTE_PATHS.adminNotifications]: "mobileHeaders.notifications",
};

const SUPER_ADMIN_DRILLDOWN_HEADER_MAP: Readonly<Record<string, MobileBackHeaderTitleKey>> = {
  [ROUTE_PATHS.adminOrders]: "mobileHeaders.adminOrders",
  [ROUTE_PATHS.adminTeachers]: "mobileHeaders.adminTeachers",
  [ROUTE_PATHS.adminStudents]: "mobileHeaders.adminStudents",
};

function resolveAdminMobileHeaderKey(
  role: "admin" | "super_admin",
  pathname: string,
): MobileBackHeaderTitleKey | null {
  if (ADMIN_EXACT_HEADER_MAP[pathname]) return ADMIN_EXACT_HEADER_MAP[pathname];
  if (role === "super_admin" && SUPER_ADMIN_DRILLDOWN_HEADER_MAP[pathname]) {
    return SUPER_ADMIN_DRILLDOWN_HEADER_MAP[pathname];
  }
  if (pathname.startsWith(`${ROUTE_PATHS.adminOrders}/`)) return "mobileHeaders.adminOrderDetail";
  if (pathname.startsWith("/admin/teachers/applications/")) {
    return "mobileHeaders.adminTeacherApplication";
  }
  if (pathname.startsWith(`${ROUTE_PATHS.adminStudents}/`))
    return "mobileHeaders.adminStudentDetail";
  if (pathname.startsWith("/admin/finance/statement/teachers/")) {
    return "mobileHeaders.adminFinanceTeacher";
  }
  return null;
}

/** Resolves the clean mobile back-header title for inner pages across every portal role. */
export function resolveRoleMobileHeaderKey(
  role: PortalRole,
  pathname: string,
): MobileBackHeaderTitleKey | null {
  if (role === "student") return resolveStudentMobileHeaderKey(pathname);
  if (role === "teacher") return resolveTeacherMobileHeaderKey(pathname);
  return resolveAdminMobileHeaderKey(role, pathname);
}
