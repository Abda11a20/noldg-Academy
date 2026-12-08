import { afterEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../constants/http";
import { nodeServer } from "../mocks/node";

const archivedLiveLesson = {
  id: "lesson-arch-1",
  courseId: "course-live",
  title: "Archived lesson",
  description: "Lesson details",
  type: "recorded",
  status: "published",
  availableFrom: "2026-01-01T00:00:00.000Z",
  availableUntil: "2026-01-08T00:00:00.000Z",
  isFree: false,
  video: null,
  attachments: [],
  videoArchive: {
    status: "archived",
    provider: "backblaze-b2",
    key: "noldg-archive/teacher/course/lesson.mp4",
    sizeBytes: 102400,
    archivedAt: "2026-02-10T10:00:00.000Z",
  },
};

describe("catalog cold-archive endpoints", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("adapts archived video state, triggers server-to-server restore, and gets signed download URLs", async () => {
    vi.stubEnv("VITE_API_MODE", "live");
    vi.resetModules();

    nodeServer.use(
      http.get(`${API_BASE_URL}/lessons/lesson-arch-1`, () =>
        HttpResponse.json({ data: archivedLiveLesson }),
      ),
      http.post(`${API_BASE_URL}/lessons/lesson-arch-1/restore-archive`, () =>
        HttpResponse.json({
          data: {
            ...archivedLiveLesson,
            video: { publicId: "restored-1", format: "m3u8", status: "processing" },
            videoArchive: { ...archivedLiveLesson.videoArchive, status: "restoring" },
          },
        }),
      ),
      http.get(`${API_BASE_URL}/lessons/lesson-arch-1/archive-download`, () =>
        HttpResponse.json({
          data: {
            url: "https://s3.eu-central-003.backblazeb2.com/noldg-archive/lesson.mp4?sig=1",
            expiresAt: "2026-12-08T16:10:00.000Z",
            fileName: "lesson.mp4",
            key: "noldg-archive/teacher/course/lesson.mp4",
            sizeBytes: 102400,
          },
        }),
      ),
    );

    const catalog = await import("./catalog");
    const loaded = await catalog.getCourseLesson("course-live", "lesson-arch-1");
    expect(loaded.videoState).toBe("archived");
    expect(loaded.videoArchive?.provider).toBe("backblaze-b2");

    const restored = await catalog.restoreLessonVideoArchive("lesson-arch-1");
    expect(restored.videoState).toBe("processing");
    expect(restored.videoArchive?.status).toBe("restoring");

    const download = await catalog.getLessonArchiveDownload("lesson-arch-1");
    expect(download.fileName).toBe("lesson.mp4");
    expect(download.url).toContain("backblazeb2.com");
  });
});
