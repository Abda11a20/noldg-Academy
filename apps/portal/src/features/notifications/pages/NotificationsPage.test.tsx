import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  http,
  HttpResponse,
  nodeServer,
  resetNotificationsMockState,
} from "@noldg/api/mocks/testing";
import { tokenStore } from "@noldg/api/auth/token-store";
import {
  AUTH_SCENARIO_PHONES,
  MOCK_ACCESS_TOKEN,
  MOCK_AUTH_USERS,
} from "@noldg/api/mocks/fixtures/auth";
import * as realtime from "@noldg/api/realtime";
import type { NotificationItem } from "@noldg/api/contracts/notifications";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import { renderPage } from "../../../shared/testing/render-page";
import { NotificationBellMenu } from "../components/NotificationBellMenu";
import { NotificationsPage } from "./NotificationsPage";

beforeEach(async () => {
  resetNotificationsMockState();
  await loadRouteNamespace("notifications", "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  const student = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.student];
  if (student) setAuthenticatedUser(student);
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("NotificationBellMenu", () => {
  it("shows unread count, updates live on SSE arrival with calm toast, and marks all read", async () => {
    let pushLive: ((item: NotificationItem) => void) | undefined;
    vi.spyOn(realtime, "subscribeNotificationStream").mockImplementation((options) => {
      pushLive = options.onNotification;
      options.onStateChange?.("open");
      return { close: vi.fn(), getState: () => "open" };
    });

    const user = userEvent.setup();
    renderPage(<NotificationBellMenu userRole="student" />);

    const bell = await screen.findByRole("button", { name: /Notifications \(7 unread\)/i });
    expect(bell).toBeTruthy();

    act(() => {
      pushLive?.({
        id: "notif-sse-999",
        type: "order_completed",
        title: "Order completed",
        body: "Fallback body",
        data: { orderId: "ord-999", orderNumber: "ORD-999", productName: "Calculus" },
        entityId: "ord-999",
        readAt: null,
        createdAt: "2026-11-30T09:10:00.000Z",
      });
    });

    expect(await screen.findByRole("button", { name: /Notifications \(8 unread\)/i })).toBeTruthy();
    expect(await screen.findByText(/Order ORD-999 for Calculus is now active/i)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /Notifications \(8 unread\)/i }));
    expect(await screen.findByRole("dialog", { name: /Recent notifications/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /See all notifications/i }).getAttribute("href")).toBe(
      "/student/notifications",
    );

    await user.click(screen.getByRole("button", { name: /Mark all as read/i }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /^Notifications$/i })).toBeTruthy(),
    );
  });
});

describe("NotificationsPage", () => {
  it("groups notifications by Cairo day, supports URL filters, marks read, and keeps unknown types non-clickable", async () => {
    const user = userEvent.setup();
    renderPage(<NotificationsPage />, undefined, ["/student/notifications"]);

    expect(await screen.findByRole("heading", { name: "Notifications" })).toBeTruthy();
    const dayHeadings = await screen.findAllByRole("heading", { level: 2 });
    expect(dayHeadings.length).toBeGreaterThanOrEqual(3);

    expect(screen.getByText("إشعار صيانة مجدولة")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "إشعار صيانة مجدولة" })).toBeNull();

    const orderLinks = screen.getAllByRole("link", { name: "Purchase approved" });
    expect(orderLinks[0]?.getAttribute("href")).toBe("/student/purchases/order-completed-1");

    const markButtons = screen.getAllByRole("button", { name: "Mark as read" });
    const firstMarkButton = markButtons[0];
    expect(firstMarkButton).toBeTruthy();
    if (firstMarkButton) await user.click(firstMarkButton);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "Mark as read" }).length).toBeLessThan(
        markButtons.length,
      ),
    );

    // Filter by URL params, reset filters, and mark all as read
    cleanup();
    renderPage(<NotificationsPage />, undefined, [
      "/student/notifications?unread=true&type=order_completed",
    ]);
    expect(await screen.findByRole("button", { name: "Reset filters" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Reset filters" })).toBeNull());
    await user.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Mark all as read" })).toBeNull(),
    );

    // Capability-off SSE notice
    cleanup();
    const origSse = capabilities.notificationsSse;
    capabilities.notificationsSse = false;
    renderPage(<NotificationsPage />, undefined, ["/student/notifications"]);
    expect(await screen.findByText(/checking for new notifications every minute/i)).toBeTruthy();
    capabilities.notificationsSse = origSse;
  });

  it("renders empty, error with retry, and 403 forbidden states cleanly", async () => {
    const user = userEvent.setup();
    nodeServer.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 20, total: 0, unreadCount: 0 }),
      ),
    );
    const { unmount } = renderPage(<NotificationsPage />, undefined, ["/student/notifications"]);
    expect(await screen.findByText("No notifications yet")).toBeTruthy();
    unmount();

    nodeServer.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    const forbidden = renderPage(<NotificationsPage />, undefined, ["/student/notifications"]);
    expect(await screen.findByText("Access denied")).toBeTruthy();
    forbidden.unmount();

    nodeServer.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderPage(<NotificationsPage />, undefined, ["/student/notifications"]);
    expect(await screen.findByText("Could not load notifications")).toBeTruthy();
    nodeServer.resetHandlers();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("إشعار صيانة مجدولة")).toBeTruthy();
  });
});
