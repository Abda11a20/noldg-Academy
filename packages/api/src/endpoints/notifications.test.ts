import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../constants/http";
import { tokenStore } from "../auth/token-store";
import { nodeServer } from "../mocks/node";
import { resetNotificationsMockState } from "../mocks/handlers/notifications-store";
import { subscribeNotificationStream } from "../realtime";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  registerPushToken,
  unregisterPushToken,
} from "./notifications";

beforeEach(() => {
  resetNotificationsMockState();
});

describe("notifications endpoints (mock mode)", () => {
  it("lists notifications with filters and marks single and all items read", async () => {
    const initial = await listNotifications({ page: 1, limit: 5 });
    expect(initial.items).toHaveLength(5);
    expect(initial.unreadCount).toBeGreaterThan(0);

    const unreadOnly = await listNotifications({ unread: true, type: "order_completed" });
    expect(unreadOnly.items).toHaveLength(1);
    expect(unreadOnly.items[0]?.type).toBe("order_completed");

    const readOnly = await listNotifications({ unread: false });
    expect(readOnly.items.every((item) => item.readAt !== null)).toBe(true);

    const marked = await markNotificationRead("notif-order-completed");
    expect(marked.unreadCount).toBe(initial.unreadCount - 1);

    await expect(markNotificationRead("missing-id")).rejects.toMatchObject({ status: 404 });

    const allRead = await markAllNotificationsRead();
    expect(allRead.unreadCount).toBe(0);

    const afterAll = await listNotifications({ unread: true });
    expect(afterAll.items).toHaveLength(0);
    expect(afterAll.unreadCount).toBe(0);
  });

  it("handles the mocked SSE /notifications/stream endpoint and cleans up on abort", async () => {
    tokenStore.setSession({ accessToken: "mock-auth-session-token" });
    const states: string[] = [];
    const opened = new Promise<void>((resolve) => {
      const sub = subscribeNotificationStream({
        onNotification: () => undefined,
        onStateChange: (state) => {
          states.push(state);
          if (state === "open") {
            sub.close();
            resolve();
          }
        },
      });
    });
    await opened;
    expect(states).toContain("open");
    tokenStore.clear();
  });

  it("registers and unregisters native push device tokens", async () => {
    const registered = await registerPushToken({
      token: "mock-fcm-device-token-123456",
      platform: "android",
      deviceId: "android-dev-1",
    });
    expect(registered.registered).toBe(true);
    expect(registered.platform).toBe("android");

    const unregistered = await unregisterPushToken({
      token: "mock-fcm-device-token-123456",
    });
    expect(unregistered).toEqual({ unregistered: true, removed: 1 });
  });
});

describe("notifications endpoints (live mode)", () => {
  it("adapts legacy inbox envelope in live mode", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    nodeServer.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json({
          success: true,
          count: 1,
          unreadCount: 1,
          pagination: { page: 1, limit: 20, total: 1, pages: 1 },
          data: [
            {
              id: "live-n-1",
              type: "order_approved",
              title: "Order approved",
              body: "ORD-1",
              entityId: "ord-1",
              readAt: null,
              createdAt: "2026-11-30T08:00:00.000Z",
            },
          ],
        }),
      ),
    );
    const live = await import("./notifications");
    const response = await live.listNotifications({ page: 1, limit: 20 });
    expect(response.unreadCount).toBe(1);
    expect(response.items[0]?.type).toBe("order_completed");
    vi.unstubAllEnvs();
  });
});
