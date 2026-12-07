import type { UploadTicket } from "../contracts/catalog";
import { AppError } from "../errors/app-error";

const HTTP_OK_MIN = 200;
const HTTP_OK_MAX = 299;
const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_GONE = 410;
const UPLOAD_TIMEOUT_MS = 30 * 60 * 1000;
const DEFAULT_TUS_CHUNK_BYTES = 5 * 1024 * 1024;
const TUS_RETRY_DELAYS_MS = [0, 1000, 3000, 5000];
const EXPIRED_UPLOAD_PATTERN = /\b(?:stale|expired|timestamp)\b/i;

function isExpiredUploadStatus(status: number, responseText: string): boolean {
  return (
    status === HTTP_GONE ||
    status === HTTP_UNAUTHORIZED ||
    status === HTTP_FORBIDDEN ||
    (status === HTTP_BAD_REQUEST && EXPIRED_UPLOAD_PATTERN.test(responseText))
  );
}

export interface UploadProgress {
  loaded: number;
  total: number;
}

interface TusUploadLike {
  start: () => void;
  abort: () => void | Promise<void>;
}

type TusUploadConstructor = new (
  file: File,
  options: {
    endpoint: string;
    headers: Record<string, string>;
    retryDelays: number[];
    chunkSize: number;
    metadata: Record<string, string>;
    onProgress: (bytesUploaded: number, bytesTotal: number) => void;
    onError: (error: unknown) => void;
    onSuccess: () => void;
  },
) => TusUploadLike;

export interface UploadOptions {
  onProgress?: (progress: UploadProgress) => void;
  signal?: AbortSignal;
  tusLoader?: () => Promise<{ Upload: TusUploadConstructor }>;
}

export interface UploadResult {
  uploadToken: string;
}

function uploadError(code: string, messageKey: string, status = 0): AppError {
  return new AppError({ code, status, message_key: messageKey });
}

function extractTusErrorStatus(error: unknown): { status: number; body: string } {
  if (typeof error !== "object" || error === null) return { status: 0, body: "" };
  const record = error as {
    originalResponse?: { getStatus?: () => number; getBody?: () => string };
    message?: string;
  };
  const status = record.originalResponse?.getStatus?.() ?? 0;
  const body = record.originalResponse?.getBody?.() ?? record.message ?? "";
  return { status, body };
}

async function uploadTus(
  ticket: Extract<UploadTicket, { method: "tus" }>,
  file: File,
  { onProgress, signal, tusLoader }: UploadOptions,
): Promise<UploadResult> {
  const { Upload } = tusLoader ? await tusLoader() : await import("tus-js-client");
  if (signal?.aborted) {
    throw uploadError("ABORTED", "errors:requestCancelled");
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", abortUpload);
      callback();
    };

    const upload = new Upload(file, {
      endpoint: ticket.url,
      headers: ticket.headers,
      retryDelays: TUS_RETRY_DELAYS_MS,
      chunkSize: ticket.chunkSizeBytes ?? DEFAULT_TUS_CHUNK_BYTES,
      metadata: {
        filename: file.name,
        filetype: file.type || "video/mp4",
      },
      onProgress(bytesUploaded, bytesTotal) {
        onProgress?.({ loaded: bytesUploaded, total: bytesTotal });
      },
      onError(error) {
        const { status, body } = extractTusErrorStatus(error);
        const expired = isExpiredUploadStatus(status, body);
        finish(() => {
          reject(
            status > 0
              ? uploadError(
                  expired ? "UPLOAD_EXPIRED" : "UPLOAD_REJECTED",
                  expired ? "errors:uploadExpired" : "errors:uploadRejected",
                  status,
                )
              : uploadError("UPLOAD_NETWORK_FAILED", "errors:networkError"),
          );
        });
      },
      onSuccess() {
        finish(() => resolve({ uploadToken: ticket.uploadToken }));
      },
    });

    const abortUpload = () => {
      void upload.abort();
      finish(() => reject(uploadError("ABORTED", "errors:requestCancelled")));
    };
    signal?.addEventListener("abort", abortUpload, { once: true });
    upload.start();
  });
}

function uploadFormPost(
  ticket: Extract<UploadTicket, { method: "form-post" }>,
  file: File,
  { onProgress, signal }: UploadOptions,
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const body = new FormData();
    for (const [key, value] of Object.entries(ticket.fields)) body.append(key, value);
    body.append("file", file);
    xhr.open("POST", ticket.url);
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    const cleanup = () => signal?.removeEventListener("abort", abortUpload);
    const abortUpload = () => xhr.abort();
    signal?.addEventListener("abort", abortUpload, { once: true });
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress?.({ loaded: event.loaded, total: event.total });
    });
    xhr.addEventListener("load", () => {
      cleanup();
      if (xhr.status >= HTTP_OK_MIN && xhr.status <= HTTP_OK_MAX) {
        resolve({ uploadToken: ticket.uploadToken });
        return;
      }
      const expired = isExpiredUploadStatus(xhr.status, xhr.responseText ?? "");
      reject(
        uploadError(
          expired ? "UPLOAD_EXPIRED" : "UPLOAD_REJECTED",
          expired ? "errors:uploadExpired" : "errors:uploadRejected",
          xhr.status,
        ),
      );
    });
    xhr.addEventListener("error", () => {
      cleanup();
      reject(uploadError("UPLOAD_NETWORK_FAILED", "errors:networkError"));
    });
    xhr.addEventListener("timeout", () => {
      cleanup();
      reject(uploadError("UPLOAD_TIMEOUT", "errors:requestTimeout", 408));
    });
    xhr.addEventListener("abort", () => {
      cleanup();
      reject(uploadError("ABORTED", "errors:requestCancelled"));
    });
    xhr.send(body);
  });
}

/** Sends a file directly to a signed form-post (Cloudinary) or resumable TUS (Bunny Stream) provider ticket. */
export function uploadFile(
  ticket: UploadTicket,
  file: File,
  options: UploadOptions = {},
): Promise<UploadResult> {
  if (options.signal?.aborted) {
    return Promise.reject(uploadError("ABORTED", "errors:requestCancelled"));
  }
  if (ticket.method === "tus") {
    return uploadTus(ticket, file, options);
  }
  return uploadFormPost(ticket, file, options);
}
