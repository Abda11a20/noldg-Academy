import { describe, expect, it } from "vitest";
import { AppError } from "../errors/app-error";
import {
  adaptAccountError,
  adaptLiveAdminUsersToStudents,
  adaptLiveDevicesResponse,
  adaptLiveProfilePayload,
  adaptLiveProfileResponse,
  adaptLiveTeacherProfileResponse,
  adaptLiveUserToStudentDetail,
  deriveDeviceLabel,
} from "./account";

describe("account and device adapters", () => {
  it("derives readable labels from User-Agent strings with safe fallbacks", () => {
    expect(deriveDeviceLabel("Mozilla/5.0 (Windows NT 10.0) Chrome/130.0")).toBe(
      "Chrome on Windows",
    );
    expect(deriveDeviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS) Safari/604")).toBe(
      "Safari on iPhone",
    );
    expect(deriveDeviceLabel("Firefox/130.0")).toBe("Firefox");
    expect(deriveDeviceLabel("Linux")).toBe("Linux");
    expect(deriveDeviceLabel("CustomAgent/1.0")).toBe("Registered device");
    expect(deriveDeviceLabel(null)).toBe("Registered device");
  });

  it("preserves parentPhone for live PATCH /auth/me and adapts profile + teacher profile responses", () => {
    expect(
      adaptLiveProfilePayload({
        name: "Mona Ali",
        phone: "01011112222",
        parentPhone: "01099998888",
        trackId: "track-secondary-1",
      }),
    ).toEqual({
      name: "Mona Ali",
      phone: "01011112222",
      parentPhone: "01099998888",
      trackId: "track-secondary-1",
    });

    const user = adaptLiveProfileResponse({
      success: true,
      data: {
        id: "stu-1",
        name: "Mona Ali",
        roles: "student",
        phone: "01011112222",
        parentPhone: "01099998888",
        trackId: "track-secondary-1",
      },
    });
    expect(user).toMatchObject({
      id: "stu-1",
      role: "student",
      phone: "01011112222",
      parentPhone: "01099998888",
      trackId: "track-secondary-1",
    });

    const teacher = adaptLiveTeacherProfileResponse({
      success: true,
      data: {
        user: { name: "Ahmed", phone: "+201033334444" },
        profile: {
          bio: "Updated bio",
          image: { secure_url: "https://res.cloudinary.com/demo/avatar.png" },
        },
      },
    });
    expect(teacher).toEqual({
      name: "Ahmed",
      phone: "+201033334444",
      bio: "Updated bio",
      avatarUrl: "https://res.cloudinary.com/demo/avatar.png",
    });
  });

  it("adapts legacy /users/devices and admin users list/detail responses", () => {
    const devices = adaptLiveDevicesResponse({
      success: true,
      limit: 1,
      data: [
        {
          id: "dev-1",
          userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/130",
          status: "active",
          createdAt: "2026-10-01T10:00:00.000Z",
          lastSeenAt: "2026-11-30T08:00:00.000Z",
        },
      ],
    });
    expect(devices).toEqual({
      limit: 1,
      items: [
        {
          id: "dev-1",
          label: "Chrome on Android",
          firstSeenAt: "2026-10-01T10:00:00.000Z",
          lastSeenAt: "2026-11-30T08:00:00.000Z",
          current: true,
        },
      ],
    });

    const students = adaptLiveAdminUsersToStudents({
      data: [
        {
          id: "stu-1",
          name: "Mona Ali",
          phone: "01011112222",
          status: "active",
          createdAt: "2026-09-01T00:00:00.000Z",
        },
      ],
      pagination: { page: 1, limit: 20, total: 1 },
    });
    expect(students.items[0]).toMatchObject({ id: "stu-1", deviceCount: 0, track: null });

    const detail = adaptLiveUserToStudentDetail({
      data: {
        id: "stu-1",
        name: "Mona Ali",
        phone: "01011112222",
        status: "active",
      },
    });
    expect(detail.orderCounts.total).toBe(0);
    expect(detail.devices).toEqual([]);
  });

  it("normalizes account error codes cleanly", () => {
    const known = new AppError({
      code: "PASSWORD_INCORRECT",
      status: 400,
      message_key: "errors:requestFailed",
    });
    expect(adaptAccountError(known)).toBe(known);

    const conflict = adaptAccountError(
      new AppError({ code: "HTTP_ERROR", status: 409, message_key: "errors:requestFailed" }),
    );
    expect(conflict.code).toBe("REQUEST_ALREADY_DECIDED");

    const fallback = adaptAccountError(new Error("boom"));
    expect(fallback.code).toBe("HTTP_ERROR");
  });
});
