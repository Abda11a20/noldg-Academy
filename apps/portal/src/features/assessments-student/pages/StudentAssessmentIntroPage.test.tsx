import { cleanup, fireEvent, screen } from "@testing-library/react";
import { capabilities } from "@noldg/api/config/capabilities";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StudentAssessmentIntroPage } from "./StudentAssessmentIntroPage";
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

function renderIntro(assessmentId: string) {
  return renderStudentDataRoutes(
    [
      { path: "/student/assessments/:assessmentId", element: <StudentAssessmentIntroPage /> },
      { path: "/student/attempts/:attemptId", element: <div>Attempt screen</div> },
    ],
    `/student/assessments/${assessmentId}`,
  );
}

describe("StudentAssessmentIntroPage", () => {
  it("shows rules and navigates to the started attempt on Start click", async () => {
    renderIntro("student-exam-open");

    expect(await screen.findByText(/Midterm Algebra Exam/)).toBeTruthy();
    expect(screen.getByText(/saved automatically/i)).toBeTruthy();
    expect(screen.getByText(/Submitting is final/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Start assessment" }));
    expect(await screen.findByText("Attempt screen")).toBeTruthy();
  });

  it("shows Continue action and past attempts for a resumable assessment", async () => {
    renderIntro("student-exam-resumable");

    expect(await screen.findByText(/Resumable Physics Exam/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Continue attempt" }).getAttribute("href")).toBe(
      "/student/attempts/attempt-student-resume",
    );
    expect(screen.getByText("Previous attempts")).toBeTruthy();
  });

  it("disables Start with explicit reasons for not open, not targeted, and limit reached", async () => {
    renderIntro("student-exam-upcoming");
    expect(await screen.findByText("This assessment is not currently open.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start assessment" })).toHaveProperty(
      "disabled",
      true,
    );
    cleanup();

    renderIntro("student-exam-not-targeted");
    expect(await screen.findByText("This assessment is not assigned to your group.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start assessment" })).toHaveProperty(
      "disabled",
      true,
    );
    cleanup();

    renderIntro("student-exam-limit-reached");
    expect(
      await screen.findByText("You have used all allowed attempts for this assessment."),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start assessment" })).toHaveProperty(
      "disabled",
      true,
    );
  });

  it("handles 404, 403, and capability-off live states", async () => {
    renderIntro("does-not-exist");
    expect(await screen.findByText("Assessment not found")).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/me/assessments/student-exam-open`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderIntro("student-exam-open");
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    capabilities.studentAssessmentList = false;
    renderIntro("student-exam-open");
    expect(await screen.findByText("Assessment overview unavailable")).toBeTruthy();
  });
});
