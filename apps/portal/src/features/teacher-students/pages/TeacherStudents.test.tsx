import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { tokenStore } from "@noldg/api/auth/token-store";
import { MOCK_ACCESS_TOKEN } from "@noldg/api/mocks/fixtures/auth";
import {
  http,
  HttpResponse,
  nodeServer,
  resetTeacherStudentsMockState,
} from "@noldg/api/mocks/testing";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { renderPage } from "../../../shared/testing/render-page";
import { TeacherStudentDetailPage } from "./TeacherStudentDetailPage";
import { TeacherStudentsPage } from "./TeacherStudentsPage";

const PII_PATTERN = /@|\+20|01\d{9}|phone|email/i;

beforeEach(async () => {
  resetTeacherStudentsMockState();
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  await loadRouteNamespace("teacherStudents", "en");
  await i18n.changeLanguage("en");
});

afterEach(() => {
  cleanup();
});

function renderDetail(studentId = "student-id") {
  return renderPage(
    <Routes>
      <Route element={<TeacherStudentDetailPage />} path="/teacher/students/:studentId" />
    </Routes>,
    undefined,
    [`/teacher/students/${studentId}`],
  );
}

describe("TeacherStudentsPage", () => {
  it("lists students without contact details, filters via URL, and shows empty-filtered state", async () => {
    const user = userEvent.setup();
    renderPage(<TeacherStudentsPage />, undefined, ["/teacher/students?activity=active"]);

    expect((await screen.findAllByText("منى علي — Mona Ali")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("يوسف كريم — Youssef Karim").length).toBeGreaterThan(0);
    expect(screen.queryByText("Tarek Samir — طارق سمير")).toBeNull();
    expect(document.body.textContent ?? "").not.toMatch(PII_PATTERN);

    const detailLinks = screen.getAllByRole("link", { name: "View details" });
    expect(detailLinks[0]?.getAttribute("href")).toBe("/teacher/students/student-id");

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect((await screen.findAllByText("Tarek Samir — طارق سمير")).length).toBeGreaterThan(0);

    await user.type(screen.getByLabelText("Search by student name"), "zzz");
    expect(await screen.findByText("No matching students")).toBeTruthy();
  });

  it("renders unfiltered empty, 403, 500 retry, and capability-off states", async () => {
    const user = userEvent.setup();
    nodeServer.use(
      http.get(`${API_BASE_URL}/teacher/students`, () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 20, total: 0 }),
      ),
    );
    renderPage(<TeacherStudentsPage />, undefined, ["/teacher/students"]);
    expect(await screen.findByText("No students found")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/teacher/students`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderPage(<TeacherStudentsPage />, undefined, ["/teacher/students"]);
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/teacher/students`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderPage(<TeacherStudentsPage />, undefined, ["/teacher/students"]);
    expect(await screen.findByText("Could not load students")).toBeTruthy();
    nodeServer.resetHandlers();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect((await screen.findAllByText("منى علي — Mona Ali")).length).toBeGreaterThan(0);
    cleanup();

    const original = capabilities.teacherStudents;
    capabilities.teacherStudents = false;
    renderPage(<TeacherStudentsPage />, undefined, ["/teacher/students"]);
    expect(await screen.findByText(/students list is currently unavailable/i)).toBeTruthy();
    capabilities.teacherStudents = original;
  });

  it("rejects a server payload that leaks student contact details", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/teacher/students`, () =>
        HttpResponse.json({
          items: [
            {
              id: "leaky",
              displayName: "Leaky Student",
              track: null,
              courses: [],
              activity: "active",
              lastActivityAt: null,
              phone: "+201000000000",
            },
          ],
          page: 1,
          pageSize: 20,
          total: 1,
        }),
      ),
    );
    renderPage(<TeacherStudentsPage />, undefined, ["/teacher/students"]);
    expect(await screen.findByText("Could not load students")).toBeTruthy();
    expect(screen.queryByText("Leaky Student")).toBeNull();
    expect(screen.queryByText("+201000000000")).toBeNull();
  });
});

describe("TeacherStudentDetailPage", () => {
  it("shows progress, results, purchases, and grants free access after confirmation", async () => {
    const user = userEvent.setup();
    renderDetail("student-id");

    expect(await screen.findByRole("heading", { name: "منى علي — Mona Ali" })).toBeTruthy();
    expect(screen.getByText("4 of 6 lessons watched")).toBeTruthy();
    expect(screen.getByText("9 / 10 (90%)")).toBeTruthy();
    expect(screen.getAllByText("ORD-2026-00001").length).toBeGreaterThan(0);
    expect(await screen.findByText("منحة تفوق دراسي — Academic excellence")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(PII_PATTERN);

    await user.click(screen.getByRole("button", { name: "Grant free access" }));
    const dialog = await screen.findByRole("dialog", { name: "Grant free access" });
    await user.click(within(dialog).getByRole("button", { name: "Review grant" }));
    expect(within(dialog).getByText("Select a product to grant.")).toBeTruthy();
    expect(within(dialog).getByText("Enter a reason of at least 3 characters.")).toBeTruthy();

    await user.click(await within(dialog).findByRole("radio", { name: /Foundations package/ }));
    await user.type(within(dialog).getByLabelText(/Reason for free grant/), "Sibling support");
    await user.click(within(dialog).getByRole("button", { name: "Review grant" }));

    const confirm = await screen.findByRole("dialog", { name: "Confirm free access grant" });
    expect(within(confirm).getByText(/Foundations package/)).toBeTruthy();
    await user.click(within(confirm).getByRole("button", { name: "Confirm grant" }));

    expect(await screen.findByText("Free access granted successfully.")).toBeTruthy();
    expect(await screen.findByText("Sibling support")).toBeTruthy();
  });

  it("maps GRANT_ALREADY_EXISTS and PRODUCT_NOT_OWNED_BY_TEACHER to clear messages", async () => {
    const user = userEvent.setup();
    renderDetail("student-id");
    await screen.findByRole("heading", { name: "منى علي — Mona Ali" });

    const submitGrant = async (productLabel: RegExp) => {
      await user.click(screen.getByRole("button", { name: "Grant free access" }));
      const dialog = await screen.findByRole("dialog", { name: "Grant free access" });
      await user.click(await within(dialog).findByRole("radio", { name: productLabel }));
      await user.type(within(dialog).getByLabelText(/Reason for free grant/), "Repeat grant");
      await user.click(within(dialog).getByRole("button", { name: "Review grant" }));
      const confirm = await screen.findByRole("dialog", { name: "Confirm free access grant" });
      await user.click(within(confirm).getByRole("button", { name: "Confirm grant" }));
    };

    await submitGrant(/^Introduction/);
    expect(
      await screen.findByText("This student already has access to this product."),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    nodeServer.use(
      http.post(`${API_BASE_URL}/teacher/students/:studentId/grants`, () =>
        HttpResponse.json(
          { error: { code: "PRODUCT_NOT_OWNED_BY_TEACHER", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    await submitGrant(/Algebra bundle/);
    expect(await screen.findByText("You can only grant access to your own products.")).toBeTruthy();
  });

  it("renders 404, 403, error retry, grants capability-off, and detail capability-off states", async () => {
    renderDetail("student-unknown");
    expect(await screen.findByText("Student not found")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/teacher/students/:studentId`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderDetail("student-id");
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();
    nodeServer.resetHandlers();

    nodeServer.use(
      http.get(`${API_BASE_URL}/teacher/students/:studentId`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderDetail("student-id");
    expect(await screen.findByText("Could not load student details")).toBeTruthy();
    cleanup();
    nodeServer.resetHandlers();

    const originalGrants = capabilities.teacherGrants;
    capabilities.teacherGrants = false;
    renderDetail("student-tarek");
    expect(await screen.findByText(/grants are currently unavailable/i)).toBeTruthy();
    expect(screen.getByText("No purchases yet")).toBeTruthy();
    expect(screen.getByText("No assessment submissions yet")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Grant free access" })).toBeNull();
    capabilities.teacherGrants = originalGrants;
    cleanup();

    const originalStudents = capabilities.teacherStudents;
    capabilities.teacherStudents = false;
    renderDetail("student-id");
    expect(await screen.findByText(/Student details are currently unavailable/i)).toBeTruthy();
    capabilities.teacherStudents = originalStudents;
  });
});
