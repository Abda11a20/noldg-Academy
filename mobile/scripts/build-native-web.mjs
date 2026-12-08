import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mobileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(mobileDir, "..");

const apiBaseUrl = process.env.VITE_API_BASE_URL || "http://10.0.2.2:3000/api";
const apiOrigin = process.env.VITE_API_ORIGIN || new URL(apiBaseUrl).origin;
const apiMode = process.env.VITE_API_MODE || "live";
const playStoreMode = process.env.VITE_PLAY_STORE_MODE === "true" ? "true" : "false";

const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?(\/|$)/i.test(
  apiBaseUrl,
);
if (
  process.env.NOLDG_REQUIRE_PROD_API === "true" &&
  process.env.NOLDG_ALLOW_LOCAL_API !== "true" &&
  isLocalApi
) {
  throw new Error(
    `Refusing to build Play Store bundle against local API (${apiBaseUrl}). Set VITE_API_BASE_URL to your HTTPS production API (e.g. https://api.noldg.academy/api), or pass NOLDG_ALLOW_LOCAL_API=true for a dry-run build.`,
  );
}

console.log(
  `[noldg-mobile] Building native portal bundle (mode=${apiMode}, playStore=${playStoreMode}, api=${apiBaseUrl})...`,
);

execSync("pnpm --filter @noldg/portal exec vite build", {
  cwd: repoRoot,
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_APP_PLATFORM: "native",
    VITE_PLAY_STORE_MODE: playStoreMode,
    VITE_API_MODE: apiMode,
    VITE_API_BASE_URL: apiBaseUrl,
    VITE_API_ORIGIN: apiOrigin,
  },
});
