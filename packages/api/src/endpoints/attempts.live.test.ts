import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";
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

const targetSummary = {
  id: "assess-live-1",
  title: "Midterm",
  type: "exam",
  course: { id: "c1", name: "Math" },
  teacher: { id: "t1", name: "Nour" },
  windowStart: "2026-11-29T08:00:00.000Z",
  windowEnd: "2026-11-30T20:00:00.000Z",
  durationMinutes: 60,
  questionCount: 1,
  availability: "open",
  attemptsUsed: 0,
  maxAttempts: 2,
  currentAttemptId: null,
  resultsVisible: false,
  resultsAvailableAt: "2026-11-30T20:00:00.000Z",
  maxTabLeaves: 3,
  showResults: "after_close",
  serverNow: "2026-11-29T10:00:00.000Z",
};

const targetOpenAttempt = {
  id: "att-live-1",
  assessmentId: "assess-live-1",
  assessmentTitle: "Midterm",
  type: "exam",
  status: "in_progress",
  startedAt: "2026-11-29T10:00:00.000Z",
  deadlineAt: "2026-11-29T11:00:00.000Z",
  serverNow: "2026-11-29T10:00:00.000Z",
  questions: [{ id: "aq-1", position: 0, text: "2+2?", options: [{ text: "3" }, { text: "4" }] }],
  answers: [{ questionId: "aq-1", selectedIndex: null }],
  lastSequence: 0,
  tabLeaves: 0,
  maxTabLeaves: 3,
};

const targetReviewAttempt = {
  id: "att-live-1",
  assessmentId: "assess-live-1",
  assessmentTitle: "Midterm",
  type: "exam",
  status: "graded",
  startedAt: "2026-11-29T10:00:00.000Z",
  submittedAt: "2026-11-29T10:15:00.000Z",
  submitReason: "manual",
  serverNow: "2026-12-01T10:00:00.000Z",
  lastSequence: 1,
  tabLeaves: 1,
  resultsVisible: true,
  score: 1,
  total: 1,
  review: [
    {
      question: targetOpenAttempt.questions[0],
      selectedIndex: 1,
      correctIndex: 1,
      explanation: "Basic math",
    },
  ],
};

it("uses native target /me/assessments, /me/attempts, tabLeaves, and resultsVisible contracts in live mode", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.resetModules();
  const { capabilities } = await import("../config/capabilities");
  const endpoints = await import("./attempts");

  expect(capabilities.studentAssessmentList).toBe(true);
  expect(capabilities.attemptTabLeaves).toBe(true);
  expect(capabilities.resultsVisibility).toBe(true);
  expect(capabilities.meAttemptsList).toBe(true);

  let savedBody: unknown;
  let submittedBody: unknown;
  nodeServer.use(
    http.get(`${API_BASE_URL}/me/assessments`, () =>
      HttpResponse.json({
        items: [targetSummary],
        page: 1,
        pageSize: 20,
        total: 1,
        serverNow: targetSummary.serverNow,
      }),
    ),
    http.get(`${API_BASE_URL}/me/assessments/assess-live-1`, () =>
      HttpResponse.json({ ...targetSummary, rules: [], canStart: true, pastAttempts: [] }),
    ),
    http.post(`${API_BASE_URL}/attempts`, () =>
      HttpResponse.json({ success: true, data: targetOpenAttempt }),
    ),
    http.patch(`${API_BASE_URL}/attempts/att-live-1/answers`, async ({ request }) => {
      savedBody = await request.json();
      return HttpResponse.json({
        success: true,
        data: {
          lastSequence: 1,
          savedAt: "2026-11-29T10:01:00.000Z",
          deadlineAt: "2026-11-29T11:00:00.000Z",
          serverNow: "2026-11-29T10:01:00.000Z",
          status: "in_progress",
        },
      });
    }),
    http.post(`${API_BASE_URL}/attempts/att-live-1/submit`, async ({ request }) => {
      submittedBody = await request.json();
      return HttpResponse.json({
        success: true,
        data: {
          id: "att-live-1",
          status: "graded",
          submittedAt: "2026-11-29T10:15:00.000Z",
          submitReason: "manual",
          resultsVisible: false,
          resultsAvailableAt: "2026-11-30T20:00:00.000Z",
        },
      });
    }),
    http.get(`${API_BASE_URL}/attempts/att-live-1`, () =>
      HttpResponse.json({ success: true, data: targetReviewAttempt }),
    ),
    http.get(`${API_BASE_URL}/me/attempts`, () =>
      HttpResponse.json({
        items: [
          {
            id: "att-live-1",
            assessmentId: "assess-live-1",
            assessmentTitle: "Midterm",
            type: "exam",
            course: { id: "c1", name: "Math" },
            teacher: { id: "t1", name: "Nour" },
            status: "graded",
            startedAt: "2026-11-29T10:00:00.000Z",
            submittedAt: "2026-11-29T10:15:00.000Z",
            submitReason: "manual",
            resultsVisible: true,
            score: 1,
            total: 1,
          },
        ],
        page: 1,
        pageSize: 20,
        total: 1,
        serverNow: "2026-12-01T10:00:00.000Z",
      }),
    ),
  );

  expect((await endpoints.listStudentAssessments({ page: 1, pageSize: 20 })).total).toBe(1);
  expect((await endpoints.getStudentAssessment("assess-live-1")).canStart).toBe(true);
  expect((await endpoints.startStudentAttempt("assess-live-1")).maxTabLeaves).toBe(3);

  const saved = await endpoints.saveAttemptAnswers("att-live-1", {
    sequence: 1,
    answers: [{ questionId: "aq-1", selectedIndex: 1 }],
    tabLeaves: 1,
  });
  expect(savedBody).toEqual({
    sequence: 1,
    answers: [{ questionId: "aq-1", selectedIndex: 1 }],
    tabLeaves: 1,
  });
  expect(saved.lastSequence).toBe(1);

  const submitted = await endpoints.submitStudentAttempt("att-live-1");
  expect(submittedBody).toEqual({});
  expect(submitted.resultsVisible).toBe(false);
  expect(submitted.score).toBeUndefined();

  const detail = await endpoints.getStudentAttempt("att-live-1");
  expect(detail.review?.[0]?.explanation).toBe("Basic math");
  expect((await endpoints.listMyAttempts({ page: 1, pageSize: 20 })).total).toBe(1);
});

