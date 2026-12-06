import { useEffect, useState } from "react";
import { isNativeApp } from "./native";

export type LayoutMode = "mobile" | "desktop";

const MOBILE_MEDIA_QUERY = "(max-width: 767px)";

function resolveInitialLayoutMode(): LayoutMode {
  if (isNativeApp()) return "mobile";
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "desktop";
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches ? "mobile" : "desktop";
}

/** Resolves whether the UI renders the Mobile/APK editorial layout or the Desktop layout. */
export function useLayoutMode(): LayoutMode {
  const [mode, setMode] = useState<LayoutMode>(resolveInitialLayoutMode);

  useEffect(() => {
    if (isNativeApp() || typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
    const handleChange = () => setMode(mediaQuery.matches ? "mobile" : "desktop");
    handleChange();
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return mode;
}
