import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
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
import { AdminAccountsPage } from "./AdminAccountsPage";

const SUPER_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.superAdmin]!;
const PLAIN_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.admin]!;

beforeEach(async () => {
  resetSettingsAuditMockState();
  await loadRouteNamespace("adminAccounts", "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  setAuthenticatedUser(SUPER_ADMIN);
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("AdminAccountsPage", () => {
  it("blocks plain admin with a clean permission state", async () => {
    setAuthenticatedUser(PLAIN_ADMIN);
    renderPage(<AdminAccountsPage />, undefined, ["/admin/admins"]);
    expect(
      (await screen.findAllByText("You do not have access to this page.")).length,
    ).toBeGreaterThan(0);
  });

  it("creates an admin with generated password shown once, suspends with reason, and has no delete button", async () => {
    const user = userEvent.setup();
    renderPage(<AdminAccountsPage />, undefined, ["/admin/admins"]);

    expect(await screen.findByRole("heading", { name: "Admin accounts" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Create admin" }));
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Karim Nabil" } });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "karim.admin@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "+201099887766" } });
    await user.click(screen.getByRole("button", { name: "Generate strong password" }));
    await user.click(screen.getByRole("button", { name: "Create admin" }));

    expect(await screen.findByText("Admin account created")).toBeTruthy();
    expect(
      screen.getByText(
        "Copy this password now. It is shown once and cannot be retrieved after closing this dialog.",
      ),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Copy password" }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect((await screen.findAllByText("Karim Nabil")).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Create admin" }));
    await user.click(screen.getByRole("button", { name: "Create admin" }));
    expect(screen.getByText("Enter a name (at least 2 characters).")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "a".repeat(80) } });
    await user.click(screen.getByRole("button", { name: "Create admin" }));
    expect(screen.getByText("Password exceeds the 72-byte UTF-8 limit.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    const suspendButtons = await screen.findAllByRole("button", { name: "Suspend" });
    await user.click(suspendButtons[0]!);
    fireEvent.change(screen.getByLabelText("Reason"), {
      target: { value: "Temporary role rotation" },
    });
    await user.click(screen.getByRole("button", { name: "Confirm suspend" }));
    await waitFor(() => {
      expect(screen.getByText("Admin account status updated.")).toBeTruthy();
    });

    const reactivateButtons = await screen.findAllByRole("button", { name: "Reactivate" });
    await user.click(reactivateButtons[0]!);
    fireEvent.change(screen.getByLabelText("Reason"), {
      target: { value: "Access restored after audit" },
    });
    await user.click(screen.getByRole("button", { name: "Confirm reactivate" }));
    await waitFor(() => {
      expect(screen.getAllByText("Admin account status updated.").length).toBeGreaterThan(0);
    });

    cleanup();
    const spy = vi.spyOn(capabilities, "adminAccounts", "get").mockReturnValue(false);
    renderPage(<AdminAccountsPage />, undefined, ["/admin/admins"]);
    expect(
      await screen.findByRole("heading", {
        name: "Admin account management is not enabled on the connected backend.",
      }),
    ).toBeTruthy();
    spy.mockRestore();
  });
});
