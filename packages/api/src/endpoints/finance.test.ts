import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  adaptFinanceBreakdown,
  adaptFinanceLedgerList,
  adaptFinanceSeries,
  adaptFinanceSummary,
  adaptFinanceTeacherStatement,
  adaptLiveLedgerList,
  adaptTeacherEarnings,
} from "../adapters/finance";
import { tokenStore } from "../auth/token-store";
import { capabilities } from "../config/capabilities";
import { API_BASE_URL } from "../constants/http";
import {
  getFinanceBreakdown,
  getFinanceSeries,
  getFinanceSummary,
  getFinanceTeacherStatement,
  getTeacherEarnings,
  listFinanceLedger,
} from "./finance";
import { login } from "./auth";
import { AUTH_SCENARIO_EMAILS, MOCK_ACCESS_TOKEN } from "../mocks/fixtures/auth";
import { resetAuthMockState } from "../mocks/handlers/auth";
import { nodeServer } from "../mocks/node";

beforeEach(() => {
  resetAuthMockState();
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
});

afterEach(() => {
  resetAuthMockState();
  tokenStore.clear();
});

describe("finance contracts and adapters", () => {
  it("rejects forbidden balances, payouts, and PII fields in strict schemas", () => {
    expect(() =>
      adaptFinanceSummary({
        grossSales: 100,
        platformFee: 15,
        teachersShare: 85,
        ordersCount: 1,
        averageOrderValue: 100,
        approvalRatePercent: 100,
        activeStudents: 1,
        generatedAt: "2026-11-30T10:00:00.000Z",
        serverNow: "2026-11-30T10:00:00.000Z",
        heldBalance: 50,
      }),
    ).toThrow();
    expect(() => adaptFinanceSeries({ metric: "invalid", points: [] })).toThrow();
    expect(() => adaptFinanceBreakdown({ by: "unknown", rows: [] })).toThrow();
    expect(() => adaptFinanceLedgerList({ items: "bad" })).toThrow();
    expect(() => adaptFinanceTeacherStatement({ teacher: null })).toThrow();
    expect(() =>
      adaptTeacherEarnings({
        summary: {
          grossSales: 500,
          platformFee: 75,
          netAmount: 425,
          commissionPercentApplied: 15,
          heldBalance: 100,
        },
        courses: [],
        sales: { items: [], page: 1, pageSize: 20, total: 0 },
      }),
    ).toThrow();
  });

  it("adapts legacy live /ledger rows, filtering out teacher_payout and parsing decimals", () => {
    const adapted = adaptLiveLedgerList({
      data: [
        {
          id: "l-1",
          type: "sale",
          amount: "500.50",
          referenceNumber: "ORD-1",
          teacher: { id: "t-1", name: "Ahmed" },
          student: { id: "s-1", name: "Mona" },
          occurredAt: "2026-11-30T10:00:00.000Z",
        },
        {
          id: "l-2",
          type: "teacher_payout",
          amount: "200.00",
          referenceNumber: "PAY-1",
          teacherId: "t-1",
          occurredAt: "2026-11-30T11:00:00.000Z",
        },
        {
          id: "l-3",
          type: "sale",
          amount: -10,
          referenceNumber: "ORD-BAD",
          teacherId: "t-1",
          occurredAt: "2026-11-30T12:00:00.000Z",
        },
        {
          id: "l-4",
          type: "sale",
          amount: 150,
          referenceNumber: "ORD-2",
          occurredAt: "2026-11-30T12:30:00.000Z",
        },
      ],
      pagination: { page: 1, limit: 20, total: 2 },
    });
    expect(adapted.items).toHaveLength(2);
    expect(adapted.items[0]?.amount).toBe(500.5);
    expect(adapted.items[1]?.teacher.id).toBe("unknown");
    expect(adaptLiveLedgerList({ data: [] }).total).toBe(0);
  });
});

