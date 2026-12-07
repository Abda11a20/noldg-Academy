import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { API_BASE_URL } from "@noldg/api/constants/http";
import type { PlaybackSession } from "@noldg/api/contracts/learning";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createPlaybackState } from "./playback-state";
import { usePlaybackSourceRefresh } from "./usePlaybackSourceRefresh";

afterEach(() => {
  vi.useRealTimers();
});

describe("usePlaybackSourceRefresh", () => {
  it("silently refreshes an expiring signed playback URL before expiry", async () => {
    vi.useFakeTimers();
    const now = Date.now();
    const initialSession: PlaybackSession = {
      sessionId: "sess-refresh-1",
      source: {
        method: "hls",
        url: "https://cdn.example.test/bcdn_token=old/guid/playlist.m3u8",
        expiresAt: new Date(now + 140_000).toISOString(),
      },
      startPositionSeconds: 0,
      heartbeatIntervalSeconds: 30,
      watermark: { text: "" },
      serverNow: new Date(now).toISOString(),
    };
    const nextExpiresAt = new Date(now + 3_600_000).toISOString();
    nodeServer.use(
      http.post(`${API_BASE_URL}/playback/sess-refresh-1/refresh-source`, () =>
        HttpResponse.json({
          sessionId: "sess-refresh-1",
          source: {
            method: "hls",
            url: "https://cdn.example.test/bcdn_token=fresh/guid/playlist.m3u8",
            expiresAt: nextExpiresAt,
          },
          serverNow: new Date(now + 20_000).toISOString(),
        }),
      ),
    );

    const stateRef = { current: createPlaybackState("lesson-1", undefined) };
    stateRef.current.mounted = true;
    stateRef.current.session = initialSession;
    let currentSession: PlaybackSession | null = initialSession;
    const setSession = vi.fn(
      (updater: (curr: PlaybackSession | null) => PlaybackSession | null) => {
        currentSession = updater(currentSession);
      },
    );

    const { unmount } = renderHook(() =>
      usePlaybackSourceRefresh({ session: initialSession, stateRef, setSession }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(25_000);
    });
    expect(currentSession?.source.url).toContain("bcdn_token=fresh");
    expect(stateRef.current.session?.source.expiresAt).toBe(nextExpiresAt);
    unmount();
  });
});
