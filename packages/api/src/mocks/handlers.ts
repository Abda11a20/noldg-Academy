import type { RequestHandler } from "msw";
import { authHandlers } from "./handlers/auth";
import { adminHandlers } from "./handlers/admin";
import { catalogHandlers } from "./handlers/catalog";
import { browseHandlers } from "./handlers/browse";
import { orderHandlers } from "./handlers/orders";
import { learningHandlers } from "./handlers/learning";
import { assessmentHandlers } from "./handlers/assessments";
import { attemptHandlers } from "./handlers/attempts";
import { notificationHandlers } from "./handlers/notifications";
import { accountHandlers } from "./handlers/account";
import { dashboardHandlers } from "./handlers/dashboards";
import { teacherStudentHandlers } from "./handlers/teacher-students";
import { financeHandlers } from "./handlers/finance";
import { settingsAuditHandlers } from "./handlers/settings-audit";

/** Initial mock handler list; domain handlers are added with their API modules. */
export const handlers: RequestHandler[] = [
  ...authHandlers,
  ...adminHandlers,
  ...catalogHandlers,
  ...browseHandlers,
  ...orderHandlers,
  ...learningHandlers,
  ...assessmentHandlers,
  ...attemptHandlers,
  ...notificationHandlers,
  ...accountHandlers,
  ...dashboardHandlers,
  ...teacherStudentHandlers,
  ...financeHandlers,
  ...settingsAuditHandlers,
];
