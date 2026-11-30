import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import { AUTH_PASSWORD_MAX_BYTES } from "../../constants/auth";
import { AUTH_SCENARIO_EMAILS, MOCK_AUTH_USERS } from "../fixtures/auth";
import { ACCOUNT_PASSWORD_SCENARIOS } from "../fixtures/account";
import {
  applyMockProfileOverride,
  getMockDeviceRequests,
  getMockStudentOwnDevices,
  getMockStudents,
  setMockProfileOverride,
  setMockStudentOwnDevices,
  syncLatestDeviceRequestDecision,
} from "./account-store";
import { pushMockNotification } from "./notifications-store";
import { getActiveMockUserEmail } from "./auth";

function apiError(code: string, status: number, details?: unknown) {
  return HttpResponse.json(
    { error: { code, message: code, ...(details === undefined ? {} : { details }) } },
    { status },
  );
}

function readPaging(url: URL) {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const pageSize = Math.max(
    1,
    Number(url.searchParams.get("pageSize") ?? url.searchParams.get("limit") ?? 20),
  );
  return { page, pageSize };
}

function matchesQuery(q: string, values: Array<string | undefined | null>): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return values.some((value) => value?.toLowerCase().includes(needle));
}

function replaceDeviceOnStudent(
  studentId: string,
  replaceDeviceId: string,
  newDeviceLabel: string,
  now: string,
): boolean {
  const student = getMockStudents().find((item) => item.id === studentId);
  if (!student) return false;
  const idx = student.devices.findIndex((device) => device.id === replaceDeviceId);
  if (idx < 0) return false;
  const replacement = {
    id: `dev-replaced-${Date.now()}`,
    label: newDeviceLabel,
    firstSeenAt: now,
    lastSeenAt: now,
    current: true,
  };
  student.devices = [
    ...student.devices
      .filter((device) => device.id !== replaceDeviceId)
      .map((d) => ({ ...d, current: false })),
    replacement,
  ];
  if (studentId === "student-id") {
    setMockStudentOwnDevices(structuredClone(student.devices));
  }
  return true;
}

