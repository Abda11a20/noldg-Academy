/** Build-checked markers that must only exist in demo builds and never in production dist/. */
export const DEMO_MARKERS = {
  banner: "noldg-academy-demo-banner-only",
  quickLogin: "noldg-academy-demo-quick-login-only",
} as const;
