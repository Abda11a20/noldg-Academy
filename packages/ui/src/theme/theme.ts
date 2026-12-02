export type PortalTheme = "green" | "sky";

export const DEFAULT_PORTAL_THEME: PortalTheme = "green";

/** Returns the opposite theme for one-click toggling between Green and Baby Blue. */
export function getNextPortalTheme(current: PortalTheme): PortalTheme {
  return current === "green" ? "sky" : "green";
}

/** Applies the active color mode to documentElement and syncs the mobile theme-color meta tag from CSS tokens. */
export function applyThemeToDocument(theme: PortalTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta && typeof window !== "undefined") {
    const paper = window
      .getComputedStyle(document.documentElement)
      .getPropertyValue("--paper")
      .trim();
    if (paper) meta.content = paper;
  }
}
