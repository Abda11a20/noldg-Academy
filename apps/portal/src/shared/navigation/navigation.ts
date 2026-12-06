import type { IconName } from "@noldg/ui";
import type { PortalRole } from "../auth/auth-store";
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

const navigationItems: readonly NavigationItem[] = [
  {
    id: "student-home",
    icon: "home",
    labelKey: "navigation.studentHome",
    route: ROUTE_PATHS.student,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "student-teachers",
    icon: "users",
    labelKey: "navigation.studentTeachers",
    route: ROUTE_PATHS.studentTeachers,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "student-lessons",
    icon: "bookMarked",
    labelKey: "navigation.studentLessons",
    route: ROUTE_PATHS.studentLessons,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "student-assessments",
    icon: "clipboardCheck",
    labelKey: "navigation.studentAssessments",
    route: ROUTE_PATHS.studentAssessments,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "student-results",
    icon: "award",
    labelKey: "navigation.studentResults",
    route: ROUTE_PATHS.studentResults,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "student-purchases",
    icon: "shoppingBag",
    labelKey: "navigation.studentPurchases",
    route: ROUTE_PATHS.studentPurchases,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "student-notifications",
    icon: "bell",
    labelKey: "navigation.notifications",
    route: ROUTE_PATHS.studentNotifications,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "student-account",
    icon: "user",
    labelKey: "navigation.account",
    route: ROUTE_PATHS.account,
    allowedRoles: ["student"],
    enabled: true,
  },
  {
    id: "teacher-dashboard",
    icon: "home",
    labelKey: "navigation.teacherDashboard",
    route: ROUTE_PATHS.teacher,
    allowedRoles: ["teacher"],
    enabled: true,
  },
  {
    id: "teacher-home",
    icon: "bookMarked",
    labelKey: "navigation.teacherHome",
    route: ROUTE_PATHS.teacherCourses,
    allowedRoles: ["teacher"],
    enabled: true,
  },
  {
    id: "teacher-students",
    icon: "graduationCap",
    labelKey: "navigation.teacherStudents",
    route: ROUTE_PATHS.teacherStudents,
    allowedRoles: ["teacher"],
    enabled: true,
  },
  {
    id: "teacher-question-bank",
    icon: "book",
    labelKey: "navigation.teacherQuestionBank",
    route: ROUTE_PATHS.teacherQuestions,
    allowedRoles: ["teacher"],
    enabled: true,
  },
  {
    id: "teacher-earnings",
    icon: "wallet",
    labelKey: "navigation.teacherEarnings",
    route: ROUTE_PATHS.teacherEarnings,
    allowedRoles: ["teacher"],
    enabled: true,
  },
  {
    id: "teacher-notifications",
    icon: "bell",
    labelKey: "navigation.notifications",
    route: ROUTE_PATHS.teacherNotifications,
    allowedRoles: ["teacher"],
    enabled: true,
  },
  {
    id: "teacher-account",
    icon: "settings",
    labelKey: "navigation.account",
    route: ROUTE_PATHS.account,
    allowedRoles: ["teacher"],
    enabled: true,
  },
  {
    id: "admin-home",
    icon: "home",
    labelKey: "navigation.adminHome",
    route: ROUTE_PATHS.admin,
    allowedRoles: adminRoles,
    enabled: true,
  },
  {
    id: "admin-academic",
    icon: "book",
    labelKey: "navigation.academic",
    route: ROUTE_PATHS.adminAcademic,
    allowedRoles: adminRoles,
    enabled: true,
  },
  {
    id: "admin-teachers",
    icon: "users",
    labelKey: "navigation.teachers",
    route: ROUTE_PATHS.adminTeachers,
    allowedRoles: adminRoles,
    enabled: true,
  },
  {
    id: "admin-orders",
    icon: "wallet",
    labelKey: "navigation.adminOrders",
    route: ROUTE_PATHS.adminOrders,
    allowedRoles: adminRoles,
    enabled: true,
  },
  {
    id: "admin-students",
    icon: "graduationCap",
    labelKey: "navigation.adminStudents",
    route: ROUTE_PATHS.adminStudents,
    allowedRoles: adminRoles,
    enabled: true,
  },
  {
    id: "admin-device-requests",
    icon: "lock",
    labelKey: "navigation.adminDeviceRequests",
    route: ROUTE_PATHS.adminDeviceRequests,
    allowedRoles: adminRoles,
    enabled: true,
  },
  {
    id: "admin-finance",
    icon: "wallet",
    labelKey: "navigation.adminFinance",
    route: ROUTE_PATHS.adminFinance,
    allowedRoles: superAdminOnly,
    enabled: true,
  },
  {
    id: "admin-settings",
    icon: "settings",
    labelKey: "navigation.adminSettings",
    route: ROUTE_PATHS.adminSettings,
    allowedRoles: superAdminOnly,
    enabled: true,
  },
  {
    id: "admin-audit",
    icon: "file",
    labelKey: "navigation.adminAudit",
    route: ROUTE_PATHS.adminAudit,
    allowedRoles: superAdminOnly,
    enabled: true,
  },
  {
    id: "admin-admins",
    icon: "users",
    labelKey: "navigation.adminAdmins",
    route: ROUTE_PATHS.adminAdmins,
    allowedRoles: superAdminOnly,
    enabled: true,
  },
  {
    id: "admin-notifications",
    icon: "bell",
    labelKey: "navigation.notifications",
    route: ROUTE_PATHS.adminNotifications,
    allowedRoles: adminRoles,
    enabled: true,
  },
  {
    id: "admin-account",
    icon: "settings",
    labelKey: "navigation.account",
    route: ROUTE_PATHS.account,
    allowedRoles: adminRoles,
    enabled: true,
  },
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

/** Selects enabled navigation entries assigned to the current user role.
 * @param role Authenticated user's role.
 * @returns Allowed navigation entries in display order.
 */
export function getNavigationForRole(role: PortalRole): readonly NavigationItem[] {
  return navigationItems.filter((item) => item.enabled && item.allowedRoles.includes(role));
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
