import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { http, HttpResponse, nodeServer, resetAccountMockState } from "@noldg/api/mocks/testing";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { renderPage } from "../../../shared/testing/render-page";
import { AdminDeviceRequestsPage } from "./AdminDeviceRequestsPage";

beforeEach(async () => {
  resetAccountMockState();
  await loadRouteNamespace("adminStudents", "en");
  await i18n.changeLanguage("en");
});

afterEach(() => {
  cleanup();
});

describe("AdminDeviceRequestsPage", () => {
  it("switches status tabs, approves with selected replaced device, and validates reject reason", async () => {
    const user = userEvent.setup();
    renderPage(<AdminDeviceRequestsPage />, undefined, ["/admin/device-requests"]);

    expect(await screen.findByText("يوسف كريم")).toBeTruthy();

    // Switch to Approved tab
    await user.click(screen.getByRole("tab", { name: "Approved" }));
    expect(await screen.findByText("سارة محمود")).toBeTruthy();

    // Back to Pending tab and approve with a specific replaced device
    await user.click(screen.getByRole("tab", { name: "Pending" }));
    expect(await screen.findByText("يوسف كريم")).toBeTruthy();

    const reviewButtons = screen.getAllByRole("button", { name: "Review request" });
    if (reviewButtons[0]) await user.click(reviewButtons[0]);

    const firefoxRadio = await screen.findByRole("radio", { name: /Firefox on Windows/i });
    await user.click(firefoxRadio);
    await user.click(screen.getByRole("button", { name: "Approve replacement" }));
    await user.click(await screen.findByRole("button", { name: "Confirm approval" }));

    expect(await screen.findByText("Device change request approved.")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("يوسف كريم")).toBeNull());

    // Reject second pending request with reason validation (confirm disabled when < 3 chars)
    const remainingReview = screen.getByRole("button", { name: "Review request" });
    await user.click(remainingReview);
    await user.click(await screen.findByRole("button", { name: "Reject request" }));

    const confirmReject = (await screen.findByRole("button", {
      name: "Confirm rejection",
    })) as HTMLButtonElement;
    expect(confirmReject.disabled).toBe(true);

    const reasonInput = screen.getByLabelText(/Rejection reason/i);
    await user.type(reasonInput, "Could not verify ownership");
    expect(confirmReject.disabled).toBe(false);
    await user.click(confirmReject);
    expect(await screen.findByText("Device change request rejected.")).toBeTruthy();
  });

  it("handles REQUEST_ALREADY_DECIDED (409) with clear message and refreshes queue, plus capability-off state", async () => {
    const user = userEvent.setup();
    nodeServer.use(
      http.post(`${API_BASE_URL}/admin/device-change-requests/:id/approve`, () =>
        HttpResponse.json({ error: { code: "REQUEST_ALREADY_DECIDED" } }, { status: 409 }),
      ),
    );
    renderPage(<AdminDeviceRequestsPage />, undefined, ["/admin/device-requests"]);

    expect(await screen.findByText("يوسف كريم")).toBeTruthy();
    const reviewButtons = screen.getAllByRole("button", { name: "Review request" });
    if (reviewButtons[0]) await user.click(reviewButtons[0]);
    await user.click(await screen.findByRole("button", { name: "Approve replacement" }));
    await user.click(await screen.findByRole("button", { name: "Confirm approval" }));

    expect(await screen.findByText(/already been decided/i)).toBeTruthy();
    cleanup();

    const original = capabilities.adminDeviceRequests;
    capabilities.adminDeviceRequests = false;
    renderPage(<AdminDeviceRequestsPage />, undefined, ["/admin/device-requests"]);
    expect(await screen.findByText(/not available against the connected server/i)).toBeTruthy();
    capabilities.adminDeviceRequests = original;
    cleanup();

    // Search + rejected tab detail view + 403 and 500 error states
    renderPage(<AdminDeviceRequestsPage />, undefined, ["/admin/device-requests?status=rejected"]);
    expect(await screen.findByText("Tarek Samir")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Review request" }));
    expect(await screen.findByText(/Device sharing is not permitted/i)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Close" }));
    const search = screen.getByLabelText("Search requests");
    await user.type(search, "nobody-matches-xyz");
    expect(await screen.findByText("No requests in this tab")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/device-change-requests`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderPage(<AdminDeviceRequestsPage />, undefined, ["/admin/device-requests"]);
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/device-change-requests`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderPage(<AdminDeviceRequestsPage />, undefined, ["/admin/device-requests"]);
    expect(await screen.findByText("Could not load device change requests")).toBeTruthy();
  });
});
