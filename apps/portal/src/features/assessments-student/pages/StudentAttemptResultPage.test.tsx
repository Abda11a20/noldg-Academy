import { cleanup, screen } from "@testing-library/react";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StudentAttemptResultPage } from "./StudentAttemptResultPage";
import {
  prepareStudentAssessmentsI18n,
  renderStudentDataRoutes,
} from "./student-assessments-test-utils";

beforeEach(async () => {
  await prepareStudentAssessmentsI18n("en");
});

afterEach(() => {
  cleanup();
});

function renderResult(attemptId: string) {
  return renderStudentDataRoutes(
    [
      { path: "/student/attempts/:attemptId/result", element: <StudentAttemptResultPage /> },
      { path: "/student/attempts/:attemptId", element: <div>Open attempt redirect</div> },
    ],
    `/student/attempts/${attemptId}/result`,
  );
}

describe("StudentAttemptResultPage", () => {
  it("hides scores and answers when resultsVisible is false and formats resultsAvailableAt in Cairo time", async () => {
    renderResult("attempt-student-hidden");

    expect(await screen.findByText("Results are not visible yet")).toBeTruthy();
    expect(screen.getByText(/Results will be available on .*Cairo time/i)).toBeTruthy();
    expect(screen.queryByText("Answer review")).toBeNull();
    expect(screen.queryByText("Score")).toBeNull();
  });

  it("displays server score, student choice, correct answer, and explanation when resultsVisible is true", async () => {
    renderResult("attempt-student-graded");

    expect(await screen.findByText("Answer review")).toBeTruthy();
    expect(screen.getByText("2 / 2")).toBeTruthy();
    expect(screen.getByText("Submitted manually")).toBeTruthy();
    expect(screen.getAllByText("Correct").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Explanation").length).toBeGreaterThan(0);
  });

  it("redirects in-progress attempts back to the active attempt route and handles 403/404/500", async () => {
    renderResult("attempt-student-resume");
    expect(await screen.findByText("Open attempt redirect")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/attempt-student-graded`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderResult("attempt-student-graded");
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    renderResult("no-such-attempt");
    expect(await screen.findByText("Result not found")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/attempt-student-graded`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderResult("attempt-student-graded");
    expect(await screen.findByText("Could not load result")).toBeTruthy();
  });
});
