import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { ACCOUNT_PASSWORD_SCENARIOS } from "@noldg/api/mocks/fixtures/account";
import {
  AUTH_SCENARIO_EMAILS,
  MOCK_ACCESS_TOKEN,
  MOCK_AUTH_USERS,
} from "@noldg/api/mocks/fixtures/auth";
import { http, HttpResponse, nodeServer, resetAccountMockState } from "@noldg/api/mocks/testing";
import { tokenStore } from "@noldg/api/auth/token-store";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import { renderPage } from "../../../shared/testing/render-page";
import { AccountPage } from "./AccountPage";

beforeEach(async () => {
  resetAccountMockState();
  await loadRouteNamespace("account", "en");
  await i18n.changeLanguage("en");
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("AccountPage profile flows by role", () => {
  it("validates and saves student profile with track change confirmation and handles failure", async () => {
    const student = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.student];
    if (student) setAuthenticatedUser(student);
    const user = userEvent.setup();
    renderPage(<AccountPage />, undefined, ["/account"]);

    const emailField = await screen.findByLabelText("Email address");
    expect((emailField as HTMLInputElement).disabled).toBe(true);

    const nameField = screen.getByLabelText(/Full name/i);
    await user.clear(nameField);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Full name is required.")).toBeTruthy();

    await user.type(nameField, "Mona Updated");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Your profile changes have been saved.")).toBeTruthy();

    // Server error path
    nodeServer.use(
      http.patch(`${API_BASE_URL}/auth/me`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByText("Could not save profile changes. Please try again."),
    ).toBeTruthy();
  });

  it("supports teacher bio and photo upload validation and hides Devices tab for non-students", async () => {
    const teacher = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.approvedTeacher];
    if (teacher) setAuthenticatedUser(teacher);
    const user = userEvent.setup();
    renderPage(<AccountPage />, undefined, ["/account"]);

    expect(screen.queryByRole("tab", { name: "Devices" })).toBeNull();
    const bioField = await screen.findByLabelText(/Teacher bio/i);
    await user.clear(bioField);
    await user.type(bioField, "Experienced calculus teacher.");

    const dropInput = screen.getByLabelText("Profile photo", { selector: "input" });
    const badFile = new File(["pdf"], "doc.pdf", { type: "application/pdf" });
    fireEvent.change(dropInput, { target: { files: [badFile] } });
    expect(await screen.findByText(/valid image file/i)).toBeTruthy();

    const goodFile = new File(["img"], "avatar.png", { type: "image/png" });
    fireEvent.change(dropInput, { target: { files: [goodFile] } });
    expect(await screen.findByText("avatar.png")).toBeTruthy();

    nodeServer.use(
      http.patch(`${API_BASE_URL}/teachers/me/profile`, () =>
        HttpResponse.json({
          name: "Ahmed Teacher",
          bio: "Experienced calculus teacher.",
          avatarUrl: "https://res.cloudinary.com/demo/image/upload/avatar.png",
        }),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Your profile changes have been saved.")).toBeTruthy();
  });

  it("updates admin name and phone without student or teacher fields", async () => {
    const admin = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.admin];
    if (admin) setAuthenticatedUser(admin);
    const user = userEvent.setup();
    renderPage(<AccountPage />, undefined, ["/account"]);

    expect(screen.queryByLabelText(/Parent phone/i)).toBeNull();
    expect(screen.queryByLabelText(/Teacher bio/i)).toBeNull();
    expect(screen.queryByRole("tab", { name: "Devices" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Your profile changes have been saved.")).toBeTruthy();
  });
});

describe("AccountPage security and devices flows", () => {
  it("validates 72-byte limit, maps PASSWORD_INCORRECT, succeeds, and clears sensitive inputs", async () => {
    const student = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.student];
    if (student) setAuthenticatedUser(student);
    const user = userEvent.setup();
    renderPage(<AccountPage />, undefined, ["/account?tab=security"]);

    const currentInput = (await screen.findByLabelText(/Current password/i)) as HTMLInputElement;
    const newInput = screen.getByLabelText(/^New password/i) as HTMLInputElement;
    const confirmInput = screen.getByLabelText(/Confirm new password/i) as HTMLInputElement;

    // 72-byte UTF-8 overflow rejected client-side.
    await user.type(currentInput, ACCOUNT_PASSWORD_SCENARIOS.validCurrent);
    await user.type(newInput, `${"A".repeat(70)}a1!extra`);
    await user.type(confirmInput, `${"A".repeat(70)}a1!extra`);
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByText(/72-byte UTF-8 limit/i)).toBeTruthy();

    // Wrong current password -> server PASSWORD_INCORRECT + inputs cleared on submit.
    await user.clear(currentInput);
    await user.clear(newInput);
    await user.clear(confirmInput);
    await user.type(currentInput, ACCOUNT_PASSWORD_SCENARIOS.wrongCurrent);
    await user.type(newInput, "StrongPass!2");
    await user.type(confirmInput, "StrongPass!2");
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByText("The current password is incorrect.")).toBeTruthy();
    expect(currentInput.value).toBe("");
    expect(newInput.value).toBe("");
    expect(confirmInput.value).toBe("");

    // Success flow
    await user.type(currentInput, ACCOUNT_PASSWORD_SCENARIOS.validCurrent);
    await user.type(newInput, "StrongPass!2");
    await user.type(confirmInput, "StrongPass!2");
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByText("Your password has been updated.")).toBeTruthy();
    expect(currentInput.value).toBe("");
    expect(newInput.value).toBe("");
    expect(confirmInput.value).toBe("");
  });

  it("shows registered devices, current badge, and device-change submission + capability-off degradation", async () => {
    const student = MOCK_AUTH_USERS[AUTH_SCENARIO_EMAILS.student];
    if (student) setAuthenticatedUser(student);
    const user = userEvent.setup();
    renderPage(<AccountPage />, undefined, ["/account?tab=devices"]);

    expect(await screen.findByText("Chrome on Windows")).toBeTruthy();
    expect(screen.getByText("Current device")).toBeTruthy();

    const reasonInput = screen.getByLabelText(/Reason for device change/i);
    await user.type(reasonInput, "Switched to a new phone");
    await user.click(screen.getByRole("button", { name: "Submit device change request" }));
    expect(await screen.findByText(/submitted for review/i)).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Pending review")).toBeTruthy());

    // Capability-off degradation check on security tab
    const original = capabilities.changePassword;
    capabilities.changePassword = false;
    await user.click(screen.getByRole("tab", { name: "Security" }));
    expect(await screen.findByText(/currently unavailable/i)).toBeTruthy();
    capabilities.changePassword = original;
  });
});
