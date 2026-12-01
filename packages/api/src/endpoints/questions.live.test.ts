import { afterEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../constants/http";
import { nodeServer } from "../mocks/node";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("sends target filters, full MCQ payload, and archive/restore in live mode while adapting legacy entries", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.resetModules();
  let listUrl: URL | undefined;
  let createBody: unknown;
  let updateBody: unknown;
  nodeServer.use(
    http.get(`${API_BASE_URL}/questions/my`, ({ request }) => {
      listUrl = new URL(request.url);
      return HttpResponse.json({
        data: [
          {
            id: "single-live",
            text: "Single answer",
            type: "single_choice",
            options: ["A", "B"],
            correctAnswer: 1,
          },
          { id: "essay-live", text: "Essay", type: "essay", options: [], correctAnswer: null },
        ],
        pagination: { page: 2, limit: 2, total: 3, pages: 2 },
      });
    }),
    http.post(`${API_BASE_URL}/questions`, async ({ request }) => {
      createBody = await request.json();
      return HttpResponse.json(
        {
          data: {
            id: "created-live",
            type: "multiple_choice",
            text: "Question",
            imageUrl: "https://images.example.test/question.png",
            options: [{ text: "A" }, { text: "B" }],
            correctIndex: 1,
            explanation: "Because",
            subjectId: "subject-1",
            status: "active",
            used: false,
          },
        },
        { status: 201 },
      );
    }),
    http.patch(`${API_BASE_URL}/questions/created-live`, async ({ request }) => {
      updateBody = await request.json();
      return HttpResponse.json({
        data: {
          id: "created-live",
          type: "multiple_choice",
          text: "Updated",
          options: [{ text: "A" }, { text: "B" }],
          correctIndex: 0,
          status: "active",
          used: false,
        },
      });
    }),
    http.post(`${API_BASE_URL}/questions/created-live/archive`, () =>
      HttpResponse.json({
        data: {
          id: "created-live",
          type: "multiple_choice",
          text: "Updated",
          options: [{ text: "A" }, { text: "B" }],
          correctIndex: 0,
          status: "archived",
          used: false,
        },
      }),
    ),
  );
  const { archiveQuestion, createQuestion, listQuestions, updateQuestion } =
    await import("./questions");
  const result = await listQuestions({ page: 2, pageSize: 2, search: "prime", difficulty: "easy" });
  expect(listUrl?.searchParams.get("pageSize")).toBe("2");
  expect(listUrl?.searchParams.get("q")).toBe("prime");
  expect(listUrl?.searchParams.get("difficulty")).toBe("easy");
  expect(result).toMatchObject({ page: 2, pageSize: 2, total: 3 });
  expect(result.items[0]).toMatchObject({ type: "multiple_choice", correctIndex: 1 });
  expect(result.items[1]).toMatchObject({ legacyType: "essay", supported: false });

  await createQuestion({
    type: "multiple_choice",
    text: "Question",
    options: [{ text: "A" }, { text: "B" }],
    correctIndex: 1,
    imageUrl: "https://images.example.test/question.png",
    explanation: "Because",
    subjectId: "subject-1",
    status: "active",
  });
  expect(createBody).toMatchObject({
    type: "multiple_choice",
    correctIndex: 1,
    explanation: "Because",
    imageUrl: "https://images.example.test/question.png",
  });

  await updateQuestion("created-live", { text: "Updated", correctIndex: 0 });
  expect(updateBody).toEqual({ text: "Updated", correctIndex: 0 });
  await expect(archiveQuestion("created-live")).resolves.toMatchObject({ status: "archived" });
});

it("falls back to legacy question body and blocks archive when capabilities are explicitly off", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_ASSESSMENT_QUESTION_METADATA", "false");
  vi.stubEnv("VITE_ASSESSMENT_QUESTION_IMAGES", "false");
  vi.stubEnv("VITE_ASSESSMENT_QUESTION_FILTERS", "false");
  vi.stubEnv("VITE_ASSESSMENT_QUESTION_ARCHIVE", "false");
  vi.resetModules();
  let body: unknown;
  let capturedUrl: URL | undefined;
  nodeServer.use(
    http.get(`${API_BASE_URL}/questions/my`, ({ request }) => {
      capturedUrl = new URL(request.url);
      return HttpResponse.json({ data: [], pagination: { page: 1, limit: 10, total: 0 } });
    }),
    http.post(`${API_BASE_URL}/questions`, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json(
        {
          data: {
            id: "created-live",
            text: "Question",
            type: "single_choice",
            options: ["A", "B"],
            correctAnswer: 1,
          },
        },
        { status: 201 },
      );
    }),
  );
  const { archiveQuestion, createQuestion, listQuestions } = await import("./questions");
  await listQuestions({ page: 1, pageSize: 10, search: "ignored" });
  expect(capturedUrl?.searchParams.get("limit")).toBe("10");
  expect(capturedUrl?.searchParams.get("q")).toBeNull();
  await createQuestion({
    type: "multiple_choice",
    text: "Question",
    options: [{ text: "A" }, { text: "B" }],
    correctIndex: 1,
    explanation: "Dropped",
    status: "active",
  });
  expect(body).toEqual({
    text: "Question",
    type: "single_choice",
    options: ["A", "B"],
    correctAnswer: 1,
  });
  await expect(archiveQuestion("question-live")).rejects.toMatchObject({
    code: "CAPABILITY_UNAVAILABLE",
    status: 501,
  });
});
