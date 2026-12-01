import { cleanup, fireEvent, screen } from "@testing-library/react";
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
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { renderPage } from "../../../shared/testing/render-page";
import { TeacherEarningsPage } from "./TeacherEarningsPage";

const TEACHER = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.teacher]!;

beforeEach(async () => {
  await loadRouteNamespace("teacherEarnings", "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  setAuthenticatedUser(TEACHER);
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("TeacherEarningsPage", () => {
  it("renders summary cards with applied commission, sales table, period switch, and no payouts/balances", async () => {
    const user = userEvent.setup();
    renderPage(<TeacherEarningsPage />, undefined, ["/teacher/earnings"]);

    expect(await screen.findByText("Gross sales")).toBeTruthy();
    expect(screen.getByText(/Commission applied:/)).toBeTruthy();
    expect(screen.getByText("Net earnings")).toBeTruthy();
    expect(screen.queryByText(/payout/i)).toBeNull();
    expect(screen.queryByText(/held balance/i)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Today" }));
    await user.click(screen.getByRole("button", { name: "Last 7 days" }));
    await user.click(screen.getByRole("button", { name: "Custom range" }));
    expect(screen.getByLabelText("From date")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-11-28" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-11-20" } });
    expect(screen.getByRole("alert").textContent).toContain(
      "End date must be on or after the start date.",
    );

    cleanup();
    const spy = vi.spyOn(capabilities, "teacherEarnings", "get").mockReturnValue(false);
    renderPage(<TeacherEarningsPage />, undefined, ["/teacher/earnings"]);
    expect(
      await screen.findByRole("heading", {
        name: "Teacher earnings are not enabled on the connected backend.",
      }),
    ).toBeTruthy();
    spy.mockRestore();
  });

  it("shows error state with retry on failure", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/teacher/earnings`, () =>
        HttpResponse.json({ code: "INTERNAL_ERROR", message: "boom" }, { status: 500 }),
      ),
    );
    renderPage(<TeacherEarningsPage />, undefined, ["/teacher/earnings"]);
    expect(await screen.findByText("Could not load earnings")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  });
});
