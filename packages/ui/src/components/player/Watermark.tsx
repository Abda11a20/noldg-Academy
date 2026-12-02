import { useEffect, useState } from "react";

const WATERMARK_INTERVAL_MS = 12_000;
const WATERMARK_POSITIONS = [
  "start-4 top-4",
  "end-4 top-4",
  "start-4 bottom-16",
  "end-4 bottom-16",
  "start-6 top-1/2 -translate-y-1/2",
  "end-6 top-1/2 -translate-y-1/2",
] as const;

export interface WatermarkProps {
  text: string;
  random?: () => number;
}

/** Renders a non-interactive forensic player watermark that shifts across corners and mid-screen bands. */
export function Watermark({ text, random = Math.random }: WatermarkProps) {
  const [position, setPosition] = useState(0);
  useEffect(() => {
    if (!text) return;
    const timer = window.setInterval(() => {
      const next = Math.floor(random() * WATERMARK_POSITIONS.length);
      setPosition((current) =>
        next === current ? (current + 1) % WATERMARK_POSITIONS.length : next,
      );
    }, WATERMARK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [random, text]);
  if (!text) return null;
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-(--z-overlay) select-none rounded-sm bg-foreground/35 px-2 py-0.5 text-xs font-medium tracking-wide text-surface opacity-40 backdrop-blur-[1px] ${WATERMARK_POSITIONS[position]}`}
    >
      {text}
    </span>
  );
}
