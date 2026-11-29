import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { capabilities } from "@noldg/api/config/capabilities";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StudentAssessmentsPage } from "./StudentAssessmentsPage";
import {
  prepareStudentAssessmentsI18n,
  renderStudentDataRoutes,
} from "./student-assessments-test-utils";

const originalFlag = capabilities.studentAssessmentList;

beforeEach(async () => {
  capabilities.studentAssessmentList = originalFlag;
  await prepareStudentAssessmentsI18n("en");
});

afterEach(() => {
  capabilities.studentAssessmentList = originalFlag;
  cleanup();
});

function renderList(initialEntry = "/student/assessments") {
  return renderStudentDataRoutes(
    [{ path: "/student/assessments", element: <StudentAssessmentsPage /> }],
    initialEntry,
  );
}

describe("StudentAssessmentsPage", () => {
  it("renders open assessments with Start and Continue actions and switches across all four tabs", async () => {
    renderList();

    expect((await screen.findAllByText(/Midterm Algebra Exam/)).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Start" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Continue" }).length).toBeGreaterThan(0);

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Upcoming" }));
    fireEvent.click(screen.getByRole("tab", { name: "Upcoming" }));
    expect((await screen.findAllByText(/Upcoming Geometry Exam/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Opens soon").length).toBeGreaterThan(0);

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Submitted" }));
    fireEvent.click(screen.getByRole("tab", { name: "Submitted" }));
    expect(
      (await screen.findAllByText(/Submitted Exam \(Delayed Results\)/)).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "View result" }).length).toBeGreaterThan(0);

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Closed" }));
    fireEvent.click(screen.getByRole("tab", { name: "Closed" }));
    expect((await screen.findAllByText(/Closed Past Exam/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Not taken").length).toBeGreaterThan(0);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("restores filters from URL parameters and forwards them to the API", async () => {
    let seenUrl = "";
    nodeServer.use(
      http.get(`${API_BASE_URL}/me/assessments`, ({ request }) => {
        seenUrl = request.url;
        return HttpResponse.json({
          items: [],
          page: 1,
          pageSize: 20,
          total: 0,
          serverNow: "2026-11-29T10:00:00.000Z",
        });
      }),
    );

    const encodedFilters = encodeURIComponent(
      JSON.stringify({ status: "open", type: "homework", courseId: "course-general-secondary-1" }),
    );
    renderList(`/student/assessments?filters=${encodedFilters}&q=Linear`);

    expect(await screen.findByText("No assessments here")).toBeTruthy();
    await waitFor(() => expect(seenUrl).toContain("type=homework"));
    expect(seenUrl).toContain("courseId=course-general-secondary-1");
    expect(seenUrl).toContain("q=Linear");
  });

  it("handles 503 server error with retry, 403 forbidden, and live capability-off states", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/me/assessments`, () =>
        HttpResponse.json({ error: { code: "UNAVAILABLE" } }, { status: 503 }),
      ),
    );
    renderList();
    expect(await screen.findByText("Could not load assessments")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/me/assessments`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderList();
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    capabilities.studentAssessmentList = false;
    renderList();
    expect(await screen.findByText("Assessments list unavailable")).toBeTruthy();
  });
});
