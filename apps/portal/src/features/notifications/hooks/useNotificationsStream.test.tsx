import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nextProvider } from "react-i18next";
import { ToastProvider } from "@noldg/ui";
import { AUTH_LOGOUT_EVENT } from "@noldg/api/auth/events";
import type {
  NotificationItem,
  NotificationListResponse,
} from "@noldg/api/contracts/notifications";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { notificationsPreviewQueryKey, prependNotificationToCache } from "./notification-cache";
import { useNotificationsPolling } from "./useNotificationsStream";

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <ToastProvider dismissLabel="Dismiss">{children}</ToastProvider>
        </I18nextProvider>
      </QueryClientProvider>
    );
  };
}

beforeEach(async () => {
  await loadRouteNamespace("notifications", "en");
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "visible",
  });
});

describe("notification cache and polling fallback", () => {
  it("prepends live notifications deduplicated by id and updates unreadCount", () => {
    const queryClient = new QueryClient();
    const previewKey = notificationsPreviewQueryKey();
    const initial: NotificationListResponse = {
      items: [
        {
          id: "n-old",
          type: "lesson_new",
          title: "Old",
          body: "Body",
          entityId: "l-1",
          readAt: null,
          createdAt: "2026-11-30T07:00:00.000Z",
        },
      ],
      page: 1,
      pageSize: 5,
      total: 1,
      unreadCount: 1,
    };
    queryClient.setQueryData(previewKey, initial);

    const incoming: NotificationItem = {
      id: "n-live-1",
      type: "order_completed",
      title: "Approved",
      body: "Ready",
      entityId: "ord-1",
      readAt: null,
      createdAt: "2026-11-30T08:00:00.000Z",
    };

    expect(prependNotificationToCache(queryClient, incoming)).toBe(true);
    expect(prependNotificationToCache(queryClient, incoming)).toBe(false);

    const updated = queryClient.getQueryData<NotificationListResponse>(previewKey);
    expect(updated?.items.map((item) => item.id)).toEqual(["n-live-1", "n-old"]);
    expect(updated?.unreadCount).toBe(2);
    expect(updated?.total).toBe(2);
  });

  it("polls every 60 seconds, pauses while the tab is hidden, resumes on visible, and stops on logout", () => {
    vi.useFakeTimers();
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { unmount } = renderHook(() => useNotificationsPolling(true, 60_000), {
      wrapper: createWrapper(queryClient),
    });

    vi.advanceTimersByTime(60_000);
    expect(invalidateSpy).toHaveBeenCalledTimes(1);

    // Hide tab -> polling pauses completely.
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    vi.advanceTimersByTime(180_000);
    expect(invalidateSpy).toHaveBeenCalledTimes(1);

    // Return to visible -> immediate refresh + resume interval.
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(invalidateSpy).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(60_000);
    expect(invalidateSpy).toHaveBeenCalledTimes(3);

    // Logout -> stops polling permanently.
    act(() => {
      window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
    });
    vi.advanceTimersByTime(120_000);
    expect(invalidateSpy).toHaveBeenCalledTimes(3);

    unmount();
  });
});
