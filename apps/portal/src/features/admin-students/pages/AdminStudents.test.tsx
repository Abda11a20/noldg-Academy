import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { http, HttpResponse, nodeServer, resetAccountMockState } from "@noldg/api/mocks/testing";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { renderPage } from "../../../shared/testing/render-page";
import { AdminStudentDetailPage } from "./AdminStudentDetailPage";
import { AdminStudentsPage } from "./AdminStudentsPage";

beforeEach(async () => {
  resetAccountMockState();
  await loadRouteNamespace("adminStudents", "en");
  await i18n.changeLanguage("en");
});

afterEach(() => {
  cleanup();
});

describe("AdminStudentsPage", () => {
  it("lists students, filters by search and status, and shows capability-off degradation", async () => {
    const user = userEvent.setup();
    renderPage(<AdminStudentsPage />, undefined, ["/admin/students"]);

    expect((await screen.findAllByText("Mona Ali")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("سارة محمود").length).toBeGreaterThan(0);

    const searchInput = screen.getByLabelText("Search students");
    await user.type(searchInput, "Mona");
    await waitFor(() => expect(screen.queryByText("سارة محمود")).toBeNull());
    expect(screen.getAllByText("Mona Ali").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect((await screen.findAllByText("سارة محمود")).length).toBeGreaterThan(0);
    cleanup();

    // Capability-off state
    const original = capabilities.adminStudents;
    capabilities.adminStudents = false;
    renderPage(<AdminStudentsPage />, undefined, ["/admin/students"]);
    expect(await screen.findByText(/not available against the connected server/i)).toBeTruthy();
    capabilities.adminStudents = original;
  });

  it("renders 403 forbidden state cleanly", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/students`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderPage(<AdminStudentsPage />, undefined, ["/admin/students"]);
    expect(await screen.findByText("Access denied")).toBeTruthy();
  });
});

describe("AdminStudentDetailPage", () => {
  function renderDetail(studentId = "student-id") {
    return renderPage(
      <Routes>
        <Route element={<AdminStudentDetailPage />} path="/admin/students/:studentId" />
      </Routes>,
      undefined,
      [`/admin/students/${studentId}`],
    );
  }

  it("displays profile, orders queue link, suspends/reactivates with reason, and revokes device (success & failure)", async () => {
    const user = userEvent.setup();
    renderDetail("student-id");

    expect(await screen.findByRole("heading", { name: "Mona Ali" })).toBeTruthy();
    expect(screen.getAllByText("01011112222").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /View student orders/i }).getAttribute("href")).toBe(
      "/admin/orders?q=Mona%20Ali",
    );

    // Suspend with reason
    await user.click(screen.getByRole("button", { name: "Suspend account" }));
    const reasonField = await screen.findByLabelText(/Reason \(required\)/i);
    await user.type(reasonField, "Temporary policy review");
    const confirmSuspend = screen.getAllByRole("button", { name: "Suspend account" }).at(-1);
    if (confirmSuspend) await user.click(confirmSuspend);
    expect(await screen.findByText("Student account status has been updated.")).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Reactivate account" })).toBeTruthy();

    // Reactivate with reason
    await user.click(screen.getByRole("button", { name: "Reactivate account" }));
    const reactivateReason = await screen.findByLabelText(/Reason \(required\)/i);
    await user.type(reactivateReason, "Review completed");
    const confirmReactivate = screen.getAllByRole("button", { name: "Reactivate account" }).at(-1);
    if (confirmReactivate) await user.click(confirmReactivate);
    expect(await screen.findByRole("button", { name: "Suspend account" })).toBeTruthy();

    // Revoke device failure first
    nodeServer.use(
      http.post(`${API_BASE_URL}/admin/students/:studentId/devices/:deviceId/revoke`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    const revokeButtons = screen.getAllByRole("button", { name: "Revoke device" });
    if (revokeButtons[1]) await user.click(revokeButtons[1]);
    const confirmFail = screen.getAllByRole("button", { name: "Revoke device" }).at(-1);
    if (confirmFail) await user.click(confirmFail);
    expect(await screen.findByText(/Could not revoke the device/i)).toBeTruthy();

    // Revoke device success
    nodeServer.resetHandlers();
    const revokeButtonsAfter = screen.getAllByRole("button", { name: "Revoke device" });
    if (revokeButtonsAfter[1]) await user.click(revokeButtonsAfter[1]);
    const confirmOk = screen.getAllByRole("button", { name: "Revoke device" }).at(-1);
    if (confirmOk) await user.click(confirmOk);
    expect(await screen.findByText("Device revoked successfully.")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("Chrome on Android")).toBeNull());
  });

  it("renders 404, 403, 500, empty devices, and capability-off states cleanly", async () => {
    renderDetail("missing-student");
    expect(await screen.findByText("Student not found")).toBeTruthy();
    cleanup();

    // Student with zero devices + deviceRevoke capability off
    renderDetail("student-tarek");
    expect(await screen.findByText(/No devices are currently registered/i)).toBeTruthy();
    cleanup();

    const origRevoke = capabilities.deviceRevoke;
    capabilities.deviceRevoke = false;
    renderDetail("student-id");
    expect(await screen.findByText(/Device revocation is not available/i)).toBeTruthy();
    capabilities.deviceRevoke = origRevoke;
    cleanup();

    const origAdminStudents = capabilities.adminStudents;
    capabilities.adminStudents = false;
    renderDetail("student-id");
    expect(await screen.findByText(/not available against the connected server/i)).toBeTruthy();
    capabilities.adminStudents = origAdminStudents;
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/students/:id`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderDetail("student-id");
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/admin/students/:id`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderDetail("student-id");
    expect(await screen.findByText("Could not load students")).toBeTruthy();
    nodeServer.resetHandlers();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("heading", { name: "Mona Ali" })).toBeTruthy();
  });
});
