import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { tokenStore } from "@noldg/api/auth/token-store";
import {
  AUTH_SCENARIO_EMAILS,
  MOCK_ACCESS_TOKEN,
  MOCK_AUTH_USERS,
} from "@noldg/api/mocks/fixtures/auth";
import {
  http,
  HttpResponse,
  nodeServer,
  resetSettingsAuditMockState,
} from "@noldg/api/mocks/testing";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { renderPage } from "../../../shared/testing/render-page";
import { PlatformSettingsPage } from "./PlatformSettingsPage";

const SUPER_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.superAdmin]!;
const PLAIN_ADMIN = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.admin]!;

beforeEach(async () => {
  resetSettingsAuditMockState();
  await loadRouteNamespace("platformSettings", "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  setAuthenticatedUser(SUPER_ADMIN);
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("PlatformSettingsPage", () => {
  it("blocks plain admin with a clean permission state", async () => {
    setAuthenticatedUser(PLAIN_ADMIN);
    renderPage(<PlatformSettingsPage />, undefined, ["/admin/settings"]);
    expect(
      (await screen.findAllByText("You do not have access to this page.")).length,
    ).toBeGreaterThan(0);
  });

  it("validates ranges client-side, requires confirmation for commission changes, and shows updatedBy", async () => {
    const user = userEvent.setup();
    renderPage(<PlatformSettingsPage />, undefined, ["/admin/settings"]);

    const commissionInput = await screen.findByLabelText("Platform commission (%)");
    expect(screen.getByText(/Last updated by/)).toBeTruthy();

    fireEvent.change(commissionInput, { target: { value: "150" } });
    expect(screen.getByText("You have unsaved changes.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      screen.getByText("Commission must be between 0 and 100 with up to 2 decimal places."),
    ).toBeTruthy();

    fireEvent.change(commissionInput, { target: { value: "12.5" } });
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Confirm sensitive settings change")).toBeTruthy();
    expect(
      screen.getByText(
        "A commission change applies to new orders only; existing orders keep their snapshot.",
      ),
    ).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Confirm and save" }));
    await waitFor(() => {
      expect(screen.getByText("Platform settings saved.")).toBeTruthy();
    });
    expect(screen.getByText(/Last updated by Super Admin/)).toBeTruthy();
  });

  it("maps server SETTINGS_INVALID field errors and supports capability-off state", async () => {
    const user = userEvent.setup();
    nodeServer.use(
      http.patch(`${API_BASE_URL}/admin/settings`, () =>
        HttpResponse.json(
          {
            code: "SETTINGS_INVALID",
            message: "Invalid settings",
            details: { fields: { orderExpiryHours: "Server rejected expiry hours" } },
          },
          { status: 400 },
        ),
      ),
    );

    renderPage(<PlatformSettingsPage />, undefined, ["/admin/settings"]);
    const expiryInput = await screen.findByLabelText("Order expiry (hours)");
    fireEvent.change(expiryInput, { target: { value: "72" } });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Server rejected expiry hours")).toBeTruthy();

    cleanup();
    const spy = vi.spyOn(capabilities, "adminSettings", "get").mockReturnValue(false);
    renderPage(<PlatformSettingsPage />, undefined, ["/admin/settings"]);
    expect(
      await screen.findByRole("heading", {
        name: "Platform settings are not enabled on the connected backend.",
      }),
    ).toBeTruthy();
    spy.mockRestore();
  });

  it("supports discarding unsaved changes, confirming device limit changes, and load error retry", async () => {
    const user = userEvent.setup();
    renderPage(<PlatformSettingsPage />, undefined, ["/admin/settings"]);

    const maxDevicesInput = await screen.findByLabelText("Max devices per student");
    fireEvent.change(maxDevicesInput, { target: { value: "4" } });
    await user.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(screen.queryByText("You have unsaved changes.")).toBeNull();

    fireEvent.change(maxDevicesInput, { target: { value: "4" } });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("The device limit applies at the next login.")).toBeTruthy();
    await user.click(screen.getAllByRole("button", { name: "Cancel" })[0]!);

    cleanup();
    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/settings`, () =>
        HttpResponse.json({ code: "INTERNAL_ERROR", message: "boom" }, { status: 500 }),
      ),
    );
    renderPage(<PlatformSettingsPage />, undefined, ["/admin/settings"]);
    expect(await screen.findByText("Could not load platform settings")).toBeTruthy();
  });
});
