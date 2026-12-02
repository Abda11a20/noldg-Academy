import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mobileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(mobileDir, "..");

const apiBaseUrl = process.env.VITE_API_BASE_URL || "http://10.0.2.2:3000/api";
const apiOrigin = process.env.VITE_API_ORIGIN || new URL(apiBaseUrl).origin;
const apiMode = process.env.VITE_API_MODE || "live";

console.log(`[noldg-mobile] Building native portal bundle (mode=${apiMode}, api=${apiBaseUrl})...`);

execSync("pnpm --filter @noldg/portal exec vite build", {
  cwd: repoRoot,
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_APP_PLATFORM: "native",
    VITE_API_MODE: apiMode,
    VITE_API_BASE_URL: apiBaseUrl,
    VITE_API_ORIGIN: apiOrigin,
  },
});
