import { API_BASE_URL, AUTH_LOGOUT_EVENT, HTTP_STATUS } from "../constants/http";
import { createAuthHeaders } from "../auth/header-strategy";
import { tokenStore } from "../auth/token-store";
import { capabilities } from "../config/capabilities";
import { createSseParser, type ParsedSseEvent } from "./sse-parser";

export type SseConnectionState =
  "idle" | "connecting" | "open" | "reconnecting" | "degraded" | "closed";

export interface SseTokenProvider {
  getAccessToken(): string | null;
  refresh(): Promise<string | null>;
  clear(): void;
}

export interface SseClientOptions<T> {
  path: string;
  eventName?: string | undefined;
  parseData: (rawData: string, event: ParsedSseEvent) => T | null;
  onMessage: (item: T, eventId?: string) => void;
  onStateChange?: ((state: SseConnectionState) => void) | undefined;
  maxReconnectAttempts?: number | undefined;
  baseDelayMs?: number | undefined;
  maxDelayMs?: number | undefined;
  jitterRatio?: number | undefined;
  signal?: AbortSignal | undefined;
  fetchImpl?: typeof fetch | undefined;
  tokenProvider?: SseTokenProvider | undefined;
  random?: (() => number) | undefined;
}

export interface SseSubscription {
  close(): void;
  getState(): SseConnectionState;
}

const DEFAULT_MAX_RECONNECT_ATTEMPTS = 5;
const DEFAULT_BASE_DELAY_MS = 1_000;
const DEFAULT_MAX_DELAY_MS = 30_000;
const DEFAULT_JITTER_RATIO = 0.25;
const MAX_SEEN_IDS = 500;

function createStreamUrl(path: string): string {
  return new URL(path.replace(/^\//, ""), `${API_BASE_URL.replace(/\/$/, "")}/`).toString();
}

/** Computes exponential backoff with symmetric bounded jitter. */
export function computeBackoffDelay(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
  jitterRatio: number,
  random: () => number,
): number {
  const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, attempt - 1));
  const spread = exponential * jitterRatio;
  const offset = (random() * 2 - 1) * spread;
  return Math.max(50, Math.round(exponential + offset));
}

function buildStreamHeaders(accessToken: string, lastEventId?: string): Headers {
  const headers = new Headers();
  headers.set("accept", "text/event-stream");
  headers.set("cache-control", "no-cache");
  for (const [key, value] of Object.entries(createAuthHeaders(accessToken))) {
    headers.set(key, value);
  }
  if (lastEventId) headers.set("last-event-id", lastEventId);
  return headers;
}

function emitLogout(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
  }
}

function createIdDeduper(limit: number) {
  const seen = new Set<string>();
  return (id: string | undefined): boolean => {
    if (!id) return false;
    if (seen.has(id)) return true;
    seen.add(id);
    if (seen.size > limit) {
      const oldest = seen.values().next().value;
      if (oldest !== undefined) seen.delete(oldest);
    }
    return false;
  };
}

interface StreamReadContext {
  body: ReadableStream<Uint8Array>;
  isClosed: () => boolean;
  onEvent: (event: ParsedSseEvent) => void;
  onRetry: (ms: number) => void;
  onReaderChange: (reader: ReadableStreamDefaultReader<Uint8Array> | undefined) => void;
}

async function readEventStreamBody(context: StreamReadContext): Promise<string | undefined> {
  const parser = createSseParser({ onEvent: context.onEvent, onRetry: context.onRetry });
  const reader = context.body.getReader();
  context.onReaderChange(reader);
  try {
    while (!context.isClosed()) {
      const result = await reader.read();
      if (result.done) break;
      if (result.value) parser.feed(result.value);
    }
    if (!context.isClosed()) {
      parser.flush();
      return parser.getLastEventId();
    }
    return undefined;
  } finally {
    context.onReaderChange(undefined);
    reader.releaseLock();
  }
}

interface ConnectionRuntime {
  fetchFn: typeof fetch;
  tokens: SseTokenProvider;
  path: string;
  getLastEventId: () => string | undefined;
  setController: (controller: AbortController | undefined) => void;
}

async function openStreamResponse(runtime: ConnectionRuntime, token: string): Promise<Response> {
  const controller = new AbortController();
  runtime.setController(controller);
  return runtime.fetchFn(createStreamUrl(runtime.path), {
    method: "GET",
    headers: buildStreamHeaders(token, runtime.getLastEventId()),
    credentials: capabilities.refreshCookie ? "include" : "same-origin",
    signal: controller.signal,
  });
}