describe("finance endpoints (mock mode)", () => {
  it("loads summary, sales/registrations series, teacher/system breakdowns, ledger, and teacher statement", async () => {
    const controller = new AbortController();
    const summary = await getFinanceSummary(
      { from: "2026-10-27", to: "2026-11-30" },
      controller.signal,
    );
    expect(summary.grossSales).toBeGreaterThan(0);
    expect(summary.ordersCount).toBe(80);

    const salesSeries = await getFinanceSeries(
      "sales",
      { from: "2026-10-27", to: "2026-11-30" },
      controller.signal,
    );
    expect(salesSeries.points.length).toBeGreaterThanOrEqual(30);

    const regSeries = await getFinanceSeries("registrations", {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(regSeries.metric).toBe("registrations");

    const byTeacher = await getFinanceBreakdown("teacher", undefined, controller.signal);
    expect(byTeacher.by).toBe("teacher");
    expect(byTeacher.rows.length).toBe(15);

    const bySystem = await getFinanceBreakdown("system");
    expect(bySystem.by).toBe("system");
    expect(bySystem.rows.length).toBeGreaterThanOrEqual(3);

    const ledger = await listFinanceLedger(
      {
        type: "sale",
        teacherId: "approved-teacher-id",
        studentId: "student-id",
        orderNumber: "ORD-2026",
        page: 1,
        pageSize: 10,
      },
      controller.signal,
    );
    expect(ledger.items.every((item) => item.type === "sale")).toBe(true);

    const statement = await getFinanceTeacherStatement(
      "approved-teacher-id",
      { from: "2026-10-27", to: "2026-11-30" },
      controller.signal,
    );
    expect(statement.students.length).toBeGreaterThan(0);

    await expect(getFinanceTeacherStatement("missing-teacher")).rejects.toMatchObject({
      status: 404,
    });

    const emptySummary = await getFinanceSummary({ from: "2027-01-01", to: "2027-01-31" });
    expect(emptySummary.grossSales).toBe(0);
    expect(emptySummary.ordersCount).toBe(0);
  });

  it("denies plain admin with 403 and serves teacher earnings with filters", async () => {
    await login({ email: AUTH_SCENARIO_EMAILS.admin, password: "Password1!" });
    await expect(getFinanceSummary()).rejects.toMatchObject({ status: 403 });
    await expect(getFinanceSeries("sales")).rejects.toMatchObject({ status: 403 });
    await expect(getFinanceBreakdown("teacher")).rejects.toMatchObject({ status: 403 });
    await expect(listFinanceLedger()).rejects.toMatchObject({ status: 403 });
    await expect(getFinanceTeacherStatement("approved-teacher-id")).rejects.toMatchObject({
      status: 403,
    });

    const earnings = await getTeacherEarnings({
      from: "2026-11-01",
      to: "2026-11-30",
      courseId: "course-general-secondary-1",
    });
    expect(earnings.summary.commissionPercentApplied).toBe(15);
    expect(earnings.sales.items.length).toBe(3);

    const emptyEarnings = await getTeacherEarnings({ from: "2027-01-01", to: "2027-01-10" });
    expect(emptyEarnings.sales.items).toHaveLength(0);
  });

  it("guards disabled finance and earnings capabilities", async () => {
    const flags = [
      "financeSummary",
      "financeSeries",
      "financeBreakdown",
      "financeLedger",
      "teacherEarnings",
    ] as const;
    const saved = Object.fromEntries(flags.map((f) => [f, capabilities[f]])) as Record<
      (typeof flags)[number],
      boolean
    >;
    try {
      for (const f of flags) capabilities[f] = false;
      await expect(getFinanceSummary()).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
      await expect(getFinanceSeries("sales")).rejects.toMatchObject({
        code: "CAPABILITY_UNAVAILABLE",
      });
      await expect(getFinanceBreakdown("teacher")).rejects.toMatchObject({
        code: "CAPABILITY_UNAVAILABLE",
      });
      await expect(listFinanceLedger()).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
      await expect(getFinanceTeacherStatement("approved-teacher-id")).rejects.toMatchObject({
        code: "CAPABILITY_UNAVAILABLE",
      });
      await expect(getTeacherEarnings()).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
    } finally {
      for (const f of flags) capabilities[f] = saved[f];
    }

    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/finance/summary`, () =>
        HttpResponse.json({ bad: true }, { status: 200 }),
      ),
    );
    await expect(getFinanceSummary()).rejects.toMatchObject({ code: "RESPONSE_VALIDATION_FAILED" });
  });
});
