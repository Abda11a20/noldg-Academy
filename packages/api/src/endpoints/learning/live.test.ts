import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import { nodeServer } from "../../mocks/node";
import type * as LearningApi from "./index";

let learningApi: typeof LearningApi;

const liveStudentLesson = {
  id: "lesson-live-1",
  courseId: "course-1",
  teacherId: "teacher-1",
  subject: { id: "subject-1", name: "Physics" },
  title: "Newton Laws",
  description: "Mechanics basics",
  kind: "recorded",
  availableFrom: "2026-11-20T10:00:00.000Z",
  availableUntil: "2026-12-20T10:00:00.000Z",
  availability: "available",
  access: "owned",
  progress: { watchedPercent: 75, thresholdReached: true, lastPositionSeconds: 450 },
  attachments: [{ name: "notes.pdf", sizeBytes: 12000 }],
  quiz: { available: true, id: "quiz-1" },
};

beforeAll(async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_LEARNING_ATTACHMENTS", "true");
  learningApi = await import("./index");
});

beforeEach(() => {
  nodeServer.resetHandlers();
});

it("adapts live my-lessons, unified playback, heartbeat, close, progress, and attachment routes", async () => {
  const requests: string[] = [];
  nodeServer.use(
    http.get(`${API_BASE_URL}/me/lessons`, () =>
      HttpResponse.json({
        items: [liveStudentLesson],
        page: 1,
        pageSize: 20,
        total: 1,
        serverNow: "2026-11-27T10:00:00.000Z",
      }),
    ),
    http.get(`${API_BASE_URL}/me/lessons/lesson-live-1`, () =>
      HttpResponse.json({ ...liveStudentLesson, serverNow: "2026-11-27T10:00:00.000Z" }),
    ),
    http.get(`${API_BASE_URL}/learning/lessons/lesson-live-1/progress`, () =>
      HttpResponse.json({
        success: true,
        data: { watchedPercentage: 50, lastPosition: 60, completed: false, watchedRanges: [] },
      }),
    ),
    http.post(`${API_BASE_URL}/lessons/lesson-live-1/playback`, ({ request }) => {
      requests.push(`${request.method} ${new URL(request.url).pathname}`);
      return HttpResponse.json({
        sessionId: "session-unified",
        source: {
          method: "file",
          url: "https://media.example.test/video.mp4",
          expiresAt: "2026-11-27T10:15:00.000Z",
        },
        startPositionSeconds: 33,
        heartbeatIntervalSeconds: 10,
        watermark: { text: "Student • ****1234" },
        serverNow: "2026-11-27T10:00:00.000Z",
      });
    }),
    http.post(`${API_BASE_URL}/playback/session-unified/heartbeat`, ({ request }) => {
      requests.push(`${request.method} ${new URL(request.url).pathname}`);
      return HttpResponse.json({
        message: "Heartbeat saved",
        success: true,
        data: { progress: { watchedSeconds: 90, watchedPercentage: 75, completed: true } },
        watchedSeconds: 90,
        watchedPercent: 75,
        thresholdReached: true,
        nextHeartbeatInSeconds: 10,
        serverNow: "2026-11-27T10:00:10.000Z",
      });
    }),
    http.post(`${API_BASE_URL}/playback/session-unified/close`, ({ request }) => {
      requests.push(`${request.method} ${new URL(request.url).pathname}`);
      return HttpResponse.json({ success: true });
    }),
    http.post(`${API_BASE_URL}/playback/session-unified/refresh-source`, ({ request }) => {
      requests.push(`${request.method} ${new URL(request.url).pathname}`);
      return HttpResponse.json({
        sessionId: "session-unified",
        source: {
          method: "hls",
          url: "https://media.example.test/bcdn_token=next/video/playlist.m3u8",
          expiresAt: "2026-11-27T11:15:00.000Z",
        },
        serverNow: "2026-11-27T10:14:00.000Z",
      });
    }),
    http.get(`${API_BASE_URL}/lessons/lesson-live-1/attachments/file-1/download`, () =>
      HttpResponse.json({
        success: true,
        data: { url: "https://media.example.test/attachment.pdf" },
      }),
    ),
  );

  const list = await learningApi.getMyLessons({ page: 1, pageSize: 20 });
  expect(list.items[0]).toMatchObject({
    id: "lesson-live-1",
    teacher: { id: "teacher-1", name: "" },
    course: { id: "course-1", name: "Physics" },
    attachments: [{ name: "notes.pdf", size: 12000 }],
    quiz: { available: true, id: "quiz-1" },
  });
  await expect(learningApi.getStudentLesson("lesson-live-1")).resolves.toMatchObject({
    id: "lesson-live-1",
    serverNow: "2026-11-27T10:00:00.000Z",
  });
  await expect(learningApi.getLessonProgress("lesson-live-1")).resolves.toEqual({
    watchedPercent: 50,
    thresholdReached: false,
    lastPositionSeconds: 60,
  });
  const session = await learningApi.startPlayback("lesson-live-1");
  expect(session).toMatchObject({
    sessionId: "session-unified",
    watermark: { text: "Student • ****1234" },
  });
  await expect(
    learningApi.sendPlaybackHeartbeat(session.sessionId, {
      sequence: 1,
      positionSeconds: 90,
      playbackRate: 1,
      isPlaying: true,
    }),
  ).resolves.toMatchObject({
    watchedSeconds: 90,
    watchedPercent: 75,
    thresholdReached: true,
    serverNow: "2026-11-27T10:00:10.000Z",
  });
  const refreshed = await learningApi.refreshPlaybackSource(session.sessionId);
  expect(refreshed.source.method).toBe("hls");
  expect(refreshed.source.url).toContain("playlist.m3u8");
  await learningApi.closePlayback(session.sessionId, true);
  await expect(learningApi.getAttachmentDownload("lesson-live-1", "file-1")).resolves.toContain(
    "attachment.pdf",
  );
  expect(requests).toEqual([
    "POST /api/lessons/lesson-live-1/playback",
    "POST /api/playback/session-unified/heartbeat",
    "POST /api/playback/session-unified/refresh-source",
    "POST /api/playback/session-unified/close",
  ]);
});