export const accountHandlers = [
  http.patch(`${API_BASE_URL}/auth/me`, async ({ request }) => {
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      parentPhone?: string;
      trackId?: string;
    };
    const email = getActiveMockUserEmail() ?? AUTH_SCENARIO_EMAILS.student;
    const baseUser = MOCK_AUTH_USERS[email] ?? MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.student];
    if (!baseUser) return apiError("NOT_FOUND", 404);
    const patch: Record<string, string> = {};
    for (const key of ["name", "phone", "parentPhone", "trackId"] as const) {
      const value = body[key];
      if (value) patch[key] = value;
    }
    setMockProfileOverride(email, patch);
    return HttpResponse.json(applyMockProfileOverride(baseUser));
  }),
  http.post(`${API_BASE_URL}/auth/change-password`, async ({ request }) => {
    const body = (await request.json()) as { currentPassword?: string; newPassword?: string };
    if (body.currentPassword === ACCOUNT_PASSWORD_SCENARIOS.wrongCurrent) {
      return apiError("PASSWORD_INCORRECT", 400);
    }
    if (
      body.newPassword &&
      new TextEncoder().encode(body.newPassword).length > AUTH_PASSWORD_MAX_BYTES
    ) {
      return apiError("PASSWORD_TOO_LONG", 400);
    }
    return HttpResponse.json({ success: true });
  }),
  http.patch(`${API_BASE_URL}/teachers/me/profile`, async ({ request }) => {
    const form = await request.formData();
    const email = getActiveMockUserEmail() ?? AUTH_SCENARIO_EMAILS.approvedTeacher;
    const patch: Record<string, string> = {};
    for (const key of ["name", "phone", "bio"] as const) {
      const value = form.get(key);
      if (typeof value === "string" && value.trim()) patch[key] = value.trim();
    }
    const image = form.get("image");
    if (image instanceof File) {
      patch.avatarUrl = `https://res.cloudinary.com/demo/image/upload/${image.name}`;
    }
    setMockProfileOverride(email, patch);
    return HttpResponse.json(patch);
  }),
  http.get(`${API_BASE_URL}/devices/me`, () =>
    HttpResponse.json({ items: getMockStudentOwnDevices(), limit: 2 }),
  ),
  http.get(`${API_BASE_URL}/admin/students`, ({ request }) => {
    const url = new URL(request.url);
    const { page, pageSize } = readPaging(url);
    const q = url.searchParams.get("q") ?? "";
    const trackId = url.searchParams.get("trackId");
    const status = url.searchParams.get("status");
    const filtered = getMockStudents().filter((student) => {
      if (trackId && student.track?.id !== trackId) return false;
      if (status && student.status !== status) return false;
      return matchesQuery(q, [student.name, student.email, student.phone, student.parentPhone]);
    });
    const summaries = filtered.map((student) => ({
      id: student.id,
      name: student.name,
      email: student.email,
      ...(student.phone ? { phone: student.phone } : {}),
      ...(student.parentPhone ? { parentPhone: student.parentPhone } : {}),
      status: student.status,
      track: student.track ?? null,
      deviceCount: student.devices.length,
      createdAt: student.createdAt,
    }));
    return HttpResponse.json({
      items: summaries.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: summaries.length,
    });
  }),
  http.get(`${API_BASE_URL}/admin/students/:studentId`, ({ params }) => {
    const student = getMockStudents().find((item) => item.id === params.studentId);
    return student ? HttpResponse.json(student) : apiError("NOT_FOUND", 404);
  }),
  http.post(`${API_BASE_URL}/admin/students/:studentId/devices/:deviceId/revoke`, ({ params }) => {
    const student = getMockStudents().find((item) => item.id === params.studentId);
    if (!student) return apiError("NOT_FOUND", 404);
    const deviceId = String(params.deviceId);
    const exists = student.devices.some((device) => device.id === deviceId);
    if (!exists) return apiError("DEVICE_NOT_FOUND", 404);
    student.devices = student.devices.filter((device) => device.id !== deviceId);
    if (student.id === "student-id") {
      setMockStudentOwnDevices(structuredClone(student.devices));
    }
    return HttpResponse.json({ revokedDeviceId: deviceId, success: true });
  }),
  http.get(`${API_BASE_URL}/admin/device-change-requests`, ({ request }) => {
    const url = new URL(request.url);
    const { page, pageSize } = readPaging(url);
    const status = url.searchParams.get("status");
    const q = url.searchParams.get("q") ?? "";
    const filtered = getMockDeviceRequests().filter((item) => {
      if (status && item.status !== status) return false;
      return matchesQuery(q, [
        item.student.name,
        item.student.email,
        item.student.phone,
        item.newDeviceLabel,
        item.reason,
      ]);
    });
    return HttpResponse.json({
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: filtered.length,
    });
  }),
  http.post(
    `${API_BASE_URL}/admin/device-change-requests/:requestId/approve`,
    async ({ params, request }) => {
      const record = getMockDeviceRequests().find((item) => item.id === params.requestId);
      if (!record) return apiError("NOT_FOUND", 404);
      if (record.status !== "pending") return apiError("REQUEST_ALREADY_DECIDED", 409);
      const body = (await request.json()) as { replaceDeviceId?: string };
      const replaceDeviceId = body.replaceDeviceId?.trim();
      if (!replaceDeviceId) return apiError("VALIDATION_ERROR", 400);
      const now = new Date().toISOString();
      const replaced = replaceDeviceOnStudent(
        record.student.id,
        replaceDeviceId,
        record.newDeviceLabel,
        now,
      );
      if (!replaced) return apiError("DEVICE_NOT_FOUND", 404);
      record.status = "approved";
      record.decidedAt = now;
      record.replacedDeviceId = replaceDeviceId;
      syncLatestDeviceRequestDecision(record.id, "approved", now);
      pushMockNotification({
        type: "device_change_decided",
        title: "تمت الموافقة على طلب تغيير الجهاز",
        body: `تمت الموافقة على استبدال جهازك إلى ${record.newDeviceLabel}.`,
        data: { requestId: record.id, decision: "approved" },
        entityId: record.id,
      });
      return HttpResponse.json(record);
    },
  ),
  http.post(
    `${API_BASE_URL}/admin/device-change-requests/:requestId/reject`,
    async ({ params, request }) => {
      const record = getMockDeviceRequests().find((item) => item.id === params.requestId);
      if (!record) return apiError("NOT_FOUND", 404);
      if (record.status !== "pending") return apiError("REQUEST_ALREADY_DECIDED", 409);
      const body = (await request.json()) as { reason?: string };
      const reason = body.reason?.trim();
      if (!reason) return apiError("VALIDATION_ERROR", 400);
      const now = new Date().toISOString();
      record.status = "rejected";
      record.rejectionReason = reason;
      record.decidedAt = now;
      syncLatestDeviceRequestDecision(record.id, "rejected", now, reason);
      pushMockNotification({
        type: "device_change_decided",
        title: "تم رفض طلب تغيير الجهاز",
        body: reason,
        data: { requestId: record.id, decision: "rejected", reason },
        entityId: record.id,
      });
      return HttpResponse.json(record);
    },
  ),
];
