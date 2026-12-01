import { afterEach, describe, expect, it, vi } from "vitest";
import { getAdminDashboard, getStudentDashboard, getTeacherDashboard } from "./dashboards";
import { approveOrder, createOrder, rejectOrder } from "./orders";
import { mockActiveStudentSession, resetMockActiveStudentSession } from "../mocks/state";

afterEach(() => {
  resetMockActiveStudentSession();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("dashboard endpoints (mock mode)", () => {
  it("loads student and admin dashboards and syncs order creation, approval, and rejection", async () => {
    const student = await getStudentDashboard();
    expect(student.stats?.lessonsAvailableNow).toBe(9);

    const adminBefore = await getAdminDashboard();
    expect(adminBefore.counters?.ordersAwaiting).toBe(3);

    const created = await createOrder(
      { productId: "product-introduction", paymentMethod: "instapay", senderRef: "01012345678" },
      "idem-dashboard-order-1",
    );
    const adminAfterCreate = await getAdminDashboard();
    expect(adminAfterCreate.counters?.ordersAwaiting).toBe(4);
    expect(adminAfterCreate.today?.ordersCreated).toBe(7);

    await approveOrder("order-awaiting-soon");
    const studentAfterApprove = await getStudentDashboard();
    expect(studentAfterApprove.stats?.lessonsAvailableNow).toBe(10);
    expect(studentAfterApprove.openOrders.some((o) => o.orderId === "order-awaiting-soon")).toBe(
      false,
    );

    await rejectOrder(created.id, "Duplicate transfer");
    const adminAfterReject = await getAdminDashboard();
    expect(adminAfterReject.today?.ordersApproved).toBe(5);
    expect(adminAfterReject.today?.ordersRejected).toBe(2);
  });

  it("loads teacher dashboard across default, course, and period query filters", async () => {
    const controller = new AbortController();
    const teacherDefault = await getTeacherDashboard(undefined, controller.signal);
    expect(teacherDefault.period).toBe("7d");
    expect(teacherDefault.stats?.ratingAverage).toBe(4.7);

    const teacherPhysics = await getTeacherDashboard(
      { courseId: "course-physics-sec1", period: "today" },
      controller.signal,
    );
    expect(teacherPhysics.courseId).toBe("course-physics-sec1");
    expect(teacherPhysics.stats?.ratingAverage).toBeNull();

    expect((await getStudentDashboard(controller.signal)).profile.name).toBeTruthy();
    expect((await getAdminDashboard(controller.signal)).counters?.ordersAwaiting).toBe(3);
  });

  it("returns an empty dashboard for a newly registered student", async () => {
    mockActiveStudentSession.isNewlyRegistered = true;
    mockActiveStudentSession.name = "Fresh Student";
    const empty = await getStudentDashboard();
    expect(empty.profile.name).toBe("Fresh Student");
    expect(empty.openOrders).toEqual([]);
    expect(empty.myTeachers).toEqual([]);
  });

  it("blocks all dashboard endpoints cleanly in live mode when capabilities are disabled", async () => {
    vi.stubEnv("VITE_API_MODE", "live");
    vi.stubEnv("VITE_DASHBOARD_CAP_STUDENT", "false");
    vi.stubEnv("VITE_DASHBOARD_CAP_TEACHER", "false");
    vi.stubEnv("VITE_DASHBOARD_CAP_ADMIN", "false");
    vi.resetModules();
    const live = await import("./dashboards");
    await expect(live.getStudentDashboard()).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(live.getTeacherDashboard()).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(live.getAdminDashboard()).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
  });
});
