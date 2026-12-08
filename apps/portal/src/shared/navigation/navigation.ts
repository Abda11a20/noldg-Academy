import type { IconName } from "@noldg/ui";
import type { PortalRole } from "../auth/auth-store";
import { isPlayStoreApp } from "../platform/play-store";
import { ROUTE_PATHS } from "./routes";

export interface NavigationItem {
  id: string;
  icon: IconName;
  labelKey:
    | "navigation.studentHome"
    | "navigation.studentTeachers"
    | "navigation.teacherDashboard"
    | "navigation.teacherHome"
    | "navigation.teacherStudents"
    | "navigation.adminHome"
    | "navigation.academic"
    | "navigation.teachers"
    | "navigation.studentPurchases"
    | "navigation.adminOrders"
    | "navigation.studentLessons"
    | "navigation.studentAssessments"
    | "navigation.studentResults"
    | "navigation.teacherQuestionBank"
    | "navigation.teacherEarnings"
    | "navigation.notifications"
    | "navigation.account"
    | "navigation.adminStudents"
    | "navigation.adminDeviceRequests"
    | "navigation.adminFinance"
    | "navigation.adminSettings"
    | "navigation.adminAudit"
    | "navigation.adminAdmins";
  route: string;
  allowedRoles: readonly PortalRole[];
  enabled: boolean;
}

const adminRoles = ["admin", "super_admin"] as const;
const superAdminOnly = ["super_admin"] as const;

function item(
  id: string,
  icon: IconName,
  labelKey: NavigationItem["labelKey"],
  route: string,
  allowedRoles: readonly PortalRole[],
): NavigationItem {
  return { id, icon, labelKey, route, allowedRoles, enabled: true };
}

const navigationItems: readonly NavigationItem[] = [
  item("student-home", "home", "navigation.studentHome", ROUTE_PATHS.student, ["student"]),
  item("student-teachers", "users", "navigation.studentTeachers", ROUTE_PATHS.studentTeachers, [
    "student",
  ]),
  item("student-lessons", "bookMarked", "navigation.studentLessons", ROUTE_PATHS.studentLessons, [
    "student",
  ]),
  item(
    "student-assessments",
    "clipboardCheck",
    "navigation.studentAssessments",
    ROUTE_PATHS.studentAssessments,
    ["student"],
  ),
  item("student-results", "award", "navigation.studentResults", ROUTE_PATHS.studentResults, [
    "student",
  ]),
  item(
    "student-purchases",
    "shoppingBag",
    "navigation.studentPurchases",
    ROUTE_PATHS.studentPurchases,
    ["student"],
  ),
  item(
    "student-notifications",
    "bell",
    "navigation.notifications",
    ROUTE_PATHS.studentNotifications,
    ["student"],
  ),
  item("student-account", "user", "navigation.account", ROUTE_PATHS.account, ["student"]),
  item("teacher-dashboard", "home", "navigation.teacherDashboard", ROUTE_PATHS.teacher, [
    "teacher",
  ]),
  item("teacher-home", "bookMarked", "navigation.teacherHome", ROUTE_PATHS.teacherCourses, [
    "teacher",
  ]),
  item(
    "teacher-students",
    "graduationCap",
    "navigation.teacherStudents",
    ROUTE_PATHS.teacherStudents,
    ["teacher"],
  ),
  item(
    "teacher-question-bank",
    "book",
    "navigation.teacherQuestionBank",
    ROUTE_PATHS.teacherQuestions,
    ["teacher"],
  ),
  item("teacher-earnings", "wallet", "navigation.teacherEarnings", ROUTE_PATHS.teacherEarnings, [
    "teacher",
  ]),
  item(
    "teacher-notifications",
    "bell",
    "navigation.notifications",
    ROUTE_PATHS.teacherNotifications,
    ["teacher"],
  ),
  item("teacher-account", "settings", "navigation.account", ROUTE_PATHS.account, ["teacher"]),
  item("admin-home", "home", "navigation.adminHome", ROUTE_PATHS.admin, adminRoles),
  item("admin-academic", "book", "navigation.academic", ROUTE_PATHS.adminAcademic, adminRoles),
  item("admin-teachers", "users", "navigation.teachers", ROUTE_PATHS.adminTeachers, adminRoles),
  item("admin-orders", "wallet", "navigation.adminOrders", ROUTE_PATHS.adminOrders, adminRoles),
  item(
    "admin-students",
    "graduationCap",
    "navigation.adminStudents",
    ROUTE_PATHS.adminStudents,
    adminRoles,
  ),
  item(
    "admin-device-requests",
    "lock",
    "navigation.adminDeviceRequests",
    ROUTE_PATHS.adminDeviceRequests,
    adminRoles,
  ),
  item(
    "admin-finance",
    "wallet",
    "navigation.adminFinance",
    ROUTE_PATHS.adminFinance,
    superAdminOnly,
  ),
  item(
    "admin-settings",
    "settings",
    "navigation.adminSettings",
    ROUTE_PATHS.adminSettings,
    superAdminOnly,
  ),
  item("admin-audit", "file", "navigation.adminAudit", ROUTE_PATHS.adminAudit, superAdminOnly),
  item("admin-admins", "users", "navigation.adminAdmins", ROUTE_PATHS.adminAdmins, superAdminOnly),
  item(
    "admin-notifications",
    "bell",
    "navigation.notifications",
    ROUTE_PATHS.adminNotifications,
    adminRoles,
  ),
  item("admin-account", "settings", "navigation.account", ROUTE_PATHS.account, adminRoles),
];

