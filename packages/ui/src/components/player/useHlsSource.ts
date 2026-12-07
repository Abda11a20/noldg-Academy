import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type {
  HlsConstructorLike,
  HlsInstanceLike,
  HlsLevelLike,
  VideoQualityOption,
} from "./player-types";

const HLS_MIME_TYPE = "application/vnd.apple.mpegurl";

async function defaultHlsLoader(): Promise<HlsConstructorLike> {
  const module = await import("hls.js");
  return module.default as unknown as HlsConstructorLike;
}

function extractUniqueQualities(levels: HlsLevelLike[]): VideoQualityOption[] {
  const byHeight = new Map<number, VideoQualityOption>();
  levels.forEach((level, index) => {
    const height = level.height ?? 0;
    if (height > 0 && !byHeight.has(height)) {
      byHeight.set(height, { value: String(index), height });
    }
  });
  return [...byHeight.values()].sort((left, right) => left.height - right.height);
}

function resumePlaybackSafely(media: HTMLVideoElement): void {
  void Promise.resolve(media.play()).catch(() => undefined);
}

function supportsNativeHls(media: HTMLVideoElement): boolean {
  return typeof media.canPlayType === "function" && media.canPlayType(HLS_MIME_TYPE) !== "";
}

function applyDirectMediaSource(
  media: HTMLVideoElement,
  url: string,
  preservePosition: boolean,
): void {
  const resumeAt = preservePosition ? media.currentTime : 0;
  const shouldResume = preservePosition && !media.paused;
  media.src = url;
  if (preservePosition && resumeAt > 0) {
    media.currentTime = resumeAt;
  }
  if (shouldResume) {
    resumePlaybackSafely(media);
  }
}

function attachHlsInstance(
  Hls: HlsConstructorLike,
  media: HTMLVideoElement,
  url: string,
  preservePosition: boolean,
  callbacks: {
    onQualities: (items: VideoQualityOption[]) => void;
    onFatalError: () => void;
  },
): HlsInstanceLike {
  const resumeAt = preservePosition && media.currentTime > 0 ? media.currentTime : -1;
  const shouldResume = preservePosition && !media.paused;
  const hls = new Hls({ enableWorker: true, startPosition: resumeAt });
  hls.attachMedia(media);
  hls.loadSource(url);
  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    callbacks.onQualities(extractUniqueQualities(hls.levels));
    if (shouldResume) resumePlaybackSafely(media);
  });
  hls.on(Hls.Events.ERROR, (_event, data) => {
    if (data.fatal) callbacks.onFatalError();
  });
  return hls;
}

export interface UseHlsSourceOptions {
  mediaRef: RefObject<HTMLVideoElement | null>;
  source: { method: string; url: string };
  hlsLoader?: () => Promise<HlsConstructorLike>;
  onFatalError: () => void;
}

export interface HlsSourceState {
  directSrc: string | undefined;
  qualities: VideoQualityOption[];
  selectedQuality: string;
  selectQuality: (value: string) => void;
}

/** Lazily initializes hls.js for HLS sources, exposes quality levels, and preserves position across silent token refreshes. */
export function useHlsSource({
  mediaRef,
  source,
  hlsLoader,
  onFatalError,
}: UseHlsSourceOptions): HlsSourceState {
  const hlsRef = useRef<HlsInstanceLike | null>(null);
  const previousUrlRef = useRef<string | null>(null);
  const onFatalErrorRef = useRef(onFatalError);
  useEffect(() => {
    onFatalErrorRef.current = onFatalError;
  }, [onFatalError]);
  const [qualities, setQualities] = useState<VideoQualityOption[]>([]);
  const [selectedQuality, setSelectedQuality] = useState("auto");

  const selectQuality = useCallback((value: string) => {
    setSelectedQuality(value);
    (hlsRef.current as HlsInstanceLike).currentLevel = value === "auto" ? -1 : Number(value);
  }, []);

  useEffect(() => {
    const media = mediaRef.current;
    const preservePosition =
      previousUrlRef.current !== null && previousUrlRef.current !== source.url;
    previousUrlRef.current = source.url;
    if (!media || source.method !== "hls") return undefined;

    if (supportsNativeHls(media)) {
      applyDirectMediaSource(media, source.url, preservePosition);
      return undefined;
    }

    let cancelled = false;
    const loader = hlsLoader ?? defaultHlsLoader;
    void loader()
      .then((Hls) => {
        if (cancelled) return;
        if (!Hls.isSupported()) {
          applyDirectMediaSource(media, source.url, preservePosition);
          return;
        }
        hlsRef.current = attachHlsInstance(Hls, media, source.url, preservePosition, {
          onQualities: setQualities,
          onFatalError: () => onFatalErrorRef.current(),
        });
      })
      .catch(() => {
        if (!cancelled) onFatalErrorRef.current();
      });

    return () => {
      cancelled = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
      setQualities([]);
      setSelectedQuality("auto");
    };
  }, [hlsLoader, mediaRef, source.method, source.url]);

  return {
    directSrc: source.method === "hls" ? undefined : source.url,
    qualities,
    selectedQuality,
    selectQuality,
  };
}
