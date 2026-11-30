import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { capabilities } from "@noldg/api/config/capabilities";
import { tokenStore } from "@noldg/api/auth/token-store";
import {
  AUTH_SCENARIO_EMAILS,
  MOCK_ACCESS_TOKEN,
  MOCK_AUTH_USERS,
} from "@noldg/api/mocks/fixtures/auth";
import { resetSettingsAuditMockState } from "@noldg/api/mocks/testing";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { renderPage } from "../../../shared/testing/render-page";
import { AuditLogPage } from "./AuditLogPage";

const SUPER_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.superAdmin]!;
const PLAIN_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.admin]!;

beforeEach(async () => {
  resetSettingsAuditMockState();
  await loadRouteNamespace("auditLog", "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  setAuthenticatedUser(SUPER_ADMIN);
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("AuditLogPage", () => {
  it("blocks plain admin with a clean permission state", async () => {
    setAuthenticatedUser(PLAIN_ADMIN);
    renderPage(<AuditLogPage />, undefined, ["/admin/audit"]);
    expect(
      (await screen.findAllByText("You do not have access to this page.")).length,
    ).toBeGreaterThan(0);
  });

  it("loads append-only entries, validates date range, and opens before/after DetailBlock dialog", async () => {
    const user = userEvent.setup();
    renderPage(<AuditLogPage />, undefined, ["/admin/audit"]);

    expect(
      await screen.findByText("The audit log is append-only; entries cannot be edited or deleted."),
    ).toBeTruthy();

    const detailButtons = await screen.findAllByRole("button", { name: "View details" });
    await user.click(detailButtons[0]!);
    expect(await screen.findByText("Audit entry details")).toBeTruthy();
    expect(await screen.findByRole("region", { name: "Before" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "After" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.change(screen.getByLabelText("Actor ID"), { target: { value: "super-admin-id" } });
    fireEvent.change(screen.getByLabelText("Entity ID"), { target: { value: "settings-1" } });
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-11-28" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-11-20" } });
    expect(screen.getByRole("alert").textContent).toContain(
      "End date must be on or after the start date.",
    );
    await user.click(screen.getByRole("button", { name: "Reset filters" }));

    cleanup();
    const spy = vi.spyOn(capabilities, "auditLog", "get").mockReturnValue(false);
    renderPage(<AuditLogPage />, undefined, ["/admin/audit"]);
    expect(
      await screen.findByRole("heading", {
        name: "Audit log is not enabled on the connected backend.",
      }),
    ).toBeTruthy();
    spy.mockRestore();
  });
});
