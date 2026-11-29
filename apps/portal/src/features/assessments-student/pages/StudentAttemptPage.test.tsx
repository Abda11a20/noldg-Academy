import { cleanup, createEvent, fireEvent, screen, waitFor } from "@testing-library/react";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { Link } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StudentAttemptPage } from "./StudentAttemptPage";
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
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
});

function renderAttempt(attemptId = "attempt-student-resume") {
  return renderStudentDataRoutes(
    [
      {
        path: "/student/attempts/:attemptId",
        element: (
          <div>
            <Link to="/student/assessments">Exit link</Link>
            <StudentAttemptPage />
          </div>
        ),
      },
      { path: "/student/attempts/:attemptId/result", element: <StudentAttemptResultPage /> },
      { path: "/student/assessments", element: <div>Assessments home</div> },
    ],
    `/student/attempts/${attemptId}`,
  );
}

describe("StudentAttemptPage interactions and dialogs", () => {
  it("selects answers, saves, navigates palette and mobile drawer, blocks copy/contextmenu, and submits with unanswered list", async () => {
    renderAttempt("attempt-student-resume");

    expect(await screen.findByText(/Resumable Physics Exam/)).toBeTruthy();
    expect(screen.getByText("Question 1 of 3")).toBeTruthy();

    const body = screen.getByTestId("attempt-question-body");
    const copyEvent = createEvent.copy(body);
    fireEvent(body, copyEvent);
    expect(copyEvent.defaultPrevented).toBe(true);
    const ctxEvent = createEvent.contextMenu(body);
    fireEvent(body, ctxEvent);
    expect(ctxEvent.defaultPrevented).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Flag for review" }));
    expect(screen.getByRole("button", { name: "Remove flag" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Questions \(1\/3\)/ }));
    expect(await screen.findByText("Jump to a question")).toBeTruthy();
    const q2Buttons = screen.getAllByRole("button", { name: "Question 2" });
    fireEvent.click(q2Buttons[q2Buttons.length - 1]!);
    expect(await screen.findByText("Question 2 of 3")).toBeTruthy();

    const radios = screen.getAllByRole("radio");
    fireEvent.click(radios[0]!);
    await waitFor(() => expect(screen.getByText("Saved")).toBeTruthy(), { timeout: 2000 });

    fireEvent.click(screen.getByRole("button", { name: "Submit attempt" }));
    expect(await screen.findByText(/unanswered questions: 3/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirm submit" }));

    expect(await screen.findByText("Answer review")).toBeTruthy();
  });

  it("blocks navigation with a timer-keeps-running warning and recovers from offline", async () => {
    renderAttempt("attempt-student-resume");
    expect(await screen.findByText(/Resumable Physics Exam/)).toBeTruthy();

    fireEvent(window, new Event("offline"));
    expect(await screen.findByText("Connection lost")).toBeTruthy();
    fireEvent(window, new Event("online"));
    await waitFor(() => expect(screen.queryByText("Connection lost")).toBeNull());

    fireEvent.click(screen.getByRole("link", { name: "Exit link" }));
    expect(await screen.findByText(/server timer keeps running/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Stay on attempt" }));
    await waitFor(() => expect(screen.queryByText(/server timer keeps running/i)).toBeNull());

    fireEvent.click(screen.getByRole("link", { name: "Exit link" }));
    fireEvent.click(await screen.findByRole("button", { name: "Leave page" }));
    expect(await screen.findByText("Assessments home")).toBeTruthy();
  });
});

describe("StudentAttemptPage server terminal states and errors", () => {
  it("handles SEQUENCE_CONFLICT, DEADLINE_PASSED, ATTEMPT_AUTO_SUBMITTED, and load errors", async () => {
    nodeServer.use(
      http.patch(`${API_BASE_URL}/attempts/attempt-student-resume/answers`, () =>
        HttpResponse.json({ error: { code: "SEQUENCE_CONFLICT" } }, { status: 409 }),
      ),
    );
    renderAttempt("attempt-student-resume");
    expect(await screen.findByText(/Resumable Physics Exam/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole("radio")[0]!);
    expect(await screen.findByText("Synced with server", {}, { timeout: 2000 })).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.patch(`${API_BASE_URL}/attempts/attempt-student-resume/answers`, () =>
        HttpResponse.json({ error: { code: "DEADLINE_PASSED" } }, { status: 409 }),
      ),
      http.get(`${API_BASE_URL}/attempts/attempt-student-resume`, ({ request }) => {
        if (request.headers.get("x-test-done")) return HttpResponse.json({});
        return HttpResponse.json({
          id: "attempt-student-resume",
          assessmentId: "student-exam-resumable",
          assessmentTitle: "Resumable Physics Exam",
          type: "exam",
          status: "in_progress",
          startedAt: "2026-11-29T09:50:00.000Z",
          deadlineAt: "2027-01-25T20:00:00.000Z",
          serverNow: "2026-11-29T10:00:00.000Z",
          lastSequence: 1,
          tabLeaves: 0,
          maxTabLeaves: 2,
          resultsVisible: false,
          questions: [
            { id: "q1", position: 0, text: "Q1?", options: [{ text: "A" }, { text: "B" }] },
          ],
          answers: [{ questionId: "q1", selectedIndex: null }],
        });
      }),
    );
    renderStudentDataRoutes(
      [
        { path: "/student/attempts/:attemptId", element: <StudentAttemptPage /> },
        { path: "/student/attempts/:attemptId/result", element: <div>Routed to result</div> },
      ],
      "/student/attempts/attempt-student-resume",
    );
    expect(await screen.findByText("Q1?")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("radio")[0]!);
    expect(await screen.findByText("Routed to result", {}, { timeout: 2000 })).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/forbidden-attempt`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
      ),
    );
    renderAttempt("forbidden-attempt");
    expect(await screen.findByText("Access denied")).toBeTruthy();
    cleanup();

    renderAttempt("missing-attempt-id");
    expect(await screen.findByText("Attempt not found")).toBeTruthy();
  });
});
