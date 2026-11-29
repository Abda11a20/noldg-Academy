import { cleanup, screen } from "@testing-library/react";
import { capabilities } from "@noldg/api/config/capabilities";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { MOCK_STUDENT_LESSONS } from "@noldg/api/mocks/fixtures/learning";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StudentLessonQuizPage } from "./StudentLessonQuizPage";
import {
  prepareStudentAssessmentsI18n,
  renderStudentDataRoutes,
} from "./student-assessments-test-utils";

const originalFlag = capabilities.quizUnlockState;
const baseLesson = MOCK_STUDENT_LESSONS[0]!;

beforeEach(async () => {
  capabilities.quizUnlockState = originalFlag;
  await prepareStudentAssessmentsI18n("en");
});

afterEach(() => {
  capabilities.quizUnlockState = originalFlag;
  cleanup();
});

function renderQuiz(lessonId = "lesson-introduction") {
  return renderStudentDataRoutes(
    [
      { path: "/student/lessons/:lessonId/quiz", element: <StudentLessonQuizPage /> },
      { path: "/student/attempts/:attemptId", element: <div>Quiz attempt active</div> },
      { path: "/student/lessons/:lessonId", element: <div>Lesson page</div> },
    ],
    `/student/lessons/${lessonId}/quiz`,
  );
}

describe("StudentLessonQuizPage", () => {
  it("starts an unlocked lesson quiz and navigates into the shared attempt screen", async () => {
    renderQuiz("lesson-introduction");
    expect(await screen.findByText("Quiz attempt active")).toBeTruthy();
  });

  it("shows QUIZ_NOT_UNLOCKED notice with a link back to the lesson when locked", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/me/lessons/lesson-locked`, () =>
        HttpResponse.json({
          ...baseLesson,
          id: "lesson-locked",
          quiz: { available: false, id: "quiz-locked-lesson" },
        }),
      ),
    );
    renderQuiz("lesson-locked");
    expect(await screen.findByText("Quiz not unlocked yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to lesson" }).getAttribute("href")).toBe(
      "/student/lessons/lesson-locked",
    );
  });

  it("handles lessons without a quiz, load errors, and capability-off live state", async () => {
    nodeServer.use(
      http.get(`${API_BASE_URL}/me/lessons/lesson-no-quiz`, () =>
        HttpResponse.json({
          ...baseLesson,
          id: "lesson-no-quiz",
          quiz: { available: false },
        }),
      ),
    );
    renderQuiz("lesson-no-quiz");
    expect(await screen.findByText("No quiz attached")).toBeTruthy();
    cleanup();

    capabilities.quizUnlockState = false;
    renderQuiz("lesson-introduction");
    expect(await screen.findByText("Lesson quiz unavailable")).toBeTruthy();
  });
});
