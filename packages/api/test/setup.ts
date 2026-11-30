import { afterAll, afterEach, beforeAll } from "vitest";
import { nodeServer } from "../src/mocks/node";
import { resetAuthMockState } from "../src/mocks/handlers/auth";
import { resetAdminMockState } from "../src/mocks/handlers/admin";
import { resetCatalogMockState } from "../src/mocks/handlers/catalog";
import { resetOrderMockState } from "../src/mocks/handlers/orders";
import { resetLearningMockState } from "../src/mocks/handlers/learning";
import { resetAttemptMockState } from "../src/mocks/handlers/attempts";
import { resetDashboardMockState } from "../src/mocks/handlers/dashboards-store";
import { resetTeacherStudentsMockState } from "../src/mocks/handlers/teacher-students-store";

beforeAll(() => nodeServer.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  nodeServer.resetHandlers();
  resetAuthMockState();
  resetAdminMockState();
  resetCatalogMockState();
  resetOrderMockState();
  resetLearningMockState();
  resetAttemptMockState();
  resetDashboardMockState();
  resetTeacherStudentsMockState();
});
afterAll(() => nodeServer.close());
