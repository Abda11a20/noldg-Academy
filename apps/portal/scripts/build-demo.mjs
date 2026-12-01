import { spawn } from "node:child_process";
import { once } from "node:events";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const PORTAL_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const VITE_CLI = resolve(PORTAL_DIRECTORY, "node_modules/vite/bin/vite.js");
const HEADERS_SCRIPT = resolve(PORTAL_DIRECTORY, "scripts/generate-headers.mjs");

async function runStep(args, env) {
  const child = spawn(process.execPath, args, {
    cwd: PORTAL_DIRECTORY,
    env,
    stdio: "inherit",
    windowsHide: true,
  });
  const [code, signal] = await once(child, "exit");
  if (code !== 0) throw new Error(`Demo build step failed with ${code ?? signal}.`);
}

const demoEnvironment = {
  ...process.env,
  VITE_DEMO_MODE: "true",
  VITE_API_MODE: "mock",
  VITE_E2E_MOCKS: "true",
  VITE_API_BASE_URL: "/api",
};
delete demoEnvironment.VITE_API_ORIGIN;
delete demoEnvironment.VITE_UPLOAD_ORIGINS;
delete demoEnvironment.VITE_IMAGE_ORIGINS;
delete demoEnvironment.VITE_MEDIA_ORIGINS;
delete demoEnvironment.VITE_SENTRY_DSN;
delete demoEnvironment.VITE_INCLUDE_UI_GALLERY;

await runStep([VITE_CLI, "build", "--outDir", "dist-demo"], demoEnvironment);
await runStep([HEADERS_SCRIPT, "--demo"], demoEnvironment);
