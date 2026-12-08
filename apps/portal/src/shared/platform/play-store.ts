let playStoreModeOverride: boolean | undefined;

/** Test-only override to toggle Google Play consumption-only mode deterministically. */
export function setPlayStoreModeForTest(enabled: boolean | undefined): void {
  playStoreModeOverride = enabled;
}

/** True only in Google Play Store release/test builds (`VITE_PLAY_STORE_MODE=true`), never on web. */
export function isPlayStoreApp(): boolean {
  if (import.meta.env.MODE === "test" && playStoreModeOverride !== undefined) {
    return playStoreModeOverride;
  }
  return import.meta.env.VITE_PLAY_STORE_MODE === "true";
}
