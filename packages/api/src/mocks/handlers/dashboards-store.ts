import type { AdminDashboard, StudentDashboard } from "../../contracts/dashboards";
import { MOCK_ADMIN_DASHBOARD, MOCK_STUDENT_DASHBOARD } from "../fixtures/dashboards";

let studentDashboard: StudentDashboard = structuredClone(MOCK_STUDENT_DASHBOARD);
let adminDashboard: AdminDashboard = structuredClone(MOCK_ADMIN_DASHBOARD);

export function getMockStudentDashboardState(): StudentDashboard {
  return studentDashboard;
}

export function getMockAdminDashboardState(): AdminDashboard {
  return adminDashboard;
}

/** Updates student & admin mock dashboards when a student creates a new order. */
export function recordMockOrderCreatedForDashboards(order: {
  id: string;
  orderNumber?: string;
  productName: string;
  amount: number;
  expiresAt?: string | null;
}): void {
  const now = new Date().toISOString();
  const counters = adminDashboard.counters!;
  const today = adminDashboard.today!;
  adminDashboard = {
    ...adminDashboard,
    serverNow: now,
    generatedAt: now,
    counters: { ...counters, ordersAwaiting: counters.ordersAwaiting + 1 },
    today: { ...today, ordersCreated: today.ordersCreated + 1 },
  };
  studentDashboard = {
    ...studentDashboard,
    serverNow: now,
    generatedAt: now,
    openOrders: [
      {
        orderId: order.id,
        orderNumber: order.orderNumber ?? order.id,
        productName: order.productName,
        status: "awaiting_payment",
        amount: order.amount,
        expiresAt: order.expiresAt ?? null,
      },
      ...studentDashboard.openOrders,
    ],
  };
}

/** Updates student & admin mock dashboards when an admin approves a pending order. */
export function recordMockOrderApprovedForDashboards(orderId: string): void {
  const now = new Date().toISOString();
  const prevStats = studentDashboard.stats!;
  const counters = adminDashboard.counters!;
  const today = adminDashboard.today!;
  studentDashboard = {
    ...studentDashboard,
    serverNow: now,
    generatedAt: now,
    stats: { ...prevStats, lessonsAvailableNow: prevStats.lessonsAvailableNow + 1 },
    openOrders: studentDashboard.openOrders.filter((item) => item.orderId !== orderId),
  };
  adminDashboard = {
    ...adminDashboard,
    serverNow: now,
    generatedAt: now,
    counters: {
      ...counters,
      ordersAwaiting: Math.max(0, counters.ordersAwaiting - 1),
      ordersExpiringSoon:
        orderId === "order-awaiting-soon"
          ? Math.max(0, counters.ordersExpiringSoon - 1)
          : counters.ordersExpiringSoon,
    },
    today: { ...today, ordersApproved: today.ordersApproved + 1 },
  };
}

/** Updates admin dashboard counters when an admin rejects a pending order. */
export function recordMockOrderRejectedForDashboards(orderId: string): void {
  const now = new Date().toISOString();
  const counters = adminDashboard.counters!;
  const today = adminDashboard.today!;
  studentDashboard = {
    ...studentDashboard,
    serverNow: now,
    generatedAt: now,
    openOrders: studentDashboard.openOrders.filter((item) => item.orderId !== orderId),
  };
  adminDashboard = {
    ...adminDashboard,
    serverNow: now,
    generatedAt: now,
    counters: { ...counters, ordersAwaiting: Math.max(0, counters.ordersAwaiting - 1) },
    today: { ...today, ordersRejected: today.ordersRejected + 1 },
  };
}

/** Resets mutable student and admin mock dashboard state between tests. */
export function resetDashboardMockState(): void {
  studentDashboard = structuredClone(MOCK_STUDENT_DASHBOARD);
  adminDashboard = structuredClone(MOCK_ADMIN_DASHBOARD);
}