it("falls back to legacy attempt adapters and blocks disabled capabilities when overridden", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_ATTEMPT_STUDENT_LIST", "false");
  vi.stubEnv("VITE_ATTEMPT_TAB_LEAVES", "false");
  vi.stubEnv("VITE_ATTEMPT_RESULTS_VISIBILITY", "false");
  vi.stubEnv("VITE_ATTEMPT_ME_LIST", "false");
  vi.resetModules();
  const { AppError: LiveAppError } = await import("../errors/app-error");
  const endpoints = await import("./attempts");

  await expect(endpoints.listStudentAssessments({ page: 1, pageSize: 20 })).rejects.toBeInstanceOf(
    LiveAppError,
  );
  await expect(endpoints.getStudentAssessment("legacy-assess-1")).rejects.toBeInstanceOf(
    LiveAppError,
  );
  await expect(endpoints.listMyAttempts({ page: 1, pageSize: 20 })).rejects.toBeInstanceOf(
    LiveAppError,
  );

  let savedBody: unknown;
  nodeServer.use(
    http.post(`${API_BASE_URL}/attempts`, () =>
      HttpResponse.json({ success: true, data: legacyAttemptData }),
    ),
    http.patch(`${API_BASE_URL}/attempts/legacy-att-1/answers`, async ({ request }) => {
      savedBody = await request.json();
      return HttpResponse.json({ success: true, data: { ...legacyAttemptData, lastSequence: 1 } });
    }),
    http.post(`${API_BASE_URL}/attempts/legacy-att-1/submit`, () =>
      HttpResponse.json({
        success: true,
        data: {
          ...legacyAttemptData,
          status: "graded",
          score: 2,
          submittedAt: "2026-11-29T10:12:00.000Z",
          submissionReason: "manual",
        },
      }),
    ),
    http.get(`${API_BASE_URL}/attempts/legacy-att-1`, () =>
      HttpResponse.json({
        success: true,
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

  expect((await endpoints.startStudentAttempt("legacy-assess-1")).deadlineAt).toBe(
    "2026-11-29T10:30:00.000Z",
  );
  await endpoints.saveAttemptAnswers("legacy-att-1", {
    sequence: 1,
    answers: [{ questionId: "aq-live-1", selectedIndex: 1 }],
    tabLeaves: 2,
  });
  expect(savedBody).toEqual({
    sequence: 1,
    answers: [{ assessmentQuestionId: "aq-live-1", answer: 1 }],
  });
  expect(await endpoints.submitStudentAttempt("legacy-att-1")).toMatchObject({
    status: "graded",
    resultsVisible: true,
    score: 2,
  });
  expect((await endpoints.getStudentAttempt("legacy-att-1")).score).toBe(2);
});
