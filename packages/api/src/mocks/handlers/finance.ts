import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import { MOCK_AUTH_USERS } from "../fixtures/auth";
import {
  MOCK_FINANCE_DATES,
  MOCK_FINANCE_NOW,
  MOCK_FINANCE_TEACHERS,
  MOCK_LEDGER_RECORDS,
  MOCK_TEACHER_EARNINGS_COURSES,
  MOCK_TEACHER_EARNINGS_SALES,
  type MockLedgerRecord,
} from "../fixtures/finance";
import { getActiveMockUserEmail } from "./auth";

function assertSuperAdmin() {
  const email = getActiveMockUserEmail();
  if (!email) return null;
  const user = MOCK_AUTH_USERS[email];
  if (user && user.role !== "super_admin") {
    return HttpResponse.json(
      { error: { code: "FORBIDDEN", message: "Forbidden" } },
      { status: 403 },
    );
  }
  return null;
}

function matchesDateWindow(date: string, from: string | null, to: string | null): boolean {
  if (from && date < from) return false;
  if (to && date > to) return false;
  return true;
}

function matchesLedgerRecord(row: MockLedgerRecord, url: URL): boolean {
  if (!matchesDateWindow(row.cairoDate, url.searchParams.get("from"), url.searchParams.get("to"))) {
    return false;
  }
  const teacherId = url.searchParams.get("teacherId");
  const studentId = url.searchParams.get("studentId");
  const type = url.searchParams.get("type");
  const orderNumber = (url.searchParams.get("orderNumber") ?? "").trim().toLowerCase();
  if (teacherId && row.teacher.id !== teacherId) return false;
  if (studentId && row.studentId !== studentId) return false;
  if (type && row.type !== type) return false;
  return !orderNumber || row.orderNumber.toLowerCase().includes(orderNumber);
}

function filterRecords(url: URL): MockLedgerRecord[] {
  return MOCK_LEDGER_RECORDS.filter((row) => matchesLedgerRecord(row, url));
}

function buildSummary(url: URL) {
  const filtered = filterRecords(url);
  const sales = filtered.filter((r) => r.type === "sale");
  const fees = filtered.filter((r) => r.type === "platform_fee");
  const shares = filtered.filter((r) => r.type === "teacher_share");
  const grossSales = sales.reduce((sum, r) => sum + r.amount, 0);
  const platformFee = fees.reduce((sum, r) => sum + r.amount, 0);
  const teachersShare = shares.reduce((sum, r) => sum + r.amount, 0);
  const ordersCount = sales.length;
  const activeStudents = new Set(sales.map((r) => r.studentId)).size;
  return {
    grossSales,
    platformFee,
    teachersShare,
    ordersCount,
    averageOrderValue: ordersCount > 0 ? Math.round((grossSales / ordersCount) * 100) / 100 : 0,
    approvalRatePercent: ordersCount > 0 ? 91.5 : 0,
    activeStudents,
    generatedAt: MOCK_FINANCE_NOW,
    serverNow: MOCK_FINANCE_NOW,
  };
}

function buildSeries(url: URL) {
  const metric = url.searchParams.get("metric") === "registrations" ? "registrations" : "sales";
  const from = url.searchParams.get("from") ?? MOCK_FINANCE_DATES[0]!;
  const to = url.searchParams.get("to") ?? MOCK_FINANCE_DATES[MOCK_FINANCE_DATES.length - 1]!;
  const sales = filterRecords(url).filter((r) => r.type === "sale");
  const dates = MOCK_FINANCE_DATES.filter((d) => d >= from && d <= to);
  const byDate = new Map<string, number>();
  for (const row of sales) {
    byDate.set(row.cairoDate, (byDate.get(row.cairoDate) ?? 0) + row.amount);
  }
  const points = dates.map((date, idx) => ({
    date,
    value: metric === "sales" ? (byDate.get(date) ?? 0) : 3 + ((idx * 5) % 9),
  }));
  return { metric, from, to, points };
}

function buildBreakdown(url: URL) {
  const by = url.searchParams.get("by") === "system" ? "system" : "teacher";
  const sales = filterRecords(url).filter((r) => r.type === "sale");
  if (by === "system") {
    const totals = new Map<string, number>();
    for (const row of sales) {
      totals.set(row.system, (totals.get(row.system) ?? 0) + row.amount);
    }
    return {
      by: "system" as const,
      rows: [...totals.entries()]
        .map(([system, amount]) => ({ system, amount }))
        .sort((a, b) => b.amount - a.amount),
    };
  }
  const grouped = new Map<
    string,
    { id: string; name: string; students: Set<string>; amount: number }
  >();
  for (const row of sales) {
    const entry = grouped.get(row.teacher.id) ?? {
      id: row.teacher.id,
      name: row.teacher.name,
      students: new Set<string>(),
      amount: 0,
    };
    entry.students.add(row.studentId);
    entry.amount += row.amount;
    grouped.set(row.teacher.id, entry);
  }
  return {
    by: "teacher" as const,
    rows: [...grouped.values()]
      .map(({ id, name, students, amount }) => ({ id, name, studentsCount: students.size, amount }))
      .sort((a, b) => b.amount - a.amount),
  };
}

