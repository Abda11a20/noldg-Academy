import { QueryClient } from "@tanstack/react-query";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { tokenStore } from "@noldg/api/auth/token-store";
import {
  AUTH_SCENARIO_PHONES,
  MOCK_ACCESS_TOKEN,
  MOCK_AUTH_USERS,
} from "@noldg/api/mocks/fixtures/auth";
import { MOCK_DASHBOARD_NOW } from "@noldg/api/mocks/fixtures/dashboards";
import {
  http,
  HttpResponse,
  nodeServer,
  resetDashboardMockState,
  resetNotificationsMockState,
} from "@noldg/api/mocks/testing";
import { invalidateDashboardsForNotification } from "../../../shared/dashboards/dashboard-query-keys";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import { renderPage } from "../../../shared/testing/render-page";
import { AdminDashboardPage } from "./AdminDashboardPage";
import { StudentDashboardPage } from "./StudentDashboardPage";
import { TeacherDashboardPage } from "./TeacherDashboardPage";

beforeEach(async () => {
  resetDashboardMockState();
  resetNotificationsMockState();
  await loadRouteNamespace(["dashboards", "notifications"], "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("StudentDashboardPage", () => {
  it("renders widgets, supports refresh and partial/empty data, and invalidates on live order notification", async () => {
    const student = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.student];
    if (student) setAuthenticatedUser(student);

    let fetches = 0;
    nodeServer.use(
      http.get(`${API_BASE_URL}/dashboard/student`, () => {
        fetches += 1;
        return HttpResponse.json({
          serverNow: MOCK_DASHBOARD_NOW,
          generatedAt: MOCK_DASHBOARD_NOW,
          profile: {
            name: "Mona Ali",
            track: { id: "track-secondary-1", name: "First Secondary" },
          },
          stats: {
            lessonsWatched: 6,
            lessonsAvailableNow: fetches === 1 ? 9 : 10,
            avgQuizPercent: 86,
            avgExamPercent: null,
            examsTaken: 3,
            examsNotTaken: 1,
          },
          continueWatching: [],
          endingSoon: [],
          openOrders: [],
          upcomingAssessments: [],
          recentResults: [],
          myTeachers: [],
        });
      }),
    );

    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    renderPage(<StudentDashboardPage />, undefined, ["/student"], queryClient);

    expect(await screen.findByRole("heading", { name: "Welcome, Mona Ali" })).toBeTruthy();
    expect(await screen.findByText("9")).toBeTruthy();
    expect(screen.getByText("No lessons in progress")).toBeTruthy();

    await act(async () => {
      invalidateDashboardsForNotification(queryClient, "order_completed");
    });

    expect(await screen.findByText("10")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(fetches).toBeGreaterThanOrEqual(3));
  });

  it("renders full mock links, 403 forbidden, 500 error with retry, and capability-off state", async () => {
    const student = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.student];
    if (student) setAuthenticatedUser(student);
    const user = userEvent.setup();

    renderPage(<StudentDashboardPage />, undefined, ["/student"]);
    expect(await screen.findByText("Continue watching")).toBeTruthy();
    expect(screen.getByText(/ORD-2026-00041/)).toBeTruthy();
    expect(screen.getByText(/Ahmed Hassan/)).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/dashboard/student`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderPage(<StudentDashboardPage />, undefined, ["/student"]);
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/dashboard/student`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderPage(<StudentDashboardPage />, undefined, ["/student"]);
    expect(await screen.findByText("Could not load dashboard")).toBeTruthy();
    nodeServer.resetHandlers();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Continue watching")).toBeTruthy();
    cleanup();

    const orig = capabilities.dashboardStudent;
    capabilities.dashboardStudent = false;
    renderPage(<StudentDashboardPage />, undefined, ["/student"]);
    expect(await screen.findByText(/student dashboard is currently unavailable/i)).toBeTruthy();
    capabilities.dashboardStudent = orig;
  });
});

describe("TeacherDashboardPage", () => {
  it("reads course and period from URL, displays null rating neutrally, handles empty/partial data and capability-off", async () => {
    const teacher = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.approvedTeacher];
    if (teacher) setAuthenticatedUser(teacher);

    renderPage(<TeacherDashboardPage />, undefined, [
      "/teacher?courseId=course-physics-sec1&period=30d",
    ]);
    expect(await screen.findByRole("heading", { name: "Teacher dashboard" })).toBeTruthy();
    expect(await screen.findByText("Not enough ratings yet")).toBeTruthy();
    expect(screen.getByText(/Lesson video processing failed/i)).toBeTruthy();
    cleanup();

    renderPage(<TeacherDashboardPage />, undefined, ["/teacher"]);
    expect(await screen.findByText("4.7 / 5")).toBeTruthy();
    expect(screen.getByText(/Platform fee:/i)).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/dashboard/teacher`, () =>
        HttpResponse.json({
          serverNow: MOCK_DASHBOARD_NOW,
          generatedAt: MOCK_DASHBOARD_NOW,
          period: "today",
          courseId: null,
        }),
      ),
    );
    renderPage(<TeacherDashboardPage />, undefined, ["/teacher?period=today"]);
    expect(await screen.findByText("No active alerts")).toBeTruthy();
    expect(screen.getByText("No sales in this period")).toBeTruthy();
    cleanup();

    const orig = capabilities.dashboardTeacher;
    capabilities.dashboardTeacher = false;
    renderPage(<TeacherDashboardPage />, undefined, ["/teacher"]);
    expect(await screen.findByText(/teacher dashboard is currently unavailable/i)).toBeTruthy();
    capabilities.dashboardTeacher = orig;
  });
});

describe("AdminDashboardPage", () => {
  it("links queue counters to filtered queues, shows today stats and review time, and degrades cleanly when off", async () => {
    const admin = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.admin];
    if (admin) setAuthenticatedUser(admin);

    renderPage(<AdminDashboardPage />, undefined, ["/admin"]);
    expect(await screen.findByRole("heading", { name: "Admin dashboard" })).toBeTruthy();
    expect(await screen.findByText("Orders awaiting review")).toBeTruthy();
    expect(screen.getByText("Oldest waiting: 4h 0m")).toBeTruthy();
    expect(screen.getByText("45m")).toBeTruthy();

    const queueLinks = screen.getAllByRole("link", { name: "Open queue" });
    expect(queueLinks[0]?.getAttribute("href")).toBe("/admin/orders?status=awaiting_payment");
    expect(queueLinks[1]?.getAttribute("href")).toBe(
      "/admin/orders?status=awaiting_payment&expiringSoon=true",
    );
    expect(queueLinks[2]?.getAttribute("href")).toBe("/admin/teachers?tab=applications");
    expect(queueLinks[3]?.getAttribute("href")).toBe("/admin/device-requests?status=pending");
    cleanup();

    const orig = capabilities.dashboardAdmin;
    capabilities.dashboardAdmin = false;
    renderPage(<AdminDashboardPage />, undefined, ["/admin"]);
    expect(await screen.findByText(/admin dashboard is currently unavailable/i)).toBeTruthy();
    capabilities.dashboardAdmin = orig;
  });
});
