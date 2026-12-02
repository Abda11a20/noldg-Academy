import type { PortalTheme } from "./theme";

export interface ThemeSwatchProps {
  targetTheme: PortalTheme;
}

/** Displays a semantic token-driven color preview dot for the target color theme. */
export function ThemeSwatch({ targetTheme }: ThemeSwatchProps) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-border bg-primary"
      data-theme={targetTheme}
    >
      <span className="size-1.5 rounded-full bg-accent" />
    </span>
  );
}
