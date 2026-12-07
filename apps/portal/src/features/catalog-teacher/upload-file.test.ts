import { requestLessonUploadTicket } from "@noldg/api/endpoints/catalog";
import { uploadFile, type UploadOptions } from "@noldg/api/uploads";
import { describe, expect, it, vi } from "vitest";

const BUNNY_TUS_URL = "https://video.bunnycdn.com/tusupload";

interface FakeTusOptions {
  endpoint: string;
  headers: Record<string, string>;
  onProgress: (loaded: number, total: number) => void;
  onError: (error: unknown) => void;
  onSuccess: () => void;
}

function createTusLoader(mode: "success" | "expired" | "network") {
  let capturedEndpoint = "";
  let capturedHeaders: Record<string, string> = {};
  const tusLoader: NonNullable<UploadOptions["tusLoader"]> = async () => ({
    Upload: class FakeTusUpload {
      private options: FakeTusOptions;
      constructor(_file: File, options: FakeTusOptions) {
        this.options = options;
        capturedEndpoint = options.endpoint;
        capturedHeaders = options.headers;
      }
      start() {
        this.options.onProgress(50, 100);
        if (mode === "success") {
          this.options.onSuccess();
        } else if (mode === "expired") {
          this.options.onError({
            originalResponse: { getStatus: () => 403, getBody: () => "signature expired" },
          });
        } else {
          this.options.onError(new Error("offline"));
        }
      }
      abort() {}
    },
  });
  return {
    tusLoader,
    getCaptured: () => ({ endpoint: capturedEndpoint, headers: capturedHeaders }),
  };
}

describe("direct form-post and resumable Bunny TUS uploads", () => {
  it("sends a file and returns only its opaque upload token", async () => {
    const ticket = await requestLessonUploadTicket("course-general-secondary-1", {
      kind: "video",
      name: "lesson.mp4",
    });
    const result = await uploadFile(
      ticket,
      new File(["video"], "lesson.mp4", { type: "video/mp4" }),
    );
    expect(result).toEqual({ uploadToken: "mock-upload-token" });
  });

  it("maps provider rejection without exposing its response body", async () => {
    const ticket = await requestLessonUploadTicket("course-general-secondary-1", {
      kind: "video",
      name: "failure-lesson.mp4",
    });
    await expect(
      uploadFile(ticket, new File(["video"], "failure-lesson.mp4")),
    ).rejects.toMatchObject({
      code: "UPLOAD_REJECTED",
      status: 400,
      message_key: "errors:uploadRejected",
    });
  });

  it("maps expired provider tickets for the upload hook to refresh", async () => {
    const ticket = await requestLessonUploadTicket("course-general-secondary-1", {
      kind: "video",
      name: "expired-ticket.mp4",
    });
    await expect(
      uploadFile(ticket, new File(["video"], "expired-ticket.mp4")),
    ).rejects.toMatchObject({
      code: "UPLOAD_EXPIRED",
      status: 410,
    });
  });

  it("normalizes provider network failures", async () => {
    const ticket = await requestLessonUploadTicket("course-general-secondary-1", {
      kind: "video",
      name: "network-failure-video.mp4",
    });
    await expect(
      uploadFile(ticket, new File(["video"], "network-failure-video.mp4")),
    ).rejects.toMatchObject({
      code: "UPLOAD_NETWORK_FAILED",
      message_key: "errors:networkError",
    });
  });

  it("returns a normalized cancellation for an aborted signal", async () => {
    const ticket = await requestLessonUploadTicket("course-general-secondary-1", {
      kind: "video",
      name: "lesson.mp4",
    });
    const controller = new AbortController();
    controller.abort();
    await expect(
      uploadFile(ticket, new File([], "lesson.mp4"), { signal: controller.signal }),
    ).rejects.toMatchObject({
      code: "ABORTED",
      message_key: "errors:requestCancelled",
    });
  });

  it("uploads resumable Bunny Stream TUS tickets with progress and normalizes TUS errors", async () => {
    const progress = vi.fn();
    const okLoader = createTusLoader("success");
    const result = await uploadFile(
      {
        method: "tus",
        url: BUNNY_TUS_URL,
        headers: {
          AuthorizationSignature: "sig-123",
          AuthorizationExpire: "1900000000",
          VideoId: "guid-1",
          LibraryId: "123",
        },
        uploadToken: "bunny-opaque-token",
        chunkSizeBytes: 5 * 1024 * 1024,
      },
      new File(["video-data"], "lecture.mp4", { type: "video/mp4" }),
      { onProgress: progress, tusLoader: okLoader.tusLoader },
    );
    expect(result).toEqual({ uploadToken: "bunny-opaque-token" });
    expect(progress).toHaveBeenCalledWith({ loaded: 50, total: 100 });
    expect(okLoader.getCaptured()).toEqual({
      endpoint: BUNNY_TUS_URL,
      headers: {
        AuthorizationSignature: "sig-123",
        AuthorizationExpire: "1900000000",
        VideoId: "guid-1",
        LibraryId: "123",
      },
    });

    await expect(
      uploadFile(
        { method: "tus", url: BUNNY_TUS_URL, headers: {}, uploadToken: "expired-tus" },
        new File(["v"], "lecture.mp4", { type: "video/mp4" }),
        { tusLoader: createTusLoader("expired").tusLoader },
      ),
    ).rejects.toMatchObject({ code: "UPLOAD_EXPIRED", status: 403 });

    await expect(
      uploadFile(
        { method: "tus", url: BUNNY_TUS_URL, headers: {}, uploadToken: "net-tus" },
        new File(["v"], "lecture.mp4", { type: "video/mp4" }),
        { tusLoader: createTusLoader("network").tusLoader },
      ),
    ).rejects.toMatchObject({ code: "UPLOAD_NETWORK_FAILED" });
  });
});
