import { describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../constants/http";
import { nodeServer } from "../mocks/node";

async function expectErrorCode(promise: Promise<unknown>, code: string): Promise<void> {
  try {
    await promise;
    throw new Error(`Expected ${code}`);
  } catch (error) {
    expect(error).toMatchObject({ name: "AppError", code });
  }
}

function installLiveAccountHandlers(): void {
  nodeServer.use(
    http.patch(`${API_BASE_URL}/auth/me`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      expect(body.parentPhone).toBe("01099998888");
      return HttpResponse.json({
        success: true,
        data: {
          id: "stu-1",
          name: String(body.name ?? "Mona"),
          roles: "student",
          phone: String(body.phone ?? "01011112222"),
          parentPhone: String(body.parentPhone ?? ""),
        },
      });
    }),
    http.post(`${API_BASE_URL}/auth/change-password`, () =>
      HttpResponse.json({
        success: true,
        accessToken: "rotated-live-token",
        expiresInSeconds: 900,
      }),
    ),
    http.get(`${API_BASE_URL}/devices/me`, () =>
      HttpResponse.json({
        success: true,
        limit: 1,
        items: [
          {
            id: "live-dev-1",
            label: "Chrome on Windows",
            firstSeenAt: "2026-10-01T10:00:00.000Z",
            lastSeenAt: "2026-11-30T08:00:00.000Z",
            current: true,
          },
        ],
      }),
    ),
    http.get(`${API_BASE_URL}/devices/change-requests/me`, () =>
      HttpResponse.json({
        id: "dcr-1",
        status: "pending",
        reason: "Need change",
        rejectionReason: null,
        newDeviceLabel: "Safari on iPhone",
        requestedAt: "2026-11-30T10:00:00.000Z",
        decidedAt: null,
      }),
    ),
    http.post(`${API_BASE_URL}/devices/change-requests`, () =>
      HttpResponse.json(
        {
          id: "dcr-1",
          status: "pending",
          reason: "Need change",
          rejectionReason: null,
          newDeviceLabel: "Safari on iPhone",
          requestedAt: "2026-11-30T10:00:00.000Z",
          decidedAt: null,
        },
        { status: 201 },
      ),
    ),
    http.patch(`${API_BASE_URL}/teachers/me/profile`, () =>
      HttpResponse.json({
        success: true,
        data: { profile: { bio: "Live bio" } },
      }),
    ),
    http.get(`${API_BASE_URL}/admin/device-change-requests`, () =>
      HttpResponse.json({ items: [], page: 1, pageSize: 20, total: 0 }),
    ),
    http.post(`${API_BASE_URL}/admin/device-change-requests/dcr-1/approve`, () =>
      HttpResponse.json({
        id: "dcr-1",
        status: "approved",
        reason: "Need change",
        rejectionReason: null,
        newDeviceLabel: "Safari on iPhone",
        requestedAt: "2026-11-30T10:00:00.000Z",
        decidedAt: "2026-11-30T11:00:00.000Z",
        replacedDeviceId: "dev-1",
        student: { id: "stu-1", name: "Live Mona", phone: "01011112222" },
        currentDevices: [],
      }),
    ),
    http.post(`${API_BASE_URL}/admin/device-change-requests/dcr-2/reject`, () =>
      HttpResponse.json({
        id: "dcr-2",
        status: "rejected",
        reason: "Need change",
        rejectionReason: "Nope",
        newDeviceLabel: "Safari on iPhone",
        requestedAt: "2026-11-30T10:00:00.000Z",
        decidedAt: "2026-11-30T11:00:00.000Z",
        replacedDeviceId: null,
        student: { id: "stu-1", name: "Live Mona", phone: "01011112222" },
        currentDevices: [],
      }),
    ),
    http.post(`${API_BASE_URL}/admin/students/stu-1/devices/dev-1/revoke`, () =>
      HttpResponse.json({ success: true, revokedDeviceId: "dev-1" }),
    ),
    http.get(`${API_BASE_URL}/admin/students`, () =>
      HttpResponse.json({
        items: [
          {
            id: "live-stu-1",
            name: "Live Student",
            phone: "01011112222",
            parentPhone: "01099998888",
            status: "active",
            track: { id: "tr-1", name: "1st Secondary" },
            deviceCount: 1,
            createdAt: "2026-10-01T00:00:00.000Z",
          },
        ],
        page: 1,
        pageSize: 20,
        total: 1,
      }),
    ),
    http.get(`${API_BASE_URL}/admin/students/live-stu-1`, () =>
      HttpResponse.json({
        id: "live-stu-1",
        name: "Live Student",
        phone: "01011112222",
        parentPhone: "01099998888",
        status: "active",
        track: { id: "tr-1", name: "1st Secondary" },
        createdAt: "2026-10-01T00:00:00.000Z",
        devices: [
          {
            id: "live-dev-1",
            label: "Chrome on Windows",
            firstSeenAt: "2026-10-01T10:00:00.000Z",
            lastSeenAt: "2026-11-30T08:00:00.000Z",
            current: true,
          },
        ],
        orderCounts: { total: 2, completed: 1, pending: 1, rejected: 0 },
      }),
    ),
  );
}

