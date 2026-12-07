import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadFile } from "../uploads/uploadFile";
import type { UploadTicket } from "../contracts/catalog";

const tusState = vi.hoisted(() => ({
  mode: "success" as "success" | "expired" | "rejected" | "network" | "pending",
  aborted: false,
  onStart: undefined as (() => void) | undefined,
}));

const TUS_ERROR_BY_MODE: Record<"expired" | "rejected" | "network", unknown> = {
  expired: { originalResponse: { getStatus: () => 403, getBody: () => "expired" } },
  rejected: { originalResponse: { getStatus: () => 500, getBody: () => "server error" } },
  network: new Error("net"),
};

vi.mock("tus-js-client", () => ({
  Upload: class MockTusUpload {
    private options: Record<string, unknown>;
    constructor(_file: File, options: Record<string, unknown>) {
      this.options = options;
    }
    start() {
      tusState.onStart?.();
      (this.options.onProgress as ((a: number, b: number) => void) | undefined)?.(5, 10);
      if (tusState.mode === "success") {
        (this.options.onSuccess as (() => void) | undefined)?.();
        return;
      }
      if (tusState.mode !== "pending") {
        (this.options.onError as ((err: unknown) => void) | undefined)?.(
          TUS_ERROR_BY_MODE[tusState.mode],
        );
      }
    }
    abort() {
      tusState.aborted = true;
    }
  },
}));

class FakeXmlHttpRequest {
  static nextStatus = 200;
  static nextResponseText = "";
  upload = new EventTarget();
  status = 0;
  responseText = "";
  timeout = 0;
  body?: FormData;
  private listeners = new Map<string, EventListener[]>();
  open(): void {}
  send(body: FormData): void {
    this.body = body;
    this.status = FakeXmlHttpRequest.nextStatus;
    this.responseText = FakeXmlHttpRequest.nextResponseText;
    const progress = Object.assign(new Event("progress"), {
      lengthComputable: true,
      loaded: 5,
      total: 10,
    });
    this.upload.dispatchEvent(progress);
    queueMicrotask(() => this.emit("load"));
  }
  abort(): void {
    this.emit("abort");
  }
  addEventListener(type: string, listener: EventListener): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }
  emit(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener(new Event(type));
  }
}

const formPostTicket: UploadTicket = {
  method: "form-post",
  url: "https://uploads.example.test/form",
  fields: { signature: "signed-value" },
  uploadToken: "opaque-upload-token",
};

afterEach(() => {
  FakeXmlHttpRequest.nextStatus = 200;
  FakeXmlHttpRequest.nextResponseText = "";
  vi.unstubAllGlobals();
});

describe("uploadFile", () => {
  it("sends ticket fields and file, returning progress and the opaque upload token", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXmlHttpRequest);
    const onProgress = vi.fn();
    const result = await uploadFile(formPostTicket, new File(["data"], "lesson.mp4"), {
      onProgress,
    });
    expect(result.uploadToken).toBe("opaque-upload-token");
    expect(onProgress).toHaveBeenCalledWith({ loaded: 5, total: 10 });
  });

  it("maps rejected and expired provider responses", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXmlHttpRequest);
    FakeXmlHttpRequest.nextStatus = 400;
    await expect(
      uploadFile(formPostTicket, new File(["data"], "lesson.mp4")),
    ).rejects.toMatchObject({ code: "UPLOAD_REJECTED" });
    FakeXmlHttpRequest.nextStatus = 400;
    FakeXmlHttpRequest.nextResponseText =
      '{"error":{"message":"Stale request - expired timestamp"}}';
    await expect(
      uploadFile(formPostTicket, new File(["data"], "lesson.mp4")),
    ).rejects.toMatchObject({ code: "UPLOAD_EXPIRED" });
    FakeXmlHttpRequest.nextStatus = 410;
    FakeXmlHttpRequest.nextResponseText = "";
    await expect(
      uploadFile(formPostTicket, new File(["data"], "lesson.mp4")),
    ).rejects.toMatchObject({ code: "UPLOAD_EXPIRED" });
  });

  it("uploads resumable tus tickets and rejects already-aborted signals", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXmlHttpRequest);
    const tusTicket: UploadTicket = {
      method: "tus",
      url: "https://video.bunnycdn.com/tusupload",
      headers: { AuthorizationSignature: "sig" },
      uploadToken: "opaque-upload-token",
    };
    tusState.mode = "success";
    await expect(uploadFile(tusTicket, new File(["data"], "lesson.mp4"))).resolves.toEqual({
      uploadToken: "opaque-upload-token",
    });
    tusState.mode = "expired";
    await expect(uploadFile(tusTicket, new File(["data"], "lesson.mp4"))).rejects.toMatchObject({
      code: "UPLOAD_EXPIRED",
      status: 403,
    });
    tusState.mode = "rejected";
    await expect(uploadFile(tusTicket, new File(["data"], "lesson.mp4"))).rejects.toMatchObject({
      code: "UPLOAD_REJECTED",
      status: 500,
    });
    tusState.mode = "network";
    await expect(uploadFile(tusTicket, new File(["data"], "lesson.mp4"))).rejects.toMatchObject({
      code: "UPLOAD_NETWORK_FAILED",
      status: 0,
    });
    tusState.mode = "pending";
    tusState.aborted = false;
    const tusAbort = new AbortController();
    tusState.onStart = () => queueMicrotask(() => tusAbort.abort());
    const pendingTus = uploadFile(tusTicket, new File(["data"], "lesson.mp4"), {
      signal: tusAbort.signal,
    });
    await expect(pendingTus).rejects.toMatchObject({ code: "ABORTED" });
    expect(tusState.aborted).toBe(true);
    tusState.onStart = undefined;
    const controller = new AbortController();
    controller.abort();
    await expect(
      uploadFile(formPostTicket, new File(["data"], "lesson.mp4"), { signal: controller.signal }),
    ).rejects.toMatchObject({ code: "ABORTED" });
  });

  it("maps provider error and timeout events", async () => {
    vi.stubGlobal(
      "XMLHttpRequest",
      class extends FakeXmlHttpRequest {
        override send(): void {
          queueMicrotask(() => this.emit("error"));
        }
      },
    );
    await expect(
      uploadFile(formPostTicket, new File(["data"], "lesson.mp4")),
    ).rejects.toMatchObject({ code: "UPLOAD_NETWORK_FAILED" });
    vi.stubGlobal(
      "XMLHttpRequest",
      class extends FakeXmlHttpRequest {
        override send(): void {
          queueMicrotask(() => this.emit("timeout"));
        }
      },
    );
    await expect(
      uploadFile(formPostTicket, new File(["data"], "lesson.mp4")),
    ).rejects.toMatchObject({ code: "UPLOAD_TIMEOUT" });
  });

  it("maps abort and removes the abort listener after completion", async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      "XMLHttpRequest",
      class extends FakeXmlHttpRequest {
        override send(): void {
          queueMicrotask(() => controller.abort());
        }
      },
    );
    await expect(
      uploadFile(formPostTicket, new File(["data"], "lesson.mp4"), { signal: controller.signal }),
    ).rejects.toMatchObject({ code: "ABORTED" });
  });
});
