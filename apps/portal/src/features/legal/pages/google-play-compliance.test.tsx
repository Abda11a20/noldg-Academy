import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  AUTH_SCENARIO_PHONES,
  MOCK_ACCESS_TOKEN,
  MOCK_AUTH_USERS,
} from "@noldg/api/mocks/fixtures/auth";
import { tokenStore } from "@noldg/api/auth/token-store";
import {
  clearAuthSession,
  getAuthSnapshot,
  setAuthenticatedUser,
} from "../../../shared/auth/auth-store";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { getNavigationForRole } from "../../../shared/navigation/navigation";
import { setPlayStoreModeForTest } from "../../../shared/platform/play-store";
import { renderPage } from "../../../shared/testing/render-page";
import { CheckoutPage } from "../../orders/index";
import { DeleteAccountPage } from "./DeleteAccountPage";
import { PrivacyPolicyPage } from "./PrivacyPolicyPage";
import { TermsPage } from "./TermsPage";

beforeEach(async () => {
  await loadRouteNamespace(["account", "browse", "orders"], "en");
  await i18n.changeLanguage("en");
  setPlayStoreModeForTest(undefined);
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  tokenStore.clear();
  setPlayStoreModeForTest(undefined);
});

describe("Google Play compliance legal pages and account deletion", () => {
  it("renders public Privacy Policy, Terms of Service, and signed-out Delete Account pages", () => {
    renderPage(<PrivacyPolicyPage />, undefined, ["/privacy"]);
    expect(screen.getByRole("heading", { name: "Privacy Policy" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Delete Account" }).length).toBeGreaterThan(0);

    cleanup();
    renderPage(<TermsPage />, undefined, ["/terms"]);
    expect(screen.getByRole("heading", { name: "Terms of Service" })).toBeTruthy();

    cleanup();
    renderPage(<DeleteAccountPage />, undefined, ["/delete-account"]);
    expect(screen.getByRole("heading", { name: "Account & Data Deletion" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in to delete account" })).toBeTruthy();
  });

  it("allows an authenticated student to confirm and permanently delete their account", async () => {
    const student = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.student];
    if (student) setAuthenticatedUser(student);
    tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });

    const user = userEvent.setup();
    renderPage(
      <Routes>
        <Route element={<DeleteAccountPage />} path="/delete-account" />
        <Route element={<div>Signed out login view</div>} path="/login" />
      </Routes>,
      undefined,
      ["/delete-account"],
    );

    const passwordInput = screen.getByLabelText(/Account password to confirm/i);
    await user.type(passwordInput, "wrong-password");
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.click(await screen.findByRole("button", { name: "Yes, delete account" }));
    expect(await screen.findByText("The password you entered is incorrect.")).toBeTruthy();

    await user.type(passwordInput, "ValidPassword123!");
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.click(await screen.findByRole("button", { name: "Yes, delete account" }));

    await waitFor(() => {
      expect(screen.getByText("Signed out login view")).toBeTruthy();
    });
    expect(getAuthSnapshot().status).toBe("anonymous");
  });

  it("hides self-deletion form for super_admin users", () => {
    const superAdmin = MOCK_AUTH_USERS[AUTH_SCENARIO_PHONES.superAdmin];
    if (superAdmin) setAuthenticatedUser(superAdmin);
    renderPage(<DeleteAccountPage />, undefined, ["/delete-account"]);
    expect(screen.queryByRole("button", { name: "Delete my account" })).toBeNull();
    expect(screen.getByText(/Super administrator accounts cannot be self-deleted/i)).toBeTruthy();
  });
});

describe("Google Play consumption-only mode guards", () => {
  it("hides checkout, pricing, subscribe CTA, and purchases nav strictly in Play Store mode", () => {
    expect(getNavigationForRole("student").some((item) => item.id === "student-purchases")).toBe(
      true,
    );

    setPlayStoreModeForTest(true);
    expect(getNavigationForRole("student").some((item) => item.id === "student-purchases")).toBe(
      false,
    );

    renderPage(
      <Routes>
        <Route element={<CheckoutPage />} path="/student/checkout/:productId" />
      </Routes>,
      undefined,
      ["/student/checkout/product-introduction"],
    );
    expect(screen.getByText("In-app purchases are not available")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
  });
});
