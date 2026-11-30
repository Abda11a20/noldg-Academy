import { describe, expect, it } from "vitest";
import { adaptAdminDashboard, adaptStudentDashboard, adaptTeacherDashboard } from "./dashboards";
import {
  buildMockTeacherDashboard,
  MOCK_ADMIN_DASHBOARD,
  MOCK_DASHBOARD_NOW,
  MOCK_STUDENT_DASHBOARD,
} from "../mocks/fixtures/dashboards";

describe("dashboard contracts and adapters", () => {
  it("adapts student dashboard payloads including wrapped data and partial widget omission", () => {
    const full = adaptStudentDashboard({ data: MOCK_STUDENT_DASHBOARD });
    expect(full.profile.name).toBe(MOCK_STUDENT_DASHBOARD.profile.name);
    expect(full.continueWatching).toHaveLength(1);

    const partial = adaptStudentDashboard({
      serverNow: MOCK_DASHBOARD_NOW,
      generatedAt: MOCK_DASHBOARD_NOW,
      profile: { name: "Student Partial", track: null },
    });
    expect(partial.stats).toBeUndefined();
    expect(partial.continueWatching).toEqual([]);
    expect(partial.openOrders).toEqual([]);
    expect(partial.myTeachers).toEqual([]);
  });

  it("rejects forbidden missedLessons field on student stats and invalid shapes", () => {
    expect(() =>
      adaptStudentDashboard({
        ...MOCK_STUDENT_DASHBOARD,
        stats: { ...MOCK_STUDENT_DASHBOARD.stats, missedLessons: 4 },
      }),
    ).toThrow(/RESPONSE_VALIDATION_FAILED|invalidResponse/);

    expect(() => adaptStudentDashboard({ broken: true })).toThrow();
  });

  it("adapts teacher dashboard payloads, rejects contact PII in latestSales, and rejects ledger balance fields", () => {
    const teacher = adaptTeacherDashboard(buildMockTeacherDashboard("course-physics-sec1", "30d"));
    expect(teacher.stats?.ratingAverage).toBeNull();
    expect(teacher.period).toBe("30d");

    expect(() =>
      adaptTeacherDashboard({
        ...buildMockTeacherDashboard(null, "7d"),
        latestSales: [
          {
            orderId: "order-1",
            studentDisplayName: "Mona",
            email: "leak@example.test",
            productName: "Algebra",
            amount: 500,
            fee: 50,
            net: 450,
            createdAt: MOCK_DASHBOARD_NOW,
          },
        ],
      }),
    ).toThrow();

    expect(() =>
      adaptTeacherDashboard({
        ...buildMockTeacherDashboard(null, "7d"),
        stats: { ...buildMockTeacherDashboard(null, "7d").stats, heldBalance: 900 },
      }),
    ).toThrow();
  });

  it("adapts admin dashboard payloads and rejects money totals or study data", () => {
    const admin = adaptAdminDashboard({ data: MOCK_ADMIN_DASHBOARD });
    expect(admin.counters?.ordersAwaiting).toBe(3);

    const partialAdmin = adaptAdminDashboard({
      serverNow: MOCK_DASHBOARD_NOW,
      generatedAt: MOCK_DASHBOARD_NOW,
    });
    expect(partialAdmin.counters).toBeUndefined();

    expect(() =>
      adaptAdminDashboard({
        ...MOCK_ADMIN_DASHBOARD,
        grossRevenue: 12000,
      }),
    ).toThrow();
  });
});
