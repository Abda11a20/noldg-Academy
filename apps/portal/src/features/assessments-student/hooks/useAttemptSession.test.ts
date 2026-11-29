import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { studentAssessmentQueryKeys } from "../query-keys";
import { useAttemptSession } from "./useAttemptSession";

const BASE_NOW = "2026-11-29T10:00:00.000Z";
const BASE_DEADLINE = "2026-11-29T10:10:00.000Z";
function openAttemptFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: "att-1",
    assessmentId: "assess-1",
    assessmentTitle: "Midterm Exam",
    type: "exam",
    status: "in_progress",
    startedAt: BASE_NOW,
    deadlineAt: BASE_DEADLINE,
    serverNow: BASE_NOW,
    lastSequence: 0,
    tabLeaves: 0,
    maxTabLeaves: 3,
    resultsVisible: false,
    questions: [
      { id: "q-1", position: 0, text: "First?", options: [{ text: "A" }, { text: "B" }] },
      { id: "q-2", position: 1, text: "Second?", options: [{ text: "C" }, { text: "D" }] },
    ],
    answers: [
      { questionId: "q-1", selectedIndex: null },
      { questionId: "q-2", selectedIndex: null },
    ],
    ...overrides,
  };
}

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

function useMockClock() {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(BASE_NOW));
}

async function advanceTimers(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
});

describe("useAttemptSession state machine", () => {
  it("debounces answers, increments sequence in order, resyncs clock, and prevents double submit", async () => {
    useMockClock();
    const client = new QueryClient();
    const onFinalized = vi.fn();
    const sequences: number[] = [];
    let submitCount = 0;

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/att-1`, () => HttpResponse.json(openAttemptFixture())),
      http.patch(`${API_BASE_URL}/attempts/att-1/answers`, async ({ request }) => {
        const body = (await request.json()) as { sequence: number };
        sequences.push(body.sequence);
        return HttpResponse.json({
          lastSequence: body.sequence,
          savedAt: "2026-11-29T10:01:00.000Z",
          deadlineAt: "2026-11-29T10:15:00.000Z",
          serverNow: "2026-11-29T10:01:00.000Z",
          status: "in_progress",
        });
      }),
      http.post(`${API_BASE_URL}/attempts/att-1/submit`, () => {
        submitCount += 1;
        return HttpResponse.json({
          id: "att-1",
          status: "submitted",
          submittedAt: "2026-11-29T10:02:00.000Z",
          submitReason: "manual",
          resultsVisible: false,
        });
      }),
    );

    const { result, unmount } = renderHook(
      () => useAttemptSession({ attemptId: "att-1", onFinalized, debounceMs: 50 }),
      { wrapper: createWrapper(client) },
    );

    await waitFor(() => expect(result.current.phase).toBe("in_progress"));
    expect(result.current.remainingSeconds).toBe(600);

    act(() => {
      result.current.selectAnswer("q-1", 0);
      result.current.selectAnswer("q-1", 1);
      result.current.toggleFlag("q-1");
    });
    expect(result.current.flaggedIds.has("q-1")).toBe(true);

    await advanceTimers(60);
    await waitFor(() => expect(result.current.saveStatus).toBe("saved"));
    expect(sequences).toEqual([1]);
    expect(result.current.remainingSeconds).toBe(840);

    act(() => {
      result.current.selectAnswer("q-2", 0);
    });
    await advanceTimers(60);
    await waitFor(() => expect(sequences).toEqual([1, 2]));

    client.setQueryData(studentAssessmentQueryKeys.attempt("att-1"), openAttemptFixture());
    act(() => {
      result.current.submit();
      result.current.submit();
    });
    await waitFor(() => expect(result.current.phase).toBe("submitted"));
    expect(submitCount).toBe(1);
    expect(onFinalized).toHaveBeenCalledWith("att-1", null);
    expect(client.getQueryData(studentAssessmentQueryKeys.attempt("att-1"))).toBeUndefined();
    unmount();
  });

  it("retries with bounded exponential backoff, goes offline, and flushes automatically on online", async () => {
    useMockClock();
    const client = new QueryClient();
    let patchCalls = 0;

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/att-1`, () => HttpResponse.json(openAttemptFixture())),
      http.patch(`${API_BASE_URL}/attempts/att-1/answers`, async ({ request }) => {
        patchCalls += 1;
        if (patchCalls <= 4) return HttpResponse.error();
        const body = (await request.json()) as { sequence: number };
        return HttpResponse.json({
          lastSequence: body.sequence,
          savedAt: BASE_NOW,
          deadlineAt: BASE_DEADLINE,
          serverNow: BASE_NOW,
          status: "in_progress",
        });
      }),
    );

    const { result, unmount } = renderHook(
      () =>
        useAttemptSession({
          attemptId: "att-1",
          onFinalized: vi.fn(),
          debounceMs: 20,
          initialBackoffMs: 100,
        }),
      { wrapper: createWrapper(client) },
    );

    await waitFor(() => expect(result.current.phase).toBe("in_progress"));

    act(() => {
      result.current.selectAnswer("q-1", 1);
    });
    await advanceTimers(25);
    await waitFor(() => expect(result.current.saveStatus).toBe("retrying"));
    expect(patchCalls).toBe(1);

    for (const [index, delay] of [100, 200, 400].entries()) {
      await advanceTimers(delay + 10);
      await waitFor(() => expect(patchCalls).toBe(index + 2));
    }
    await waitFor(() => expect(result.current.phase).toBe("offline"));
    expect(result.current.saveStatus).toBe("offline");

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(result.current.saveStatus).toBe("saved"));
    expect(patchCalls).toBe(5);
    expect(result.current.phase).toBe("in_progress");
    unmount();
  });
});

