const MAX_CHAPTER_SECONDS = 86_400;

function withinBounds(totalSeconds: number): number | null {
  return totalSeconds <= MAX_CHAPTER_SECONDS ? totalSeconds : null;
}

function parseColonParts(parts: string[]): number | null {
  if (parts.length !== 2 && parts.length !== 3) return null;
  if (!parts.every((part) => /^\d{1,2}$/.test(part))) return null;
  const numbers = parts.map(Number);
  const seconds = numbers[numbers.length - 1] as number;
  const minutes = numbers[numbers.length - 2] as number;
  const hours = parts.length === 3 ? (numbers[0] as number) : 0;
  if (seconds >= 60 || (parts.length === 3 && minutes >= 60)) return null;
  return withinBounds(hours * 3600 + minutes * 60 + seconds);
}

/** Formats integer seconds as `MM:SS` or `H:MM:SS` for video chapter timestamps. */
export function formatChapterTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Parses `MM:SS`, `HH:MM:SS`, or plain integer seconds into bounded seconds (`0..86400`), or `null` if invalid. */
export function parseChapterTime(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) return withinBounds(Number(trimmed));
  return parseColonParts(trimmed.split(":"));
}
