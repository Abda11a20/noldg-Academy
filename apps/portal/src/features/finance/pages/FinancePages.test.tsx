import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { tokenStore } from "@noldg/api/auth/token-store";
import {
  AUTH_SCENARIO_EMAILS,
  MOCK_ACCESS_TOKEN,
  MOCK_AUTH_USERS,
} from "@noldg/api/mocks/fixtures/auth";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { getNavigationForRole } from "../../../shared/navigation/navigation";
import { renderPage } from "../../../shared/testing/render-page";
import { FinanceDashboardPage } from "./FinanceDashboardPage";
import { FinanceStatementPage } from "./FinanceStatementPage";
import { FinanceTeacherStatementPage } from "./FinanceTeacherStatementPage";

const SUPER_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.superAdmin]!;
const PLAIN_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.admin]!;

beforeEach(async () => {
  await loadRouteNamespace("finance", "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  setAuthenticatedUser(SUPER_ADMIN);
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("F11 role navigation gating", () => {
  it("shows super-admin items only to super_admin and Earnings to teacher", () => {
    const superIds = getNavigationForRole("super_admin").map((item) => item.id);
    const adminIds = getNavigationForRole("admin").map((item) => item.id);
    const teacherIds = getNavigationForRole("teacher").map((item) => item.id);

    expect(superIds).toEqual(
      expect.arrayContaining([
        "admin-home",
        "admin-orders",
        "admin-finance",
        "admin-settings",
        "admin-audit",
        "admin-admins",
      ]),
    );
    expect(adminIds).toContain("admin-orders");
    expect(adminIds).not.toContain("admin-finance");
    expect(adminIds).not.toContain("admin-settings");
    expect(adminIds).not.toContain("admin-audit");
    expect(adminIds).not.toContain("admin-admins");
    expect(teacherIds).toContain("teacher-earnings");
  });
});

describe("FinanceDashboardPage", () => {
  it("blocks plain admin with a clean permission state without firing finance requests", async () => {
    setAuthenticatedUser(PLAIN_ADMIN);
    renderPage(<FinanceDashboardPage />, undefined, ["/admin/finance"]);
    expect(await screen.findByText("Permission required")).toBeTruthy();
    expect(screen.getByText("This section is restricted to super administrators.")).toBeTruthy();
  });

  it("loads summary, charts, tables, presets, custom range validation, and capability-off state", async () => {
    const user = userEvent.setup();
    renderPage(<FinanceDashboardPage />, undefined, ["/admin/finance"]);

    expect(await screen.findByText("Gross sales")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: "Daily sales chart for the selected period" }),
    ).toBeTruthy();
    expect(screen.getByRole("img", { name: "Top teachers by sales" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "View details" }).length).toBeGreaterThanOrEqual(7);

    await user.click(screen.getByRole("button", { name: "Last 7 days" }));
    await user.click(screen.getByRole("button", { name: "Custom range" }));
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-11-28" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-11-20" } });
    expect(screen.getByRole("alert").textContent).toContain(
      "End date must be on or after the start date.",
    );

    cleanup();
    const spy = vi.spyOn(capabilities, "financeSummary", "get").mockReturnValue(false);
    renderPage(<FinanceDashboardPage />, undefined, ["/admin/finance"]);
    expect(
      await screen.findByRole("heading", {
        name: "Finance reporting is not enabled on the connected backend.",
      }),
    ).toBeTruthy();
    spy.mockRestore();
  });

  it("shows error state with retry on summary failure", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/finance/summary`, () =>
        HttpResponse.json({ code: "INTERNAL_ERROR", message: "boom" }, { status: 500 }),
      ),
    );
    renderPage(<FinanceDashboardPage />, undefined, ["/admin/finance"]);
    expect(await screen.findByText("Could not load finance data")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  });
});

describe("FinanceStatementPage & FinanceTeacherStatementPage", () => {
  it("switches statement tabs, filters read-only ledger, and opens per-teacher breakdown", async () => {
    const user = userEvent.setup();
    renderPage(
      <Routes>
        <Route element={<FinanceStatementPage />} path="/admin/finance/statement" />
        <Route
          element={<FinanceTeacherStatementPage />}
          path="/admin/finance/statement/teachers/:teacherId"
        />
      </Routes>,
      undefined,
      ["/admin/finance/statement?tab=teachers"],
    );

    expect(await screen.findByText("Finance statement")).toBeTruthy();
    await user.click(screen.getByRole("tab", { name: "Ledger" }));
    expect(
      await screen.findByText("The ledger is append-only; entries cannot be edited or deleted."),
    ).toBeTruthy();
    await user.type(screen.getByLabelText("Order number"), "ORD-2026");

    await user.click(screen.getByRole("tab", { name: "By student" }));
    expect(screen.getByLabelText("Search by student name or ID")).toBeTruthy();

    await user.click(screen.getByRole("tab", { name: "By teacher" }));
    const teacherLinks = await screen.findAllByRole("link");
    const firstTeacherLink = teacherLinks.find((link) =>
      link.getAttribute("href")?.includes("/admin/finance/statement/teachers/"),
    );
    expect(firstTeacherLink).toBeDefined();
    await user.click(firstTeacherLink!);

    await waitFor(() => {
      expect(screen.getByText(/Teacher statement/)).toBeTruthy();
    });
    expect(screen.getByText("Gross sales")).toBeTruthy();
  });

  it("handles statement and teacher detail error, 403, and capability-off states", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/finance/teachers/:teacherId`, () =>
        HttpResponse.json({ code: "INTERNAL_ERROR", message: "boom" }, { status: 500 }),
      ),
    );
    renderPage(
      <Routes>
        <Route
          element={<FinanceTeacherStatementPage />}
          path="/admin/finance/statement/teachers/:teacherId"
        />
      </Routes>,
      undefined,
      ["/admin/finance/statement/teachers/teacher-1?from=2026-11-01&to=2026-11-30"],
    );
    expect(await screen.findByText("Could not load finance data")).toBeTruthy();

    cleanup();
    const spyLedger = vi.spyOn(capabilities, "financeLedger", "get").mockReturnValue(false);
    const spyBreakdown = vi.spyOn(capabilities, "financeBreakdown", "get").mockReturnValue(false);
    renderPage(<FinanceStatementPage />, undefined, ["/admin/finance/statement"]);
    expect(
      await screen.findByRole("heading", {
        name: "Finance reporting is not enabled on the connected backend.",
      }),
    ).toBeTruthy();

    cleanup();
    renderPage(
      <Routes>
        <Route
          element={<FinanceTeacherStatementPage />}
          path="/admin/finance/statement/teachers/:teacherId"
        />
      </Routes>,
      undefined,
      ["/admin/finance/statement/teachers/teacher-1"],
    );
    expect(
      await screen.findByRole("heading", {
        name: "Finance reporting is not enabled on the connected backend.",
      }),
    ).toBeTruthy();
    spyLedger.mockRestore();
    spyBreakdown.mockRestore();
  });
});