describe("account and admin endpoints (live mode)", () => {
  it("uses PATCH /auth/me, POST /auth/change-password, GET /devices/me, and device-change routes in live mode", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    installLiveAccountHandlers();

    const liveAccount = await import("./account");
    const liveAdmin = await import("./admin-students");
    const { tokenStore: liveTokenStore } = await import("../auth/token-store");
    liveTokenStore.clear();

    const profile = await liveAccount.updateMyProfile({
      name: "Live Mona",
      parentPhone: "01099998888",
    });
    expect(profile.name).toBe("Live Mona");

    await liveAccount.changePassword({
      currentPassword: "OldPassword!1",
      newPassword: "NewPassword!2",
    });
    expect(liveTokenStore.getAccessToken()).toBe("rotated-live-token");

    const devices = await liveAccount.getMyDevices();
    expect(devices.items[0]?.label).toBe("Chrome on Windows");

    const teacher = await liveAccount.updateMyTeacherProfile({ bio: "Live bio" });
    expect(teacher.bio).toBe("Live bio");

    expect((await liveAccount.getMyDeviceChangeStatus())?.status).toBe("pending");
    expect((await liveAccount.submitDeviceChangeRequest("Need change")).status).toBe("pending");
    expect((await liveAdmin.listAdminDeviceChangeRequests()).total).toBe(0);
    expect(
      (await liveAdmin.approveAdminDeviceChangeRequest("dcr-1", { replaceDeviceId: "dev-1" }))
        .status,
    ).toBe("approved");
    expect(
      (await liveAdmin.rejectAdminDeviceChangeRequest("dcr-2", { reason: "Nope" })).status,
    ).toBe("rejected");
    await expect(liveAdmin.revokeAdminStudentDevice("stu-1", "dev-1")).resolves.toBeUndefined();

    const students = await liveAdmin.listAdminStudents({ page: 1, pageSize: 20 });
    expect(students.items[0]?.track?.name).toBe("1st Secondary");
    const studentDetail = await liveAdmin.getAdminStudent("live-stu-1");
    expect(studentDetail.orderCounts.completed).toBe(1);
    liveTokenStore.clear();
    vi.unstubAllEnvs();
  });

  it("respects explicit capability disable overrides in live mode", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    vi.stubEnv("VITE_ACCOUNT_CAP_PROFILE_UPDATE", "false");
    vi.stubEnv("VITE_ACCOUNT_CAP_CHANGE_PASSWORD", "false");
    vi.stubEnv("VITE_ACCOUNT_CAP_TEACHER_PROFILE", "false");
    vi.stubEnv("VITE_ACCOUNT_CAP_DEVICES_ME", "false");
    vi.stubEnv("VITE_AUTH_CAP_DEVICE_CHANGE_REQUEST", "false");
    vi.stubEnv("VITE_ADMIN_CAP_DEVICE_REQUESTS", "false");
    vi.stubEnv("VITE_ADMIN_CAP_STUDENTS", "false");
    vi.stubEnv("VITE_ADMIN_CAP_DEVICE_REVOKE", "false");
    const disabledAccount = await import("./account");
    const disabledAdmin = await import("./admin-students");
    await expectErrorCode(
      disabledAccount.updateMyProfile({ name: "Test" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(
      disabledAccount.changePassword({
        currentPassword: "OldPassword!1",
        newPassword: "NewPassword!2",
      }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(
      disabledAccount.updateMyTeacherProfile({ bio: "Test" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(disabledAccount.getMyDevices(), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(disabledAccount.getMyDeviceChangeStatus(), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(
      disabledAccount.submitDeviceChangeRequest("Need change"),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(disabledAdmin.listAdminDeviceChangeRequests(), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(
      disabledAdmin.approveAdminDeviceChangeRequest("dcr-1", { replaceDeviceId: "dev-1" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(
      disabledAdmin.rejectAdminDeviceChangeRequest("dcr-1", { reason: "Nope" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(disabledAdmin.listAdminStudents(), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(disabledAdmin.getAdminStudent("stu-1"), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(
      disabledAdmin.revokeAdminStudentDevice("stu-1", "dev-1"),
      "CAPABILITY_UNAVAILABLE",
    );
    vi.unstubAllEnvs();
  });
});