it("falls back to legacy two-step playback when playbackWatermark is disabled", async () => {
  vi.stubEnv("VITE_LEARNING_WATERMARK", "false");
  vi.stubEnv("VITE_LEARNING_ATTACHMENTS", "false");
  vi.stubEnv("VITE_LEARNING_STUDENT_DETAIL", "false");
  vi.resetModules();
  nodeServer.use(
    http.post(`${API_BASE_URL}/learning/playback-sessions`, () =>
      HttpResponse.json({
        success: true,
        data: {
          session: {
            id: "session-legacy",
            lastPosition: 10,
            createdAt: "2026-11-27T10:00:00.000Z",
          },
          heartbeatIntervalSeconds: 12,
        },
      }),
    ),
    http.get(`${API_BASE_URL}/lessons/lesson-legacy/access`, () =>
      HttpResponse.json({
        success: true,
        data: {
          video: { url: "https://media.example.test/video.mp4" },
          mediaExpiresAt: "2026-11-27T11:00:00.000Z",
        },
      }),
    ),
    http.patch(`${API_BASE_URL}/learning/playback-sessions/:sessionId/heartbeat`, () =>
      HttpResponse.json({
        success: true,
        data: { progress: { watchedSeconds: 20, watchedPercentage: 25, completed: false } },
      }),
    ),
    http.patch(
      `${API_BASE_URL}/learning/playback-sessions/session-legacy/close`,
      () => new HttpResponse(null, { status: 204 }),
    ),
  );
  try {
    const legacyApi = await import("./index");
    await expect(legacyApi.getStudentLesson("lesson-legacy")).rejects.toMatchObject({
      status: 501,
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(legacyApi.getAttachmentDownload("lesson-legacy", "f")).rejects.toMatchObject({
      status: 501,
      code: "CAPABILITY_UNAVAILABLE",
    });
    const session = await legacyApi.startPlayback("lesson-legacy");
    expect(session.sessionId).toBe("session-legacy");
    await expect(
      legacyApi.sendPlaybackHeartbeat("session-legacy", {
        sequence: 1,
        positionSeconds: 20,
        playbackRate: 1,
        isPlaying: true,
      }),
    ).resolves.toMatchObject({ watchedSeconds: 20, serverNow: "2026-11-27T10:00:00.000Z" });
    await legacyApi.closePlayback("session-legacy");
    await expect(
      legacyApi.sendPlaybackHeartbeat("untracked", {
        sequence: 1,
        positionSeconds: 1,
        playbackRate: 1,
        isPlaying: true,
      }),
    ).rejects.toMatchObject({ status: 501, code: "CAPABILITY_UNAVAILABLE" });
    nodeServer.use(
      http.post(`${API_BASE_URL}/learning/playback-sessions`, () =>
        HttpResponse.json({ success: true, data: { session: { id: 42 } } }),
      ),
    );
    await expect(legacyApi.startPlayback("lesson-legacy")).rejects.toMatchObject({
      status: 501,
      code: "CAPABILITY_UNAVAILABLE",
    });
  } finally {
    vi.stubEnv("VITE_LEARNING_WATERMARK", "true");
    vi.stubEnv("VITE_LEARNING_ATTACHMENTS", "true");
    vi.stubEnv("VITE_LEARNING_STUDENT_DETAIL", "true");
    vi.resetModules();
  }
});

it("normalizes a malformed legacy attachment response", async () => {
  nodeServer.use(
    http.get(`${API_BASE_URL}/lessons/lesson-legacy/attachments/file-legacy/download`, () =>
      HttpResponse.json({ success: true, data: { url: 42 } }),
    ),
  );
  await expect(
    learningApi.getAttachmentDownload("lesson-legacy", "file-legacy"),
  ).rejects.toMatchObject({ status: 502, code: "RESPONSE_VALIDATION_FAILED" });
});
