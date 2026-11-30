import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { DASHBOARD_QUERY_KEYS, invalidateDashboardsForNotification } from "./dashboard-query-keys";

describe("invalidateDashboardsForNotification", () => {
  it("invalidates role dashboards matched to order, study, and admin queue notifications", () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");

    invalidateDashboardsForNotification(client, "order_completed");
    expect(spy).toHaveBeenCalledWith({ queryKey: DASHBOARD_QUERY_KEYS.student });
    expect(spy).toHaveBeenCalledWith({ queryKey: DASHBOARD_QUERY_KEYS.teacherRoot });
    expect(spy).toHaveBeenCalledWith({ queryKey: DASHBOARD_QUERY_KEYS.admin });

    spy.mockClear();
    invalidateDashboardsForNotification(client, "lesson_new");
    expect(spy).toHaveBeenCalledWith({ queryKey: DASHBOARD_QUERY_KEYS.student });
    expect(spy).toHaveBeenCalledWith({ queryKey: DASHBOARD_QUERY_KEYS.teacherRoot });
    expect(spy).not.toHaveBeenCalledWith({ queryKey: DASHBOARD_QUERY_KEYS.admin });

    spy.mockClear();
    invalidateDashboardsForNotification(client, "device_change_requested");
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith({ queryKey: DASHBOARD_QUERY_KEYS.admin });

    spy.mockClear();
    invalidateDashboardsForNotification(client, "unknown_type");
    expect(spy).not.toHaveBeenCalled();
  });
});
