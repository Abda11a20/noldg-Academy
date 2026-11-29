import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "../constants/http";
import { nodeServer } from "../mocks/node";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

const legacyAttemptData = {
  id: "legacy-att-1",
  assessmentId: "legacy-assess-1",
  status: "in_progress",
  lastSequence: 0,
  totalPoints: 2,
  score: null,
  startedAt: "2026-11-29T10:00:00.000Z",
  expiresAt: "2026-11-29T10:30:00.000Z",
  submittedAt: null,
  submissionReason: null,
  assessment: { id: "legacy-assess-1", title: "Live Exam", type: "exam" },
  answers: [
    {
      assessmentQuestionId: "aq-live-1",
      question: {
        id: "aq-live-1",
        position: 0,
        text: "Live MCQ?",
        options: ["Choice A", "Choice B"],
      },
      answer: null,
    },
  ],
};

describe("student attempt endpoints in live mode", () => {
  it("disables unsupported target capabilities and adapts live attempt lifecycle routes", async () => {
    vi.stubEnv("VITE_API_MODE", "live");
    vi.resetModules();
    const { capabilities } = await import("../config/capabilities");
    const { AppError: LiveAppError } = await import("../errors/app-error");
    const endpoints = await import("./attempts");

    expect(capabilities.studentAssessmentList).toBe(false);
    expect(capabilities.attemptTabLeaves).toBe(false);
    expect(capabilities.resultsVisibility).toBe(false);
    expect(capabilities.attemptDeadlineField).toBe(true);
    expect(capabilities.quizUnlockState).toBe(false);
    expect(capabilities.meAttemptsList).toBe(false);

    await expect(
      endpoints.listStudentAssessments({ page: 1, pageSize: 20 }),
    ).rejects.toBeInstanceOf(LiveAppError);
    await expect(endpoints.getStudentAssessment("legacy-assess-1")).rejects.toBeInstanceOf(
      LiveAppError,
    );
    await expect(endpoints.listMyAttempts({ page: 1, pageSize: 20 })).rejects.toBeInstanceOf(
      LiveAppError,
    );

    let savedBody: unknown;
    let submittedBody: unknown;
    nodeServer.use(
      http.post(`${API_BASE_URL}/attempts`, () =>
        HttpResponse.json({ success: true, message: "started", data: legacyAttemptData }),
      ),
      http.patch(`${API_BASE_URL}/attempts/legacy-att-1/answers`, async ({ request }) => {
        savedBody = await request.json();
        return HttpResponse.json({
          success: true,
          message: "saved",
          data: { ...legacyAttemptData, lastSequence: 1 },
        });
      }),
      http.post(`${API_BASE_URL}/attempts/legacy-att-1/submit`, async ({ request }) => {
        submittedBody = await request.json();
        return HttpResponse.json({
          success: true,
          message: "submitted",
          data: {
            ...legacyAttemptData,
            status: "graded",
            score: 2,
            submittedAt: "2026-11-29T10:12:00.000Z",
            submissionReason: "manual",
          },
        });
      }),
      http.get(`${API_BASE_URL}/attempts/legacy-att-1`, () =>
        HttpResponse.json({
          success: true,
          message: "ok",
          data: {
            ...legacyAttemptData,
            status: "graded",
            score: 2,
            submittedAt: "2026-11-29T10:12:00.000Z",
            submissionReason: "manual",
          },
        }),
      ),
    );

    const started = await endpoints.startStudentAttempt("legacy-assess-1");
    expect(started.deadlineAt).toBe("2026-11-29T10:30:00.000Z");

    const saved = await endpoints.saveAttemptAnswers("legacy-att-1", {
      sequence: 1,
      answers: [{ questionId: "aq-live-1", selectedIndex: 1 }],
      tabLeaves: 2,
    });
    expect(saved.lastSequence).toBe(1);
    expect(savedBody).toEqual({
      sequence: 1,
      answers: [{ assessmentQuestionId: "aq-live-1", answer: 1 }],
    });

    const submitted = await endpoints.submitStudentAttempt("legacy-att-1");
    expect(submittedBody).toEqual({});
    expect(submitted).toMatchObject({ status: "graded", resultsVisible: true, score: 2, total: 2 });

    const detail = await endpoints.getStudentAttempt("legacy-att-1");
    expect(detail.resultsVisible).toBe(true);
    expect(detail.score).toBe(2);
    expect(detail.review).toBeUndefined();
  });
});
