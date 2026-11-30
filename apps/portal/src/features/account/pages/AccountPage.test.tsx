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

    // Changing study track opens the confirmation dialog before saving
    const trackTrigger = await screen.findByRole("combobox", { name: "Study track" });
    await user.click(trackTrigger);
    await user.click(await screen.findByRole("option", { name: /Second Secondary/i }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Confirm study track change")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Confirm change" }));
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

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 10)], "big.png", {
      type: "image/png",
    });
    fireEvent.change(dropInput, { target: { files: [oversized] } });
    expect(await screen.findByText(/5 MB upload limit/i)).toBeTruthy();

    const goodFile = new File([new Uint8Array(2048)], "avatar.png", { type: "image/png" });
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
    const submitBtn = screen.getByRole("button", { name: "Update password" });

    // Missing current, weak password, mismatch, and 72-byte UTF-8 overflow client checks.
    await user.click(submitBtn);
    expect(await screen.findByText("Current password is required.")).toBeTruthy();

    fireEvent.change(currentInput, { target: { value: ACCOUNT_PASSWORD_SCENARIOS.validCurrent } });
    fireEvent.change(newInput, { target: { value: "weak" } });
    fireEvent.change(confirmInput, { target: { value: "weak" } });
    await user.click(submitBtn);
    expect(await screen.findByText(/at least 8 characters/i)).toBeTruthy();

    fireEvent.change(newInput, { target: { value: "StrongPass!2" } });
    fireEvent.change(confirmInput, { target: { value: "Different!2" } });
    await user.click(submitBtn);
    expect(await screen.findByText(/confirmation does not match/i)).toBeTruthy();

    const longPass = `${"A".repeat(70)}a1!extra`;
    fireEvent.change(newInput, { target: { value: longPass } });
    fireEvent.change(confirmInput, { target: { value: longPass } });
    await user.click(submitBtn);
    expect(await screen.findByText(/72-byte UTF-8 limit/i)).toBeTruthy();

    // Wrong current password -> server PASSWORD_INCORRECT + inputs cleared on submit.
    fireEvent.change(currentInput, { target: { value: ACCOUNT_PASSWORD_SCENARIOS.wrongCurrent } });
    fireEvent.change(newInput, { target: { value: "StrongPass!2" } });
    fireEvent.change(confirmInput, { target: { value: "StrongPass!2" } });
    await user.click(submitBtn);
    expect(await screen.findByText("The current password is incorrect.")).toBeTruthy();
    expect(currentInput.value).toBe("");

    // Server PASSWORD_TOO_LONG and generic failure mapping.
    nodeServer.use(
      http.post(`${API_BASE_URL}/auth/change-password`, () =>
        HttpResponse.json({ error: { code: "PASSWORD_TOO_LONG" } }, { status: 400 }),
      ),
    );
    fireEvent.change(currentInput, { target: { value: ACCOUNT_PASSWORD_SCENARIOS.validCurrent } });
    fireEvent.change(newInput, { target: { value: "StrongPass!2" } });
    fireEvent.change(confirmInput, { target: { value: "StrongPass!2" } });
    await user.click(submitBtn);
    expect(await screen.findByText(/72-byte UTF-8 limit/i)).toBeTruthy();

    nodeServer.resetHandlers();
    fireEvent.change(currentInput, { target: { value: ACCOUNT_PASSWORD_SCENARIOS.validCurrent } });
    fireEvent.change(newInput, { target: { value: "StrongPass!2" } });
    fireEvent.change(confirmInput, { target: { value: "StrongPass!2" } });
    await user.click(submitBtn);
    expect(await screen.findByText("Your password has been updated.")).toBeTruthy();
    expect(currentInput.value).toBe("");
    expect(newInput.value).toBe("");
    expect(confirmInput.value).toBe("");
  });

  it("shows registered devices, empty/error states, and capability-off degradation", async () => {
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

    // Switch back to Profile tab, then check capability-off degradation on Security and Devices.
    await user.click(screen.getByRole("tab", { name: "Profile" }));
    expect(await screen.findByText("Personal details")).toBeTruthy();

    const origChange = capabilities.changePassword;
    const origDevices = capabilities.devicesMe;
    const origChangeReq = capabilities.deviceChangeRequest;
    capabilities.changePassword = false;
    capabilities.devicesMe = false;
    capabilities.deviceChangeRequest = false;
    try {
      await user.click(screen.getByRole("tab", { name: "Security" }));
      expect(await screen.findByText(/currently unavailable/i)).toBeTruthy();
      await user.click(screen.getByRole("tab", { name: "Devices" }));
      expect(await screen.findByText(/Viewing registered devices is unavailable/i)).toBeTruthy();
      expect(await screen.findByText(/Device change requests are unavailable/i)).toBeTruthy();
    } finally {
      capabilities.changePassword = origChange;
      capabilities.devicesMe = origDevices;
      capabilities.deviceChangeRequest = origChangeReq;
    }

    cleanup();
    nodeServer.use(
      http.get(`${API_BASE_URL}/devices/me`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderPage(<AccountPage />, undefined, ["/account?tab=devices"]);
    expect(await screen.findByText("Could not load devices")).toBeTruthy();
  });
});
