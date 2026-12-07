export interface VideoChapter {
  title: string;
  startSeconds: number;
}

export interface VideoQualityOption {
  value: string;
  height: number;
}

export interface VideoSeekRequest {
  positionSeconds: number;
  token: number;
}

export interface HlsLevelLike {
  height?: number;
}

interface HlsErrorDataLike {
  fatal?: boolean;
}

export interface HlsInstanceLike {
  levels: HlsLevelLike[];
  currentLevel: number;
  loadSource: (url: string) => void;
  attachMedia: (media: HTMLMediaElement) => void;
  on: (event: string, listener: (_event: string, data: HlsErrorDataLike) => void) => void;
  destroy: () => void;
}

export interface HlsConstructorLike {
  isSupported: () => boolean;
  Events: {
    MANIFEST_PARSED: string;
    ERROR: string;
  };
  new (config?: { enableWorker?: boolean; startPosition?: number }): HlsInstanceLike;
}

export interface VideoPlayerLabels {
  play: string;
  pause: string;
  seek: string;
  volume: string;
  mute: string;
  unmute: string;
  fullscreen: string;
  speed: string;
  unsupported: string;
  error?: string;
  rewind?: string;
  forward?: string;
  quality?: string;
  qualityAuto?: string;
  qualityValue?: (height: number) => string;
  skipStepValue?: (seconds: number) => string;
  timeValue: (currentSeconds: number, durationSeconds: number) => string;
  rateValue: (rate: number) => string;
}

export interface VideoPlayerProps {
  id: string;
  source: { method: string; url: string };
  labels: VideoPlayerLabels;
  watermarkText?: string;
  chapters?: readonly VideoChapter[];
  initialRate?: number;
  seekRequest?: VideoSeekRequest;
  hlsLoader?: () => Promise<HlsConstructorLike>;
  onPlay?: () => void;
  onPause?: () => void;
  onSeek?: (positionSeconds: number) => void;
  onRateChange?: (rate: number) => void;
  onTimeUpdate?: (positionSeconds: number) => void;
  onEnded?: () => void;
  onError?: () => void;
  onFullscreenChange?: (isFullscreen: boolean) => void;
  startPositionSeconds?: number;
}
