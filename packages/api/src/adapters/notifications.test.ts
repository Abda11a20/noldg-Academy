import { describe, expect, it } from "vitest";
import {
  adaptLiveNotificationItem,
  adaptLiveNotificationList,
  mapLiveNotificationType,
} from "./notifications";

describe("notification adapters", () => {
  it("maps legacy backend types to target types while keeping unknown types intact", () => {
    expect(mapLiveNotificationType("order_approved")).toBe("order_completed");
    expect(mapLiveNotificationType("lesson_published")).toBe("lesson_new");
    expect(mapLiveNotificationType("assessment_published")).toBe("assessment_new");
    expect(mapLiveNotificationType("device_change_decided")).toBe("device_change_decided");
    expect(mapLiveNotificationType("custom_unknown_event")).toBe("custom_unknown_event");
  });

  it("sanitizes scalar data fields and adapts legacy inbox pagination + unreadCount", () => {
    const item = adaptLiveNotificationItem({
      id: "n-1",
      type: "order_approved",
      title: "Approved",
      body: "Order ready",
      data: { orderId: "o-1", count: 2, ignoredObject: { nested: true } },
      entityId: "o-1",
      readAt: null,
      createdAt: "2026-11-30T08:00:00.000Z",
    });
    expect(item.type).toBe("order_completed");
    expect(item.data).toEqual({ orderId: "o-1", count: 2 });

    const list = adaptLiveNotificationList({
      success: true,
      count: 2,
      unreadCount: 1,
      pagination: { page: 1, limit: 10, total: 2, pages: 1 },
      data: [
        {
          id: "n-1",
          type: "lesson_published",
          title: "New lesson",
          body: "Intro",
          entityId: "l-1",
          readAt: null,
          createdAt: "2026-11-30T08:00:00.000Z",
        },
        {
          id: "n-2",
          type: "account_status_changed",
          title: "Account updated",
          body: "Active",
          readAt: "2026-11-30T08:10:00.000Z",
          createdAt: "2026-11-30T07:00:00.000Z",
        },
      ],
    });
    expect(list.unreadCount).toBe(1);
    expect(list.pageSize).toBe(10);
    expect(list.items.map((entry) => entry.type)).toEqual(["lesson_new", "account_status_changed"]);
  });

  it("computes unreadCount fallback when legacy response omits unreadCount", () => {
    const list = adaptLiveNotificationList({
      data: [
        {
          id: "n-3",
          type: "order_created",
          title: "Order",
          body: "Created",
          readAt: null,
          createdAt: "2026-11-30T08:00:00.000Z",
        },
      ],
    });
    expect(list.unreadCount).toBe(1);
    expect(list.total).toBe(1);
  });
});