function bindStopListeners(signal: AbortSignal | undefined, onStop: () => void): () => void {
  if (typeof window !== "undefined") window.addEventListener(AUTH_LOGOUT_EVENT, onStop);
  signal?.addEventListener("abort", onStop, { once: true });
  return () => {
    if (typeof window !== "undefined") window.removeEventListener(AUTH_LOGOUT_EVENT, onStop);
    signal?.removeEventListener("abort", onStop);
  };
}

/** Opens an authenticated fetch-based SSE connection with backoff, Last-Event-ID, and clean teardown. */
export function createSseClient<T>(options: SseClientOptions<T>): SseSubscription {
  const tokens = options.tokenProvider ?? tokenStore;
  const maxAttempts = options.maxReconnectAttempts ?? DEFAULT_MAX_RECONNECT_ATTEMPTS;
  const maxDelayMs = options.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
  const isDuplicateId = createIdDeduper(MAX_SEEN_IDS);

  let state: SseConnectionState = "idle";
  let closed = false;
  let reconnectAttempts = 0;
  let retryDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
  let lastEventId: string | undefined;
  let activeController: AbortController | undefined;
  let activeReader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let unbindListeners: (() => void) | undefined;

  const setState = (next: SseConnectionState) => {
    if (state === next) return;
    state = next;
    options.onStateChange?.(next);
  };

  const cancelActive = () => {
    if (reconnectTimer !== undefined) {
      clearTimeout(reconnectTimer);
      reconnectTimer = undefined;
    }
    const reader = activeReader;
    activeReader = undefined;
    if (reader) void reader.cancel().catch(() => undefined);
    activeController?.abort();
    activeController = undefined;
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelActive();
    unbindListeners?.();
    unbindListeners = undefined;
    setState("closed");
  };

  const scheduleReconnect = () => {
    if (closed) return;
    reconnectAttempts += 1;
    if (reconnectAttempts > maxAttempts) {
      closed = true;
      cancelActive();
      unbindListeners?.();
      setState("degraded");
      return;
    }
    setState("reconnecting");
    const delay = computeBackoffDelay(
      reconnectAttempts,
      retryDelayMs,
      maxDelayMs,
      options.jitterRatio ?? DEFAULT_JITTER_RATIO,
      options.random ?? Math.random,
    );
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined;
      void connect();
    }, delay);
  };

  const deliverEvent = (event: ParsedSseEvent) => {
    if (closed) return;
    if (event.id) lastEventId = event.id;
    if (options.eventName && event.event !== options.eventName) return;
    if (isDuplicateId(event.id)) return;
    const parsed = options.parseData(event.data, event);
    if (parsed !== null) options.onMessage(parsed, event.id);
  };

  const handleUnauthorized = async () => {
    const refreshed = await tokens.refresh();
    if (closed) return;
    if (refreshed) {
      reconnectAttempts = 0;
      void connect();
      return;
    }
    tokens.clear();
    close();
    emitLogout();
  };

  const runtime: ConnectionRuntime = {
    fetchFn: options.fetchImpl ?? fetch,
    tokens,
    path: options.path,
    getLastEventId: () => lastEventId,
    setController: (controller) => {
      activeController = controller;
    },
  };

  const handleResponse = async (response: Response) => {
    if (response.status === HTTP_STATUS.unauthorized) {
      await handleUnauthorized();
      return;
    }
    if (!response.ok || !response.body) {
      scheduleReconnect();
      return;
    }
    reconnectAttempts = 0;
    setState("open");
    const latestId = await readEventStreamBody({
      body: response.body,
      isClosed: () => closed,
      onEvent: deliverEvent,
      onRetry: (ms) => {
        retryDelayMs = Math.max(50, Math.min(maxDelayMs, ms));
      },
      onReaderChange: (reader) => {
        activeReader = reader;
      },
    });
    if (latestId) lastEventId = latestId;
    if (!closed) scheduleReconnect();
  };

  async function connect(): Promise<void> {
    if (closed) return;
    const token = tokens.getAccessToken();
    if (!token) {
      close();
      return;
    }
    setState(reconnectAttempts === 0 ? "connecting" : "reconnecting");
    try {
      const response = await openStreamResponse(runtime, token);
      if (!closed) await handleResponse(response);
    } catch {
      if (!closed) scheduleReconnect();
    } finally {
      activeController = undefined;
    }
  }

  if (options.signal?.aborted || !tokens.getAccessToken()) {
    closed = true;
    setState("closed");
    return { close, getState: () => state };
  }

  unbindListeners = bindStopListeners(options.signal, close);
  void connect();
  return { close, getState: () => state };
}