function buildTeacherStatement(teacherId: string, url: URL) {
  const teacher = MOCK_FINANCE_TEACHERS.find((t) => t.id === teacherId);
  if (!teacher) return null;
  const scoped = filterRecords(url).filter((r) => r.teacher.id === teacherId);
  const sales = scoped.filter((r) => r.type === "sale");
  const grossSales = sales.reduce((s, r) => s + r.amount, 0);
  const platformFee = scoped
    .filter((r) => r.type === "platform_fee")
    .reduce((s, r) => s + r.amount, 0);
  const teachersShare = scoped
    .filter((r) => r.type === "teacher_share")
    .reduce((s, r) => s + r.amount, 0);
  const byStudent = new Map<
    string,
    { studentId: string; studentDisplayName: string; ordersCount: number; amount: number }
  >();
  for (const row of sales) {
    const cur = byStudent.get(row.studentId) ?? {
      studentId: row.studentId,
      studentDisplayName: row.studentDisplayName,
      ordersCount: 0,
      amount: 0,
    };
    cur.ordersCount += 1;
    cur.amount += row.amount;
    byStudent.set(row.studentId, cur);
  }
  return {
    teacher: { id: teacher.id, name: teacher.name },
    grossSales,
    platformFee,
    teachersShare,
    students: [...byStudent.values()].sort((a, b) => b.amount - a.amount),
  };
}

export const financeHandlers = [
  http.get(`${API_BASE_URL}/admin/finance/summary`, ({ request }) => {
    const denied = assertSuperAdmin();
    if (denied) return denied;
    return HttpResponse.json(buildSummary(new URL(request.url)));
  }),
  http.get(`${API_BASE_URL}/admin/finance/series`, ({ request }) => {
    const denied = assertSuperAdmin();
    if (denied) return denied;
    return HttpResponse.json(buildSeries(new URL(request.url)));
  }),
  http.get(`${API_BASE_URL}/admin/finance/breakdown`, ({ request }) => {
    const denied = assertSuperAdmin();
    if (denied) return denied;
    return HttpResponse.json(buildBreakdown(new URL(request.url)));
  }),
  http.get(`${API_BASE_URL}/admin/finance/ledger`, ({ request }) => {
    const denied = assertSuperAdmin();
    if (denied) return denied;
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
    const filtered = filterRecords(url);
    const items = filtered.slice((page - 1) * pageSize, page * pageSize).map((row) => ({
      id: row.id,
      type: row.type,
      amount: row.amount,
      orderNumber: row.orderNumber,
      teacher: row.teacher,
      studentDisplayName: row.studentDisplayName,
      createdAt: row.createdAt,
    }));
    return HttpResponse.json({ items, page, pageSize, total: filtered.length });
  }),
  http.get(`${API_BASE_URL}/admin/finance/teachers/:teacherId`, ({ params, request }) => {
    const denied = assertSuperAdmin();
    if (denied) return denied;
    const statement = buildTeacherStatement(String(params.teacherId), new URL(request.url));
    if (!statement) {
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "Not found" } },
        { status: 404 },
      );
    }
    return HttpResponse.json(statement);
  }),
  http.get(`${API_BASE_URL}/teacher/earnings`, ({ request }) => {
    const url = new URL(request.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const courseId = url.searchParams.get("courseId");
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
    const filtered = MOCK_TEACHER_EARNINGS_SALES.filter((sale) => {
      if (from && sale.cairoDate < from) return false;
      if (to && sale.cairoDate > to) return false;
      if (courseId && sale.courseId !== courseId) return false;
      return true;
    });
    const grossSales = filtered.reduce((s, r) => s + r.amount, 0);
    const platformFee = filtered.reduce((s, r) => s + r.fee, 0);
    const netAmount = filtered.reduce((s, r) => s + r.net, 0);
    const items = filtered.slice((page - 1) * pageSize, page * pageSize).map((sale) => ({
      orderId: sale.orderId,
      orderNumber: sale.orderNumber,
      studentDisplayName: sale.studentDisplayName,
      productName: sale.productName,
      amount: sale.amount,
      fee: sale.fee,
      net: sale.net,
      createdAt: sale.createdAt,
    }));
    return HttpResponse.json({
      summary: { grossSales, platformFee, netAmount, commissionPercentApplied: 15 },
      courses: [...MOCK_TEACHER_EARNINGS_COURSES],
      sales: { items, page, pageSize, total: filtered.length },
    });
  }),
];