describe("useAttemptSession conflicts, deadlines, and tab leaves", () => {
  it("reconciles SEQUENCE_CONFLICT with server winning and notifies student when answer changed", async () => {
    useMockClock();
    const client = new QueryClient();
    let getCount = 0;

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/att-1`, () => {
        getCount += 1;
        if (getCount === 1) return HttpResponse.json(openAttemptFixture());
        return HttpResponse.json(
          openAttemptFixture({
            lastSequence: 2,
            answers: [
              { questionId: "q-1", selectedIndex: 0 },
              { questionId: "q-2", selectedIndex: null },
            ],
          }),
        );
      }),
      http.patch(`${API_BASE_URL}/attempts/att-1/answers`, () =>
        HttpResponse.json({ error: { code: "SEQUENCE_CONFLICT" } }, { status: 409 }),
      ),
    );

    const { result, unmount } = renderHook(
      () => useAttemptSession({ attemptId: "att-1", onFinalized: vi.fn(), debounceMs: 20 }),
      { wrapper: createWrapper(client) },
    );
    await waitFor(() => expect(result.current.phase).toBe("in_progress"));

    act(() => {
      result.current.selectAnswer("q-1", 1);
    });
    await advanceTimers(25);
    await waitFor(() => expect(result.current.notice).toBe("conflict_reconciled"));

    expect(result.current.answers["q-1"]).toBe(0);
    expect(result.current.saveStatus).toBe("saved");
    unmount();
  });

  it("auto-submits once when server-offset timer reaches zero and announces thresholds", async () => {
    useMockClock();
    const client = new QueryClient();
    const onFinalized = vi.fn();
    let submitCount = 0;

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/att-1`, () =>
        HttpResponse.json(openAttemptFixture({ deadlineAt: "2026-11-29T10:00:05.000Z" })),
      ),
      http.post(`${API_BASE_URL}/attempts/att-1/submit`, () => {
        submitCount += 1;
        return HttpResponse.json({
          id: "att-1",
          status: "graded",
          submittedAt: "2026-11-29T10:00:05.000Z",
          submitReason: "auto",
          resultsVisible: true,
          score: 1,
          total: 2,
        });
      }),
    );

    const { result, unmount } = renderHook(
      () => useAttemptSession({ attemptId: "att-1", onFinalized }),
      { wrapper: createWrapper(client) },
    );
    await waitFor(() => expect(result.current.phase).toBe("in_progress"));
    expect(result.current.timerAnnouncement).toBe("one_minute");

    await advanceTimers(6_000);
    await waitFor(() => expect(onFinalized).toHaveBeenCalledWith("att-1", "deadline_submitted"));
    expect(submitCount).toBe(1);
    unmount();
  });

  it("handles DEADLINE_PASSED on autosave and disables timer for quizzes", async () => {
    useMockClock();
    const client = new QueryClient();
    const onFinalized = vi.fn();

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/att-quiz`, () =>
        HttpResponse.json(openAttemptFixture({ id: "att-quiz", type: "quiz" })),
      ),
      http.patch(`${API_BASE_URL}/attempts/att-quiz/answers`, () =>
        HttpResponse.json({ error: { code: "DEADLINE_PASSED" } }, { status: 409 }),
      ),
    );

    const { result, unmount } = renderHook(
      () => useAttemptSession({ attemptId: "att-quiz", onFinalized, debounceMs: 20 }),
      { wrapper: createWrapper(client) },
    );
    await waitFor(() => expect(result.current.phase).toBe("in_progress"));
    expect(result.current.hasTimer).toBe(false);

    act(() => {
      result.current.selectAnswer("q-1", 0);
    });
    await advanceTimers(25);
    await waitFor(() => expect(result.current.phase).toBe("closed"));
    expect(onFinalized).toHaveBeenCalledWith("att-quiz", "deadline_submitted");
    unmount();
  });

  it("counts tab leaves via visibilitychange, handles ATTEMPT_AUTO_SUBMITTED, and cleans up on unmount", async () => {
    useMockClock();
    const client = new QueryClient();
    const onFinalized = vi.fn();
    let sentTabLeaves: number | undefined;

    nodeServer.use(
      http.get(`${API_BASE_URL}/attempts/att-1`, () => HttpResponse.json(openAttemptFixture())),
      http.patch(`${API_BASE_URL}/attempts/att-1/answers`, async ({ request }) => {
        const body = (await request.json()) as { tabLeaves?: number };
        sentTabLeaves = body.tabLeaves;
        return HttpResponse.json({ error: { code: "ATTEMPT_AUTO_SUBMITTED" } }, { status: 409 });
      }),
    );

    const { result, unmount } = renderHook(
      () => useAttemptSession({ attemptId: "att-1", onFinalized, debounceMs: 20 }),
      { wrapper: createWrapper(client) },
    );
    await waitFor(() => expect(result.current.phase).toBe("in_progress"));

    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("blur"));
    });
    expect(result.current.tabLeaves).toBe(1);
    expect(result.current.notice).toBe("tab_leave_recorded");

    await advanceTimers(25);
    await waitFor(() => expect(result.current.phase).toBe("closed"));
    expect(sentTabLeaves).toBe(1);
    expect(onFinalized).toHaveBeenCalledWith("att-1", "auto_submitted_tab_leaves");

    unmount();
    expect(() => window.dispatchEvent(new Event("offline"))).not.toThrow();
  });
});
