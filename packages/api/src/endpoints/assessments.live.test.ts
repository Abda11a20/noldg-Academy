import { afterEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../constants/http";
import {
  MOCK_ASSESSMENTS,
  MOCK_ASSESSMENT_ATTEMPTS,
  MOCK_ASSESSMENT_ATTEMPT_DETAIL,
  MOCK_ASSESSMENT_RESULTS_SUMMARY,
} from "../mocks/fixtures/assessments";
import { nodeServer } from "../mocks/node";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("creates, updates, archives, and reads target assessments, course students, and results in live mode", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.resetModules();
  const targetAssessment = MOCK_ASSESSMENTS.items[0]!;
  let listUrl: URL | undefined;
  let createBody: unknown;
  let updateBody: unknown;
  nodeServer.use(
    http.get(`${API_BASE_URL}/assessments/my`, ({ request }) => {
      listUrl = new URL(request.url);
      return HttpResponse.json({
        items: [targetAssessment],
        page: 2,
        pageSize: 10,
        total: 11,
      });
    }),
    http.post(`${API_BASE_URL}/assessments`, async ({ request }) => {
      createBody = await request.json();
      return HttpResponse.json({ data: targetAssessment }, { status: 201 });
    }),
    http.patch(`${API_BASE_URL}/assessments/${targetAssessment.id}`, async ({ request }) => {
      updateBody = await request.json();
      return HttpResponse.json({ data: { ...targetAssessment, title: "Updated Exam" } });
    }),
    http.patch(`${API_BASE_URL}/assessments/${targetAssessment.id}/archive`, () =>
      HttpResponse.json({ data: { ...targetAssessment, status: "archived" } }),
    ),
    http.get(`${API_BASE_URL}/assessments/courses/course-1/students`, () =>
      HttpResponse.json({ items: [{ id: "stu-1", name: "Mona" }] }),
    ),
    http.get(`${API_BASE_URL}/assessments/${targetAssessment.id}/attempts`, () =>
      HttpResponse.json({
        items: MOCK_ASSESSMENT_ATTEMPTS,
        page: 1,
        pageSize: 20,
        total: MOCK_ASSESSMENT_ATTEMPTS.length,
        summary: MOCK_ASSESSMENT_RESULTS_SUMMARY,
      }),
    ),
    http.get(
      `${API_BASE_URL}/assessments/${targetAssessment.id}/attempts/${MOCK_ASSESSMENT_ATTEMPT_DETAIL.id}`,
      () => HttpResponse.json(MOCK_ASSESSMENT_ATTEMPT_DETAIL),
    ),
  );

  const api = await import("./assessments");
  const listed = await api.listAssessments({ page: 2, pageSize: 10, type: "exam" });
  expect(listUrl?.searchParams.get("pageSize")).toBe("10");
  expect(listed).toMatchObject({ page: 2, pageSize: 10, total: 11 });

  await api.createAssessment({
    type: "exam",
    courseId: "course-1",
    title: "Live Exam",
    questionIds: ["q-1"],
    shuffle: true,
    showResults: "immediate",
    targetMode: "all_course_students",
    studentIds: [],
    windowStart: "2026-12-01T08:00:00.000Z",
    windowEnd: "2026-12-01T10:00:00.000Z",
    durationMinutes: 60,
    maxAttempts: 1,
  });
  expect(createBody).toMatchObject({ title: "Live Exam", questionIds: ["q-1"] });

  const updated = await api.updateAssessment(targetAssessment.id, { title: "Updated Exam" });
  expect(updateBody).toEqual({ title: "Updated Exam" });
  expect(updated.title).toBe("Updated Exam");

  await expect(api.archiveAssessment(targetAssessment.id)).resolves.toMatchObject({
    status: "archived",
  });
  await expect(api.listCourseStudents("course-1")).resolves.toEqual({
    items: [{ id: "stu-1", name: "Mona" }],
  });
  await expect(
    api.listAssessmentAttempts(targetAssessment.id, { page: 1, pageSize: 20 }),
  ).resolves.toMatchObject({ total: MOCK_ASSESSMENT_ATTEMPTS.length });
  await expect(
    api.getAssessmentAttempt(targetAssessment.id, MOCK_ASSESSMENT_ATTEMPT_DETAIL.id),
  ).resolves.toMatchObject({ id: MOCK_ASSESSMENT_ATTEMPT_DETAIL.id });
});

it("adapts legacy assessment detail and enforces disabled live capabilities when overridden", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_ASSESSMENT_TARGETING", "false");
  vi.stubEnv("VITE_ASSESSMENT_RESULTS", "false");
  vi.resetModules();
  nodeServer.use(
    http.get(`${API_BASE_URL}/assessments/legacy-assessment`, () =>
      HttpResponse.json({
        success: true,
        data: {
          id: "legacy-assessment",
          type: "quiz",
          courseId: "course-1",
          lessonId: "lesson-1",
          title: "Legacy quiz",
          status: "published",
          questions: [{ sourceQuestionId: "question-1", points: 3 }],
          maxAttempts: 1,
          attemptCount: 1,
        },
      }),
    ),
  );
  const api = await import("./assessments");
  await expect(api.getAssessment("legacy-assessment")).resolves.toMatchObject({
    lessonId: "lesson-1",
    questionIds: ["question-1"],
    status: "published",
  });
  await expect(
    api.createAssessment({
      type: "exam",
      courseId: "course-1",
      title: "Blocked",
      questionIds: ["q-1"],
      shuffle: true,
      showResults: "immediate",
      targetMode: "all_course_students",
      studentIds: [],
      windowStart: "2026-12-01T08:00:00.000Z",
      windowEnd: "2026-12-01T10:00:00.000Z",
      durationMinutes: 60,
      maxAttempts: 1,
    }),
  ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE", status: 501 });
  await expect(api.updateAssessment("legacy-assessment", { title: "X" })).rejects.toMatchObject({
    code: "CAPABILITY_UNAVAILABLE",
    status: 501,
  });
  await expect(api.archiveAssessment("legacy-assessment")).rejects.toMatchObject({
    code: "CAPABILITY_UNAVAILABLE",
    status: 501,
  });
  await expect(api.listCourseStudents("course-1")).rejects.toMatchObject({
    code: "CAPABILITY_UNAVAILABLE",
    status: 501,
  });
  await expect(
    api.listAssessmentAttempts("legacy-assessment", { page: 1, pageSize: 20 }),
  ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE", status: 501 });
  await expect(api.getAssessmentAttempt("legacy-assessment", "att-1")).rejects.toMatchObject({
    code: "CAPABILITY_UNAVAILABLE",
    status: 501,
  });
});
