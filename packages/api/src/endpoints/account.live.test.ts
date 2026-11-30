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

describe("account and admin endpoints (live mode)", () => {
  it("uses PUT /auth/update, GET /users/devices, PATCH /teachers/me/profile and guards disabled capabilities", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    nodeServer.use(
      http.put(`${API_BASE_URL}/auth/update`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        expect("parentPhone" in body).toBe(false);
        return HttpResponse.json({
          success: true,
          data: {
            id: "stu-1",
            name: String(body.name ?? "Mona"),
            email: "student@example.test",
            roles: "student",
            phone: String(body.phone ?? "+201011112222"),
          },
        });
      }),
      http.get(`${API_BASE_URL}/users/devices`, () =>
        HttpResponse.json({
          success: true,
          limit: 1,
          data: [
            {
              id: "live-dev-1",
              userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/131.0",
              status: "active",
              createdAt: "2026-10-01T10:00:00.000Z",
              lastSeenAt: "2026-11-30T08:00:00.000Z",
            },
          ],
        }),
      ),
      http.patch(`${API_BASE_URL}/teachers/me/profile`, () =>
        HttpResponse.json({
          success: true,
          data: { profile: { bio: "Live bio" } },
        }),
      ),
    );

    const liveAccount = await import("./account");
    const liveAdmin = await import("./admin-students");

    const profile = await liveAccount.updateMyProfile({
      name: "Live Mona",
      parentPhone: "+201099998888",
    });
    expect(profile.name).toBe("Live Mona");

    const devices = await liveAccount.getMyDevices();
    expect(devices.items[0]?.label).toBe("Chrome on Windows");

    const teacher = await liveAccount.updateMyTeacherProfile({ bio: "Live bio" });
    expect(teacher.bio).toBe("Live bio");

    await expectErrorCode(
      liveAccount.changePassword({
        currentPassword: "OldPassword!1",
        newPassword: "NewPassword!2",
      }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(liveAccount.getMyDeviceChangeStatus(), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(
      liveAccount.submitDeviceChangeRequest("Need change"),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(liveAdmin.listAdminStudents(), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(liveAdmin.getAdminStudent("stu-1"), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(liveAdmin.listAdminDeviceChangeRequests(), "CAPABILITY_UNAVAILABLE");
    await expectErrorCode(
      liveAdmin.approveAdminDeviceChangeRequest("dcr-1", { replaceDeviceId: "dev-1" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(
      liveAdmin.rejectAdminDeviceChangeRequest("dcr-1", { reason: "Nope" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(
      liveAdmin.revokeAdminStudentDevice("stu-1", "dev-1"),
      "CAPABILITY_UNAVAILABLE",
    );
    vi.unstubAllEnvs();
  });

  it("adapts live GET /users and GET /users/:id when adminStudents override is enabled", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    vi.stubEnv("VITE_ADMIN_CAP_STUDENTS", "true");
    nodeServer.use(
      http.get(`${API_BASE_URL}/users`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              id: "live-stu-1",
              name: "Live Student",
              email: "live-student@example.test",
              status: "active",
              createdAt: "2026-10-01T00:00:00.000Z",
            },
          ],
          pagination: { page: 1, limit: 20, total: 1 },
        }),
      ),
      http.get(`${API_BASE_URL}/users/live-stu-1`, () =>
        HttpResponse.json({
          success: true,
          data: {
            id: "live-stu-1",
            name: "Live Student",
            email: "live-student@example.test",
            status: "active",
            createdAt: "2026-10-01T00:00:00.000Z",
          },
        }),
      ),
    );
    const liveAdmin = await import("./admin-students");
    const list = await liveAdmin.listAdminStudents({ page: 1, pageSize: 20 });
    expect(list.items[0]?.id).toBe("live-stu-1");
    const detail = await liveAdmin.getAdminStudent("live-stu-1");
    expect(detail.id).toBe("live-stu-1");

    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    vi.stubEnv("VITE_ACCOUNT_CAP_PROFILE_UPDATE", "false");
    vi.stubEnv("VITE_ACCOUNT_CAP_TEACHER_PROFILE", "false");
    vi.stubEnv("VITE_ACCOUNT_CAP_DEVICES_ME", "false");
    const disabledAccount = await import("./account");
    await expectErrorCode(
      disabledAccount.updateMyProfile({ name: "Test" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(
      disabledAccount.updateMyTeacherProfile({ bio: "Test" }),
      "CAPABILITY_UNAVAILABLE",
    );
    await expectErrorCode(disabledAccount.getMyDevices(), "CAPABILITY_UNAVAILABLE");
    vi.unstubAllEnvs();
  });
});
