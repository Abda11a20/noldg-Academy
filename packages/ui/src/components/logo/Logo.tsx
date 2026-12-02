import { LOCKUP_LATIN_PATH, MARK_NOON_PATH, WORDMARK_AR_PATH } from "./logo-paths";

export type LogoVariant = "wordmark" | "lockup" | "mark";

export interface LogoProps {
  alt: string;
  variant?: LogoVariant;
  inverted?: boolean;
  className?: string;
}

/** Renders the theme-aware vector Noldg brand mark using semantic CSS variables (no duplicate files). */
export function Logo({ alt, variant = "wordmark", inverted = false, className = "" }: LogoProps) {
  const bodyFill = inverted ? "var(--color-primary-foreground)" : "var(--color-foreground)";
  const dotFill = "var(--color-accent)";

  if (variant === "mark") {
    return (
      <svg
        aria-label={alt}
        className={`h-8 w-auto shrink-0 ${className}`.trim()}
        role="img"
        viewBox="-150 -150 1000 1180"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d={MARK_NOON_PATH} fill={bodyFill} />
        <circle cx="334.5" cy="102" fill={dotFill} r="102" />
      </svg>
    );
  }

  if (variant === "lockup") {
    return (
      <svg
        aria-label={alt}
        className={`h-14 w-auto shrink-0 ${className}`.trim()}
        role="img"
        viewBox="0 0 2593 1496"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d={WORDMARK_AR_PATH} fill={bodyFill} fillRule="nonzero" />
        <circle cx="298.5" cy="839" fill={dotFill} r="78" />
        <circle cx="2516.5" cy="107" fill={dotFill} r="78" />
        <path d={LOCKUP_LATIN_PATH} fill={bodyFill} />
      </svg>
    );
  }

  return (
    <svg
      aria-label={alt}
      className={`h-7 w-auto shrink-0 ${className}`.trim()}
      role="img"
      viewBox="-100 -100 2793 1286"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={WORDMARK_AR_PATH} fill={bodyFill} fillRule="nonzero" />
      <circle cx="298.5" cy="839" fill={dotFill} r="78" />
      <circle cx="2516.5" cy="107" fill={dotFill} r="78" />
    </svg>
  );
}
