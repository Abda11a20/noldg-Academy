import { describe, expect, it } from "vitest";
import type { NotificationItem } from "@noldg/api/contracts/notifications";
import { resolveNotificationDeepLink, sanitizeEntityId } from "./deep-link";

function makeItem(
  type: string,
  entityId: string | null = "ent-1",
  data?: NotificationItem["data"],
): NotificationItem {
  return {
    id: "n-1",
    type,
    title: "Title",
    body: "Body",
    entityId,
    ...(data ? { data } : {}),
    readAt: null,
    createdAt: "2026-11-30T08:00:00.000Z",
  };
}

describe("resolveNotificationDeepLink", () => {
  it("maps every documented notification type to internal role-scoped routes", () => {
    expect(resolveNotificationDeepLink("student", makeItem("order_completed", "ord-1"))).toBe(
      "/student/purchases/ord-1",
    );
    expect(resolveNotificationDeepLink("student", makeItem("order_rejected", "ord-2"))).toBe(
      "/student/purchases/ord-2",
    );
    expect(resolveNotificationDeepLink("admin", makeItem("order_created", "ord-3"))).toBe(
      "/admin/orders/ord-3",
    );
    expect(resolveNotificationDeepLink("teacher", makeItem("order_created", "ord-3"))).toBeNull();
    expect(
      resolveNotificationDeepLink("teacher", makeItem("teacher_application_approved", "app-1")),
    ).toBe("/teacher");
    expect(
      resolveNotificationDeepLink("teacher", makeItem("teacher_application_rejected", "app-1")),
    ).toBe("/teacher/pending");
    expect(
      resolveNotificationDeepLink("admin", makeItem("teacher_application_submitted", "app-1")),
    ).toBe("/admin/teachers/applications/app-1");
    expect(
      resolveNotificationDeepLink("super_admin", makeItem("teacher_application_submitted", null)),
    ).toBe("/admin/teachers");
    expect(resolveNotificationDeepLink("student", makeItem("lesson_new", "les-1"))).toBe(
      "/student/lessons/les-1",
    );
    expect(resolveNotificationDeepLink("student", makeItem("lesson_ending", "les-2"))).toBe(
      "/student/lessons/les-2",
    );
    expect(resolveNotificationDeepLink("student", makeItem("assessment_new", "asmt-1"))).toBe(
      "/student/assessments/asmt-1",
    );
    expect(resolveNotificationDeepLink("student", makeItem("assessment_closing", "asmt-2"))).toBe(
      "/student/assessments/asmt-2",
    );
    expect(resolveNotificationDeepLink("student", makeItem("device_change_decided", "dcr-1"))).toBe(
      "/account?tab=devices",
    );
    expect(resolveNotificationDeepLink("admin", makeItem("device_change_requested", "dcr-1"))).toBe(
      "/admin/device-requests",
    );
  });

  it("returns null for unknown types, wrong roles, and hostile entityId or server URL payloads", () => {
    expect(
      resolveNotificationDeepLink(
        "student",
        makeItem("unknown_type", "safe-id", { url: "https://evil.test/phish" }),
      ),
    ).toBeNull();

    const hostileIds = [
      "../admin/orders",
      "https://evil.test",
      "javascript:alert(1)",
      "ord-1?redirect=https://evil.test",
      "ord-1#hash",
      "ord/1",
      "%2e%2e%2fadmin",
      "   ",
    ];
    for (const hostile of hostileIds) {
      expect(sanitizeEntityId(hostile)).toBeNull();
      expect(
        resolveNotificationDeepLink(
          "student",
          makeItem("order_completed", hostile, { url: "https://evil.test" }),
        ),
      ).toBeNull();
    }

    // Falls back to safe typed data ID only when it passes strict opaque ID check.
    expect(
      resolveNotificationDeepLink(
        "student",
        makeItem("order_completed", null, { orderId: "ord-safe-9", url: "https://evil.test" }),
      ),
    ).toBe("/student/purchases/ord-safe-9");
  });
});