const MOBILE_TAB_IDS_BY_ROLE: Readonly<Record<PortalRole, readonly string[]>> = {
  student: [
    "student-home",
    "student-teachers",
    "student-lessons",
    "student-assessments",
    "student-account",
  ],
  teacher: [
    "teacher-dashboard",
    "teacher-home",
    "teacher-students",
    "teacher-question-bank",
    "teacher-account",
  ],
  admin: ["admin-home", "admin-orders", "admin-teachers", "admin-students", "admin-account"],
  super_admin: ["admin-home", "admin-admins", "admin-settings", "admin-audit", "admin-account"],
};

/** Selects enabled navigation entries assigned to the current user role. */
export function getNavigationForRole(role: PortalRole): readonly NavigationItem[] {
  const playStoreMode = isPlayStoreApp();
  return navigationItems.filter(
    (item) =>
      item.enabled &&
      item.allowedRoles.includes(role) &&
      (!playStoreMode || item.id !== "student-purchases"),
  );
}

const MOBILE_ICON_OVERRIDES: Readonly<Record<string, IconName>> = {
  "student-teachers": "layoutGrid",
  "student-lessons": "bookMarked",
  "student-assessments": "fileText",
  "student-account": "user",
  "teacher-home": "bookMarked",
  "teacher-students": "users",
  "teacher-question-bank": "fileText",
  "teacher-account": "user",
  "admin-teachers": "layoutGrid",
  "admin-students": "user",
  "admin-audit": "fileText",
  "admin-account": "menu",
};

/** Selects the 5 primary mobile & APK bottom tab bar entries with exact mobile sheet icons. */
export function getMobileBottomTabsForRole(role: PortalRole): readonly NavigationItem[] {
  const allowed = getNavigationForRole(role);
  const tabIds = MOBILE_TAB_IDS_BY_ROLE[role];
  return tabIds
    .map((id) => allowed.find((item) => item.id === id))
    .filter((item): item is NavigationItem => Boolean(item))
    .map((item) => {
      const mobileIcon = MOBILE_ICON_OVERRIDES[item.id];
      return mobileIcon ? { ...item, icon: mobileIcon } : item;
    });
}
