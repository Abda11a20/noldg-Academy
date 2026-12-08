export const ROUTE_PATHS = {
  home: "/",
  login: "/login",
  register: "/register",
  studentRegister: "/register/student",
  teacherRegister: "/register/teacher",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  deviceBlocked: "/device-blocked",
  teacherPending: "/teacher/pending",
  accountSuspended: "/account-suspended",
  student: "/student",
  studentTeachers: "/student/teachers",
  studentLessons: "/student/lessons",
  studentLessonDetail: "/student/lessons/:lessonId",
  studentLessonQuiz: "/student/lessons/:lessonId/quiz",
  studentAssessments: "/student/assessments",
  studentResults: "/student/results",
  studentTeacherDetail: "/student/teachers/:teacherId",
  studentCheckout: "/student/checkout/:productId",
  studentPurchases: "/student/purchases",
  studentPurchaseDetail: "/student/purchases/:orderId",
  studentNotifications: "/student/notifications",
  teacher: "/teacher",
  teacherCourses: "/teacher/courses",
  teacherStudents: "/teacher/students",
  teacherStudentDetail: "/teacher/students/:studentId",
  teacherQuestions: "/teacher/questions",
  teacherEarnings: "/teacher/earnings",
  teacherCourse: "/teacher/courses/:courseId",
  teacherLessonNew: "/teacher/courses/:courseId/lessons/new",
  teacherLessonEdit: "/teacher/courses/:courseId/lessons/:lessonId",
  teacherNotifications: "/teacher/notifications",
  admin: "/admin",
  adminAcademic: "/admin/academic",
  adminTeachers: "/admin/teachers",
  adminOrders: "/admin/orders",
  adminOrderDetail: "/admin/orders/:orderId",
  adminManualOrder: "/admin/orders/new",
  adminTeacherApplication: "/admin/teachers/applications/:applicationId",
  adminStudents: "/admin/students",
  adminStudentDetail: "/admin/students/:studentId",
  adminDeviceRequests: "/admin/device-requests",
  adminFinance: "/admin/finance",
  adminFinanceStatement: "/admin/finance/statement",
  adminFinanceTeacherDetail: "/admin/finance/statement/teachers/:teacherId",
  adminSettings: "/admin/settings",
  adminAudit: "/admin/audit",
  adminAdmins: "/admin/admins",
  adminNotifications: "/admin/notifications",
  account: "/account",
  privacy: "/privacy",
  terms: "/terms",
  deleteAccount: "/delete-account",
  notFound: "/not-found",
  uiGallery: "/__ui",
  catchAll: "*",
} as const;

/** Builds a teacher discovery detail path while preserving current list parameters. */
export function getStudentTeacherPath(teacherId: string, search = ""): string {
  const path = ROUTE_PATHS.studentTeacherDetail.replace(
    ":teacherId",
    encodeURIComponent(teacherId),
  );
  return search ? `${path}?${search}` : path;
}

/** Builds a student lesson detail path for an opaque lesson identifier. */
export function getStudentLessonPath(lessonId: string): string {
  return ROUTE_PATHS.studentLessonDetail.replace(":lessonId", encodeURIComponent(lessonId));
}

/** Builds the student teacher detail destination for an opaque teacher identifier. */
export function getStudentTeacherBrowsePath(teacherId: string): string {
  return ROUTE_PATHS.studentTeacherDetail.replace(":teacherId", encodeURIComponent(teacherId));
}

/** Builds the lazy checkout placeholder path for a product identifier. */
export function getStudentCheckoutPath(productId: string): string {
  return ROUTE_PATHS.studentCheckout.replace(":productId", encodeURIComponent(productId));
}

/** Builds the student purchase history route. */
export function getStudentPurchasesPath(): string {
  return ROUTE_PATHS.studentPurchases;
}

/** Builds a student purchase detail route for an opaque order identifier. */
export function getStudentPurchasePath(orderId: string): string {
  return ROUTE_PATHS.studentPurchaseDetail.replace(":orderId", encodeURIComponent(orderId));
}

/** Builds the admin order detail route for an opaque order identifier. */
export function getAdminOrderPath(orderId: string): string {
  return ROUTE_PATHS.adminOrderDetail.replace(":orderId", encodeURIComponent(orderId));
}

/** Builds the teacher course route for an opaque course identifier. */
export function getTeacherCoursePath(courseId: string): string {
  return ROUTE_PATHS.teacherCourse.replace(":courseId", encodeURIComponent(courseId));
}

/** Builds the new teacher lesson route for a course identifier. */
export function getNewTeacherLessonPath(courseId: string): string {
  return ROUTE_PATHS.teacherLessonNew.replace(":courseId", encodeURIComponent(courseId));
}

/** Builds an existing teacher lesson route for course and lesson identifiers. */
export function getTeacherLessonPath(courseId: string, lessonId: string): string {
  return ROUTE_PATHS.teacherLessonEdit
    .replace(":courseId", encodeURIComponent(courseId))
    .replace(":lessonId", encodeURIComponent(lessonId));
}

/** Returns the role-scoped notifications center path. */
export function getNotificationsPathForRole(
  role: "student" | "teacher" | "admin" | "super_admin",
): string {
  if (role === "student") return ROUTE_PATHS.studentNotifications;
  if (role === "teacher") return ROUTE_PATHS.teacherNotifications;
  return ROUTE_PATHS.adminNotifications;
}

/** Builds an admin student detail route for an opaque student identifier. */
export function getAdminStudentPath(studentId: string): string {
  return ROUTE_PATHS.adminStudentDetail.replace(":studentId", encodeURIComponent(studentId));
}

/** Builds an admin teacher application detail route for an opaque application identifier. */
export function getAdminTeacherApplicationPath(applicationId: string): string {
  return ROUTE_PATHS.adminTeacherApplication.replace(
    ":applicationId",
    encodeURIComponent(applicationId),
  );
}

/** Builds a teacher student detail route for an opaque student identifier. */
export function getTeacherStudentPath(studentId: string): string {
  return ROUTE_PATHS.teacherStudentDetail.replace(":studentId", encodeURIComponent(studentId));
}

/** Builds a teacher assessment results route for course and assessment identifiers. */
export function getTeacherAssessmentResultsPath(courseId: string, assessmentId: string): string {
  return `${getTeacherCoursePath(courseId)}/assessments/${encodeURIComponent(assessmentId)}/results`;
}

/** Builds a super-admin per-teacher finance statement path, optionally preserving query filters. */
export function getAdminFinanceTeacherPath(teacherId: string, search = ""): string {
  const path = ROUTE_PATHS.adminFinanceTeacherDetail.replace(
    ":teacherId",
    encodeURIComponent(teacherId),
  );
  return search ? `${path}?${search}` : path;
}
