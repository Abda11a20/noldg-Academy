import { beforeEach, describe, expect, it } from "vitest";
import { ACCOUNT_PASSWORD_SCENARIOS } from "../mocks/fixtures/account";
import { resetAccountMockState } from "../mocks/handlers/account-store";
import { resetNotificationsMockState } from "../mocks/handlers/notifications-store";
import {
  changePassword,
  getMyDeviceChangeStatus,
  getMyDevices,
  submitDeviceChangeRequest,
  updateMyProfile,
  updateMyTeacherProfile,
} from "./account";
import {
  approveAdminDeviceChangeRequest,
  getAdminStudent,
  listAdminDeviceChangeRequests,
  listAdminStudents,
  rejectAdminDeviceChangeRequest,
  revokeAdminStudentDevice,
  updateAdminStudentStatus,
} from "./admin-students";

async function expectErrorCode(promise: Promise<unknown>, code: string): Promise<void> {
  try {
    await promise;
    throw new Error(`Expected ${code}`);
  } catch (error) {
    expect(error).toMatchObject({ name: "AppError", code });
  }
}

beforeEach(() => {
  resetAccountMockState();
  resetNotificationsMockState();
});

describe("account and devices endpoints (mock mode)", () => {
  it("updates profile, teacher multipart profile, changes password, and manages devices", async () => {
    const updated = await updateMyProfile({
      name: "Mona Updated",
      phone: "+201099990000",
      parentPhone: "+201088887777",
      trackId: "track-secondary-2",
    });
    expect(updated.name).toBe("Mona Updated");
    expect(updated.trackId).toBe("track-secondary-2");

    await expectErrorCode(
      changePassword({
        currentPassword: ACCOUNT_PASSWORD_SCENARIOS.wrongCurrent,
        newPassword: "NewPassword!2",
      }),
      "PASSWORD_INCORRECT",
    );
    await expect(
      changePassword({
        currentPassword: ACCOUNT_PASSWORD_SCENARIOS.validCurrent,
        newPassword: "NewPassword!2",
      }),
    ).resolves.toBeUndefined();

    const file = new File(["avatar"], "teacher.png", { type: "image/png" });
    const teacherProfile = await updateMyTeacherProfile({
      name: "Ahmed Updated",
      bio: "Updated teacher bio",
      image: file,
    });
    expect(teacherProfile.bio).toBe("Updated teacher bio");
    expect(teacherProfile.avatarUrl).toContain("teacher.png");

    const devices = await getMyDevices();
    expect(devices.items).toHaveLength(2);
    expect(await getMyDeviceChangeStatus()).toBeNull();

    const submitted = await submitDeviceChangeRequest();
    expect(submitted.status).toBe("pending");
    const status = await getMyDeviceChangeStatus();
    expect(status?.id).toBe(submitted.id);

    const approvedOwn = await approveAdminDeviceChangeRequest(submitted.id, {
      replaceDeviceId: "dev-mona-2",
    });
    expect(approvedOwn.status).toBe("approved");
    expect((await getMyDeviceChangeStatus())?.status).toBe("approved");

    const secondRequest = await submitDeviceChangeRequest("Second phone");
    const rejectedOwn = await rejectAdminDeviceChangeRequest(secondRequest.id, {
      reason: "Needs verification",
    });
    expect(rejectedOwn.status).toBe("rejected");
    expect((await getMyDeviceChangeStatus())?.rejectionReason).toBe("Needs verification");

    const bioOnly = await updateMyTeacherProfile({ bio: "Bio only" });
    expect(bioOnly.bio).toBe("Bio only");

    const allStudents = await listAdminStudents();
    expect(allStudents.items.length).toBeGreaterThan(1);
    const allRequests = await listAdminDeviceChangeRequests();
    expect(allRequests.items.length).toBeGreaterThan(1);
  });
});

describe("admin students and device-change endpoints (mock mode)", () => {
  it("lists/filters students, loads detail, updates status, and revokes a device", async () => {
    const filtered = await listAdminStudents({
      q: "Mona",
      trackId: "track-secondary-1",
      status: "active",
      page: 1,
      pageSize: 10,
    });
    expect(filtered.items.map((item) => item.id)).toEqual(["student-id"]);

    const detail = await getAdminStudent("student-id");
    expect(detail.devices).toHaveLength(2);
    expect(detail.orderCounts.total).toBe(4);
    await expectErrorCode(getAdminStudent("missing-student"), "NOT_FOUND");

    const suspended = await updateAdminStudentStatus("student-id", {
      status: "suspended",
      reason: "Policy review",
    });
    expect(suspended.status).toBe("suspended");
    await expectErrorCode(
      updateAdminStudentStatus("missing-student", { status: "active", reason: "Check" }),
      "NOT_FOUND",
    );

    await revokeAdminStudentDevice("student-id", "dev-mona-2");
    const afterRevoke = await getAdminStudent("student-id");
    expect(afterRevoke.devices.map((device) => device.id)).toEqual(["dev-mona-1"]);

    await expectErrorCode(
      revokeAdminStudentDevice("student-id", "missing-dev"),
      "DEVICE_NOT_FOUND",
    );
    await expectErrorCode(revokeAdminStudentDevice("missing-student", "dev-1"), "NOT_FOUND");
  });

  it("reviews device-change requests and surfaces REQUEST_ALREADY_DECIDED on repeat review", async () => {
    const pending = await listAdminDeviceChangeRequests({
      status: "pending",
      q: "يوسف",
      page: 1,
      pageSize: 10,
    });
    expect(pending.items.some((item) => item.id === "dcr-pending-1")).toBe(true);

    await expectErrorCode(
      approveAdminDeviceChangeRequest("dcr-pending-1", { replaceDeviceId: "nonexistent" }),
      "DEVICE_NOT_FOUND",
    );

    const approved = await approveAdminDeviceChangeRequest("dcr-pending-1", {
      replaceDeviceId: "dev-youssef-2",
    });
    expect(approved.status).toBe("approved");
    expect(approved.replacedDeviceId).toBe("dev-youssef-2");

    await expectErrorCode(
      approveAdminDeviceChangeRequest("dcr-pending-1", { replaceDeviceId: "dev-youssef-1" }),
      "REQUEST_ALREADY_DECIDED",
    );
    await expectErrorCode(
      rejectAdminDeviceChangeRequest("dcr-pending-1", { reason: "Too late" }),
      "REQUEST_ALREADY_DECIDED",
    );

    const rejected = await rejectAdminDeviceChangeRequest("dcr-pending-conflict", {
      reason: "Unable to verify ownership",
    });
    expect(rejected.status).toBe("rejected");
    expect(rejected.rejectionReason).toBe("Unable to verify ownership");

    await expectErrorCode(
      approveAdminDeviceChangeRequest("missing-req", { replaceDeviceId: "dev-1" }),
      "NOT_FOUND",
    );
    await expectErrorCode(
      rejectAdminDeviceChangeRequest("missing-req", { reason: "Nope" }),
      "NOT_FOUND",
    );
  });
});
