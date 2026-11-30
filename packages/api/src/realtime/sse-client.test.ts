import { afterEach, describe, expect, it, vi } from "vitest";
import { AUTH_LOGOUT_EVENT } from "../constants/http";
import {
  computeBackoffDelay,
  createSseClient,
  type SseConnectionState,
  type SseTokenProvider,
} from "./sse-client";
import { subscribeNotificationStream } from "./notifications-stream";

function createStreamResponse(
  chunks: string[],
  options: { closeAfterChunks?: boolean; status?: number } = {},
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      if (options.closeAfterChunks !== false) controller.close();
    },
  });
  return new Response(stream, {
    status: options.status ?? 200,
    headers: { "content-type": "text/event-stream" },
  });
}

function createTokenProvider(initialToken: string | null = "token-1"): SseTokenProvider & {
  setToken(token: string | null): void;
  refreshMock: ReturnType<typeof vi.fn<() => Promise<string | null>>>;
  clearMock: ReturnType<typeof vi.fn<() => void>>;
} {
  let token = initialToken;
  const refreshMock = vi.fn<() => Promise<string | null>>(async () => null);
  const clearMock = vi.fn<() => void>(() => {
    token = null;
  });
  return {
    getAccessToken: () => token,
    refresh: async () => {
      const next = await refreshMock();
      if (next) token = next;
      return next;
    },
    clear: clearMock,
    setToken(next: string | null) {
      token = next;
    },
    refreshMock,
    clearMock,
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("computeBackoffDelay", () => {
  it("applies exponential backoff with bounded jitter", () => {
    expect(computeBackoffDelay(1, 1000, 30000, 0.25, () => 0.5)).toBe(1000);
    expect(computeBackoffDelay(2, 1000, 30000, 0.25, () => 0)).toBe(1500);
    expect(computeBackoffDelay(2, 1000, 30000, 0.25, () => 1)).toBe(2500);
    expect(computeBackoffDelay(10, 1000, 5000, 0, () => 0.5)).toBe(5000);
  });
});

describe("createSseClient", () => {
  it("streams events, deduplicates by id, sends Last-Event-ID on reconnect, and respects retry", async () => {
    vi.useFakeTimers();
    const tokens = createTokenProvider("secret-token");
    const received: Array<{ id?: string; payload: string }> = [];
    const seenHeaders: Array<{ auth: string | null; lastId: string | null }> = [];
    let call = 0;

    const fetchImpl = vi.fn<typeof fetch>(async (_input, init) => {
      const headers = new Headers(init?.headers);
      seenHeaders.push({
        auth: headers.get("authorization") ?? headers.get("token"),
        lastId: headers.get("last-event-id"),
      });
      call += 1;
      if (call === 1) {
        return createStreamResponse([
          ": ping\n\n",
          "id: evt-other\nevent: other\ndata: skip-me\n\n",
          "retry: 2000\nid: evt-1\nevent: notification\ndata: first\n\n",
          "id: evt-1\nevent: notification\ndata: duplicate\n\n",
        ]);
      }
      return createStreamResponse(["id: evt-2\nevent: notification\ndata: second\n\n"], {
        closeAfterChunks: false,
      });
    });

    const sub = createSseClient({
      path: "/notifications/stream",
      eventName: "notification",
      parseData: (raw) => raw,
      onMessage: (payload, id) => received.push({ payload, ...(id ? { id } : {}) }),
      fetchImpl,
      tokenProvider: tokens,
      random: () => 0.5,
      baseDelayMs: 500,
    });

    await vi.advanceTimersByTimeAsync(10);
    expect(received).toEqual([{ id: "evt-1", payload: "first" }]);
    expect(seenHeaders[0]?.auth).toContain("secret-token");
    expect(seenHeaders[0]?.lastId).toBeNull();

    // Server sent `retry: 2000`, so reconnect waits 2000ms instead of baseDelayMs 500ms.
    await vi.advanceTimersByTimeAsync(1900);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(seenHeaders[1]?.lastId).toBe("evt-1");
    expect(received).toEqual([
      { id: "evt-1", payload: "first" },
      { id: "evt-2", payload: "second" },
    ]);

    sub.close();
    expect(sub.getState()).toBe("closed");
  });

  it("refreshes once on 401 and stops + emits logout when refresh fails", async () => {
    vi.useFakeTimers();
    const fakeWindow = new EventTarget();
    vi.stubGlobal("window", fakeWindow);
    const tokens = createTokenProvider("expired-token");
    tokens.refreshMock.mockResolvedValueOnce("fresh-token").mockResolvedValueOnce(null);
    const logoutListener = vi.fn();
    fakeWindow.addEventListener(AUTH_LOGOUT_EVENT, logoutListener);

    let attempt = 0;
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      attempt += 1;
      if (attempt === 1) return new Response(null, { status: 401 });
      if (attempt === 2) return new Response(null, { status: 401 });
      return createStreamResponse([]);
    });

    const sub = createSseClient({
      path: "/notifications/stream",
      parseData: (raw) => raw,
      onMessage: () => undefined,
      fetchImpl,
      tokenProvider: tokens,
    });

    await vi.advanceTimersByTimeAsync(50);
    expect(tokens.refreshMock).toHaveBeenCalledTimes(2);
    expect(tokens.clearMock).toHaveBeenCalledTimes(1);
    expect(logoutListener).toHaveBeenCalledTimes(1);
    expect(sub.getState()).toBe("closed");
    fakeWindow.removeEventListener(AUTH_LOGOUT_EVENT, logoutListener);
  });

  it("reports degraded state after bounded consecutive failures", async () => {
    vi.useFakeTimers();
    const tokens = createTokenProvider("valid-token");
    const states: SseConnectionState[] = [];
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(null, { status: 503 }));

    const sub = createSseClient({
      path: "/notifications/stream",
      parseData: (raw) => raw,
      onMessage: () => undefined,
      onStateChange: (state) => states.push(state),
      maxReconnectAttempts: 2,
      baseDelayMs: 100,
      jitterRatio: 0,
      fetchImpl,
      tokenProvider: tokens,
      random: () => 0.5,
    });

    await vi.advanceTimersByTimeAsync(1_000);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sub.getState()).toBe("degraded");
    expect(states.at(-1)).toBe("degraded");
  });

  it("closes cleanly on logout event and external AbortSignal without leaked timers", async () => {
    vi.useFakeTimers();
    const fakeWindow = new EventTarget();
    vi.stubGlobal("window", fakeWindow);
    const tokens = createTokenProvider("valid-token");
    const abortController = new AbortController();
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new Error("network down");
    });

    const sub = createSseClient({
      path: "/notifications/stream",
      parseData: (raw) => raw,
      onMessage: () => undefined,
      baseDelayMs: 5000,
      signal: abortController.signal,
      fetchImpl,
      tokenProvider: tokens,
    });

    await vi.advanceTimersByTimeAsync(10);
    fakeWindow.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
    expect(sub.getState()).toBe("closed");

    await vi.advanceTimersByTimeAsync(20_000);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    // Pre-aborted signal closes immediately without calling fetch.
    abortController.abort();
    const abortedSub = createSseClient({
      path: "/notifications/stream",
      parseData: (raw) => raw,
      onMessage: () => undefined,
      signal: abortController.signal,
      fetchImpl,
      tokenProvider: tokens,
    });
    expect(abortedSub.getState()).toBe("closed");
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    // Missing access token closes immediately without fetching.
    const emptyTokens = createTokenProvider(null);
    const unauthSub = createSseClient({
      path: "/notifications/stream",
      parseData: (raw) => raw,
      onMessage: () => undefined,
      fetchImpl,
      tokenProvider: emptyTokens,
    });
    expect(unauthSub.getState()).toBe("closed");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe("subscribeNotificationStream", () => {
  it("parses typed notifications and ignores malformed frames", async () => {
    vi.useFakeTimers();
    const tokens = createTokenProvider("valid-token");
    const items: string[] = [];
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      createStreamResponse(
        [
          'id: n1\nevent: notification\ndata: {"id":"n1","type":"order_approved","title":"Done","body":"OK","entityId":"o1","readAt":null,"createdAt":"2026-11-30T08:00:00.000Z"}\n\n',
          "id: n2\nevent: notification\ndata: not-valid-json\n\n",
        ],
        { closeAfterChunks: false },
      ),
    );

    const sub = subscribeNotificationStream({
      onNotification: (item) => items.push(`${item.id}:${item.type}`),
      fetchImpl,
      tokenProvider: tokens,
    });

    await vi.advanceTimersByTimeAsync(20);
    expect(items).toEqual(["n1:order_completed"]);
    sub.close();
  });

  it("reports degraded without opening fetch when notificationsSse is disabled in live mode", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    vi.stubEnv("VITE_NOTIF_CAP_SSE", "false");
    const { subscribeNotificationStream: liveSubscribe } = await import("./notifications-stream");
    const onStateChange = vi.fn();
    const fetchImpl = vi.fn<typeof fetch>();
    const sub = liveSubscribe({
      onNotification: () => undefined,
      onStateChange,
      fetchImpl,
    });
    expect(sub.getState()).toBe("degraded");
    expect(onStateChange).toHaveBeenCalledWith("degraded");
    expect(fetchImpl).not.toHaveBeenCalled();
    sub.close();
    vi.unstubAllEnvs();
  });
});
