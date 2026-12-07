import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VideoPlayer, type VideoPlayerLabels } from "./VideoPlayer";

const labels: VideoPlayerLabels = {
  play: "Play video",
  pause: "Pause video",
  seek: "Seek video",
  volume: "Volume",
  mute: "Mute video",
  unmute: "Unmute video",
  fullscreen: "Full screen",
  speed: "Playback speed",
  unsupported: "Unsupported video",
  timeValue: (current, total) => `${current} / ${total}`,
  rateValue: (rate) => `${rate} times`,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("loads adaptive HLS qualities, switches levels, refreshes tokens silently, and handles errors", async () => {
  type Listener = (event: string, data: { fatal?: boolean }) => void;
  const created: {
    config: { enableWorker?: boolean; startPosition?: number } | undefined;
    levels: { height?: number }[];
    currentLevel: number;
    listeners: Map<string, Listener>;
    destroyed: boolean;
    loadedUrl: string;
  }[] = [];

  class MockHls {
    static Events = { MANIFEST_PARSED: "hlsManifestParsed", ERROR: "hlsError" };
    static isSupported() {
      return true;
    }
    levels = [{ height: 720 }, { height: 360 }, { height: 720 }, {}];
    currentLevel = -1;
    listeners = new Map<string, Listener>();
    destroyed = false;
    loadedUrl = "";
    config: { enableWorker?: boolean; startPosition?: number } | undefined;
    constructor(config?: { enableWorker?: boolean; startPosition?: number }) {
      this.config = config;
      created.push(this);
    }
    attachMedia() {}
    loadSource(url: string) {
      this.loadedUrl = url;
    }
    on(event: string, listener: Listener) {
      this.listeners.set(event, listener);
    }
    destroy() {
      this.destroyed = true;
    }
  }

  const onError = vi.fn();
  const play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockRejectedValueOnce(new Error("autoplay blocked"));
  const { container, rerender, unmount } = render(
    <VideoPlayer
      hlsLoader={async () => MockHls}
      id="adaptive-hls"
      labels={{
        ...labels,
        quality: "Quality",
        qualityAuto: "Auto",
        qualityValue: (height) => `${height}p`,
      }}
      onError={onError}
      source={{ method: "hls", url: "https://cdn.test/v1/playlist.m3u8" }}
    />,
  );

  await act(async () => {
    await Promise.resolve();
  });
  expect(created).toHaveLength(1);
  expect(created[0]?.loadedUrl).toBe("https://cdn.test/v1/playlist.m3u8");

  act(() => {
    created[0]?.listeners.get("hlsManifestParsed")?.("hlsManifestParsed", {});
  });
  fireEvent.click(screen.getByRole("combobox", { name: "Quality" }));
  fireEvent.click(screen.getByText("360p"));
  expect(created[0]?.currentLevel).toBe(1);
  fireEvent.click(screen.getByRole("combobox", { name: "Quality" }));
  fireEvent.click(screen.getByText("Auto"));
  expect(created[0]?.currentLevel).toBe(-1);

  act(() => {
    created[0]?.listeners.get("hlsError")?.("hlsError", { fatal: false });
  });
  expect(onError).not.toHaveBeenCalled();
  act(() => {
    created[0]?.listeners.get("hlsError")?.("hlsError", { fatal: true });
  });
  expect(onError).toHaveBeenCalledOnce();

  const media = container.querySelector("video") as HTMLVideoElement;
  Object.defineProperty(media, "currentTime", { configurable: true, writable: true, value: 42 });
  Object.defineProperty(media, "paused", { configurable: true, value: false });
  rerender(
    <VideoPlayer
      hlsLoader={async () => MockHls}
      id="adaptive-hls"
      labels={labels}
      onError={onError}
      source={{ method: "hls", url: "https://cdn.test/v2/playlist.m3u8" }}
    />,
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(created[0]?.destroyed).toBe(true);
  expect(created[1]?.config?.startPosition).toBe(42);
  act(() => {
    created[1]?.listeners.get("hlsManifestParsed")?.("hlsManifestParsed", {});
  });
  expect(play).toHaveBeenCalledOnce();
  unmount();
  expect(created[1]?.destroyed).toBe(true);
});

it("handles native HLS, failed hlsLoader, and cancelled unmount during load", async () => {
  const onError = vi.fn();
  const play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockRejectedValueOnce(new Error("autoplay blocked"));
  const canPlaySpy = vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("maybe");

  const { container, rerender, unmount } = render(
    <VideoPlayer
      id="native-hls"
      labels={labels}
      source={{ method: "hls", url: "https://cdn.test/native1.m3u8" }}
    />,
  );
  const media = container.querySelector("video") as HTMLVideoElement;
  expect(media.getAttribute("src")).toBe("https://cdn.test/native1.m3u8");
  Object.defineProperty(media, "currentTime", { configurable: true, writable: true, value: 25 });
  Object.defineProperty(media, "paused", { configurable: true, value: false });
  rerender(
    <VideoPlayer
      id="native-hls"
      labels={labels}
      source={{ method: "hls", url: "https://cdn.test/native2.m3u8" }}
    />,
  );
  expect(media.getAttribute("src")).toBe("https://cdn.test/native2.m3u8");
  expect(media.currentTime).toBe(25);
  expect(play).toHaveBeenCalledOnce();
  unmount();
  canPlaySpy.mockReturnValue("");

  const failed = render(
    <VideoPlayer
      hlsLoader={async () => {
        throw new Error("chunk failed");
      }}
      id="failed-hls"
      labels={labels}
      onError={onError}
      source={{ method: "hls", url: "https://cdn.test/fail.m3u8" }}
    />,
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(onError).toHaveBeenCalledOnce();
  failed.unmount();

  let resolveLoader: (value: never) => void = () => undefined;
  let rejectLoader: (reason: Error) => void = () => undefined;
  const pendingOk = render(
    <VideoPlayer
      hlsLoader={() =>
        new Promise((resolve) => {
          resolveLoader = resolve;
        })
      }
      id="cancel-ok"
      labels={labels}
      source={{ method: "hls", url: "https://cdn.test/c1.m3u8" }}
    />,
  );
  pendingOk.unmount();
  resolveLoader({ isSupported: () => false } as never);

  const pendingErr = render(
    <VideoPlayer
      hlsLoader={() =>
        new Promise((_resolve, reject) => {
          rejectLoader = reject;
        })
      }
      id="cancel-err"
      labels={labels}
      onError={onError}
      source={{ method: "hls", url: "https://cdn.test/c2.m3u8" }}
    />,
  );
  pendingErr.unmount();
  rejectLoader(new Error("late"));
  await act(async () => {
    await Promise.resolve();
  });
  expect(onError).toHaveBeenCalledOnce();
});

it("supports skip buttons, double-click seek feedback, chapters, initialRate, and external seekRequest", () => {
  vi.useFakeTimers();
  const onSeek = vi.fn();
  const chapters = [
    { title: "Introduction", startSeconds: 0 },
    { title: "Solved Examples", startSeconds: 60 },
  ];
  const { container, rerender } = render(
    <VideoPlayer
      chapters={chapters}
      id="pro-controls"
      initialRate={1.25}
      labels={{
        ...labels,
        rewind: "Back 10s",
        forward: "Forward 10s",
        skipStepValue: (seconds) => `${seconds} sec`,
      }}
      onSeek={onSeek}
      source={{ method: "file", url: "https://video.test/lesson.mp4" }}
    />,
  );
  const media = container.querySelector("video") as HTMLVideoElement;
  Object.defineProperty(media, "duration", { configurable: true, value: 120 });
  fireEvent.loadedMetadata(media);
  expect(media.playbackRate).toBe(1.25);
  expect(screen.getByText("Introduction")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Forward 10s" }));
  expect(onSeek).toHaveBeenLastCalledWith(10);
  expect(screen.getByText("+10 sec")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Back 10s" }));
  expect(onSeek).toHaveBeenLastCalledWith(0);
  expect(screen.getByText("-10 sec")).toBeTruthy();

  act(() => {
    vi.advanceTimersByTime(700);
  });
  expect(screen.queryByText("-10 sec")).toBeNull();

  vi.spyOn(media, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 200,
    height: 100,
    right: 200,
    bottom: 100,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  fireEvent.doubleClick(media, { clientX: 150 });
  expect(onSeek).toHaveBeenLastCalledWith(10);
  fireEvent.doubleClick(media, { clientX: 40 });
  expect(onSeek).toHaveBeenLastCalledWith(0);

  rerender(
    <VideoPlayer
      chapters={chapters}
      id="pro-controls"
      labels={labels}
      onSeek={onSeek}
      seekRequest={{ positionSeconds: 60, token: 1 }}
      source={{ method: "file", url: "https://video.test/lesson.mp4" }}
    />,
  );
  expect(onSeek).toHaveBeenLastCalledWith(60);
  expect(screen.getByText("Solved Examples")).toBeTruthy();
});
