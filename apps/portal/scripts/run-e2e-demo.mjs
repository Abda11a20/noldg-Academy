import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { access, readFile, rm } from "node:fs/promises";
import { createConnection } from "node:net";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { setTimeout as wait } from "node:timers/promises";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import {
  E2E_HOST,
  E2E_PLAYWRIGHT_TIMEOUT_MS,
  E2E_POLL_INTERVAL_MS,
  E2E_READY_TIMEOUT_MS,
  PROCESS_TERMINATION_GRACE_MS,
} from "./e2e-constants.mjs";

const DEMO_E2E_PORT = 4175;
const DEMO_E2E_BASE_URL = `http://${E2E_HOST}:${DEMO_E2E_PORT}`;
const PORTAL_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEMO_OUT_DIR = "dist-demo";
const VITE_CLI = resolve(PORTAL_DIRECTORY, "node_modules/vite/bin/vite.js");
const PLAYWRIGHT_CLI = resolve(PORTAL_DIRECTORY, "node_modules/@playwright/test/cli.js");
const DEMO_BUILD_SCRIPT = resolve(PORTAL_DIRECTORY, "scripts/build-demo.mjs");
const HEADERS_SCRIPT = resolve(PORTAL_DIRECTORY, "scripts/generate-headers.mjs");
const PROD_MANIFEST = resolve(PORTAL_DIRECTORY, "dist/.vite/manifest.json");
const DEMO_E2E_REPORT = resolve(PORTAL_DIRECTORY, "test-results/e2e-demo-results.json");
const PROCESS_EXIT_GRACE_MS = 1500;
const INTERRUPTED_EXIT_CODE = 130;
const GENERAL_FAILURE_EXIT_CODE = 1;
const executeFile = promisify(execFile);

function isPortReady() {
  return new Promise((resolveReady) => {
    const socket = createConnection({ host: E2E_HOST, port: DEMO_E2E_PORT });
    socket.once("connect", () => {
      socket.destroy();
      resolveReady(true);
    });
    socket.once("error", () => resolveReady(false));
  });
}

async function waitForPreview(preview, previewExit) {
  const deadline = Date.now() + E2E_READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (preview.exitCode !== null) {
      const result = await previewExit;
      throw new Error(`Demo preview exited before readiness (${result.code ?? result.signal}).`);
    }
    if (await isPortReady()) return;
    await wait(E2E_POLL_INTERVAL_MS);
  }
  throw new Error(`Demo preview did not listen on ${E2E_HOST}:${DEMO_E2E_PORT} in time.`);
}

function startPreview() {
  const preview = spawn(
    process.execPath,
    [
      VITE_CLI,
      "preview",
      "--outDir",
      DEMO_OUT_DIR,
      "--host",
      E2E_HOST,
      "--port",
      String(DEMO_E2E_PORT),
      "--strictPort",
    ],
    {
      cwd: PORTAL_DIRECTORY,
      stdio: "inherit",
      windowsHide: true,
      detached: process.platform !== "win32",
    },
  );
  return { process: preview, exit: once(preview, "exit") };
}

async function runCommand(args, env) {
  const child = spawn(process.execPath, args, {
    cwd: PORTAL_DIRECTORY,
    env,
    stdio: "inherit",
    windowsHide: true,
  });
  const [code, signal] = await once(child, "exit");
  if (code !== 0) throw new Error(`Command failed with ${code ?? signal}.`);
}

async function ensureProductionBuild() {
  try {
    await access(PROD_MANIFEST);
  } catch {
    const prodEnv = {
      ...process.env,
      VITE_API_ORIGIN: process.env.VITE_API_ORIGIN ?? "https://api.example.test",
      VITE_UPLOAD_ORIGINS: process.env.VITE_UPLOAD_ORIGINS ?? "https://uploads.example.test",
      VITE_IMAGE_ORIGINS: process.env.VITE_IMAGE_ORIGINS ?? "https://images.example.test",
    };
    delete prodEnv.VITE_DEMO_MODE;
    delete prodEnv.VITE_E2E_MOCKS;
    delete prodEnv.VITE_INCLUDE_UI_GALLERY;
    await runCommand([VITE_CLI, "build"], prodEnv);
    await runCommand([HEADERS_SCRIPT], prodEnv);
  }
}

async function killProcessTree(child) {
  if (child.exitCode !== null) return;
  if (process.platform === "win32") {
    try {
      await executeFile("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true });
    } catch {
      if (child.exitCode === null) child.kill();
    }
    return;
  }
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch (error) {
    if (child.exitCode === null) throw error;
  }
}

async function waitForProcessExit(child, exit) {
  await Promise.race([exit, wait(PROCESS_TERMINATION_GRACE_MS)]);
  if (child.exitCode === null) child.unref();
}

async function readPlaywrightExitCode() {
  const report = JSON.parse(await readFile(DEMO_E2E_REPORT, "utf8"));
  return report.stats?.unexpected > 0 ? GENERAL_FAILURE_EXIT_CODE : 0;
}

async function runPlaywright() {
  await rm(DEMO_E2E_REPORT, { force: true });
  const startedAt = Date.now();
  const runnerEnvironment = { ...process.env, PORTAL_DEMO_E2E_BASE_URL: DEMO_E2E_BASE_URL };
  delete runnerEnvironment.NO_COLOR;
  const runner = spawn(
    process.execPath,
    [PLAYWRIGHT_CLI, "test", "--config", "playwright.demo.config.ts", ...process.argv.slice(2)],
    {
      cwd: PORTAL_DIRECTORY,
      env: runnerEnvironment,
      stdio: "inherit",
      windowsHide: true,
      detached: process.platform !== "win32",
    },
  );
  const exited = once(runner, "exit").then(([code, signal]) => ({ code, signal }));
  const outcome = await Promise.race([
    exited.then((result) => ({ type: "exit", result })),
    (async () => {
      while (true) {
        if (Date.now() >= startedAt + E2E_PLAYWRIGHT_TIMEOUT_MS) return { type: "timeout" };
        try {
          await access(DEMO_E2E_REPORT);
          await wait(PROCESS_EXIT_GRACE_MS);
          return { type: "report" };
        } catch {
          if (runner.exitCode !== null) return { type: "exit", result: await exited };
          await wait(E2E_POLL_INTERVAL_MS);
        }
      }
    })(),
  ]);
  if (outcome.type === "exit") {
    return (
      outcome.result.code ??
      (outcome.result.signal === "SIGINT" ? INTERRUPTED_EXIT_CODE : GENERAL_FAILURE_EXIT_CODE)
    );
  }
  if (outcome.type === "timeout") {
    await killProcessTree(runner);
    await waitForProcessExit(runner, exited);
    process.stderr.write("Demo Playwright exceeded its timeout.\n");
    return GENERAL_FAILURE_EXIT_CODE;
  }
  const exitCode = await readPlaywrightExitCode();
  await killProcessTree(runner);
  await waitForProcessExit(runner, exited);
  return exitCode;
}

async function main() {
  await access(VITE_CLI);
  await access(PLAYWRIGHT_CLI);
  await runCommand([DEMO_BUILD_SCRIPT], process.env);
  await ensureProductionBuild();

  const preview = startPreview();
  try {
    await waitForPreview(preview.process, preview.exit);
    process.exitCode = await runPlaywright();
  } finally {
    try {
      await killProcessTree(preview.process);
    } finally {
      await waitForProcessExit(preview.process, preview.exit);
    }
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Demo E2E runner failed."}\n`);
  process.exitCode = GENERAL_FAILURE_EXIT_CODE;
});
