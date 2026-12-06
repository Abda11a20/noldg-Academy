import { ROUTE_PATHS } from "./routes";

const STUDENT_TOP_LEVEL_TAB_ROUTES = new Set<string>([
  ROUTE_PATHS.student,
  ROUTE_PATHS.studentTeachers,
  ROUTE_PATHS.studentLessons,
  ROUTE_PATHS.studentAssessments,
  ROUTE_PATHS.studentResults,
  ROUTE_PATHS.account,
]);

const TEACHER_TOP_LEVEL_TAB_ROUTES = new Set<string>([
  ROUTE_PATHS.teacher,
  ROUTE_PATHS.teacherCourses,
  ROUTE_PATHS.teacherStudents,
  ROUTE_PATHS.teacherQuestions,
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
  | "mobileHeaders.notifications"
  | "mobileHeaders.course"
  | "mobileHeaders.lessonNew"
  | "mobileHeaders.lessonEdit"
  | "mobileHeaders.assessmentNew"
  | "mobileHeaders.assessmentEdit"
  | "mobileHeaders.assessmentResults"
  | "mobileHeaders.attemptDetail"
  | "mobileHeaders.studentDetail"
  | "mobileHeaders.earnings";

/** Determines whether a student route shows the 5-tab mobile bottom bar (false on inner detail/checkout/attempt flows). */
export function isStudentTopLevelMobileRoute(pathname: string): boolean {
  return STUDENT_TOP_LEVEL_TAB_ROUTES.has(pathname);
}

/** Determines whether a teacher route shows the 5-tab mobile bottom bar (false on inner course/lesson/assessment/student/earnings views). */
export function isTeacherTopLevelMobileRoute(pathname: string): boolean {
  return TEACHER_TOP_LEVEL_TAB_ROUTES.has(pathname);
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

/** Resolves the clean mobile back-header title for teacher inner pages. */
export function resolveTeacherMobileHeaderKey(pathname: string): MobileBackHeaderTitleKey | null {
  if (pathname === ROUTE_PATHS.teacherEarnings) return "mobileHeaders.earnings";
  if (pathname === ROUTE_PATHS.teacherNotifications) return "mobileHeaders.notifications";
  if (pathname.startsWith(`${ROUTE_PATHS.teacherStudents}/`)) return "mobileHeaders.studentDetail";
  if (pathname.startsWith(`${ROUTE_PATHS.teacherCourses}/`)) {
    const segments = pathname.split("/").filter(Boolean);
    return resolveTeacherCourseChildHeaderKey(segments);
  }
  return null;
}
