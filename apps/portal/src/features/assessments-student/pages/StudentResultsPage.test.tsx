import { cleanup, screen, waitFor } from "@testing-library/react";
import { capabilities } from "@noldg/api/config/capabilities";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StudentResultsPage } from "./StudentResultsPage";
import {
  prepareStudentAssessmentsI18n,
  renderStudentDataRoutes,
} from "./student-assessments-test-utils";

const originalFlag = capabilities.meAttemptsList;

beforeEach(async () => {
  capabilities.meAttemptsList = originalFlag;
  await prepareStudentAssessmentsI18n("en");
});

afterEach(() => {
  capabilities.meAttemptsList = originalFlag;
  cleanup();
});

function renderResults(initialEntry = "/student/results") {
  return renderStudentDataRoutes(
    [{ path: "/student/results", element: <StudentResultsPage /> }],
    initialEntry,
  );
}

describe("StudentResultsPage", () => {
  it("lists submitted attempts with visible scores and pending release labels", async () => {
    renderResults();

    expect((await screen.findAllByText(/Previous Algebra Homework/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText("2 / 2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pending release").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "View result" }).length).toBeGreaterThan(0);
  });

  it("forwards URL type, course, and search filters and handles empty, 403, 500, and capability-off", async () => {
    let seenUrl = "";
    nodeServer.use(
      http.get(`${API_BASE_URL}/me/attempts`, ({ request }) => {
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
      JSON.stringify({ type: "homework", courseId: "course-general-secondary-1" }),
    );
    renderResults(`/student/results?filters=${encodedFilters}&q=Algebra`);
    expect(await screen.findByText("No results yet")).toBeTruthy();
    await waitFor(() => expect(seenUrl).toContain("type=homework"));
    expect(seenUrl).toContain("courseId=course-general-secondary-1");
    expect(seenUrl).toContain("q=Algebra");
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/me/attempts`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderResults();
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/me/attempts`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderResults();
    expect(await screen.findByText("Could not load results")).toBeTruthy();
    cleanup();

    capabilities.meAttemptsList = false;
    renderResults();
    expect(await screen.findByText("Results list unavailable")).toBeTruthy();
  });
});
