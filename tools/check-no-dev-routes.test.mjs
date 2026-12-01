import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { findForbiddenMarkers, FORBIDDEN_MARKERS } from "./check-no-dev-routes.mjs";

const executeFile = promisify(execFile);
const SCRIPT_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "check-no-dev-routes.mjs");

async function withTempBuild(callback) {
  const dir = await mkdtemp(join(tmpdir(), "noldg-marker-check-"));
  try {
    await mkdir(join(dir, "assets"), { recursive: true });
    await writeFile(join(dir, "index.html"), "<!doctype html><html><body>ok</body></html>", "utf8");
    await writeFile(join(dir, "assets/index.js"), "console.log('clean');", "utf8");
    return await callback(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("passes on a clean build directory with no dev, E2E, or demo markers", async () => {
  await withTempBuild(async (dir) => {
    const found = await findForbiddenMarkers(dir);
    assert.equal(found.size, 0);

    const { stdout } = await executeFile(globalThis.process.execPath, [SCRIPT_PATH, dir]);
    assert.match(stdout, /No development UI gallery, E2E emitter, or demo markers found/);
  });
});

test("fails when a demo marker is injected into the build output (negative proof)", async () => {
  await withTempBuild(async (dir) => {
    await writeFile(
      join(dir, "assets/leaked-demo.js"),
      'export const leak = "noldg-academy-demo-quick-login-only";',
      "utf8",
    );
    const found = await findForbiddenMarkers(dir);
    assert.ok(found.has("Demo quick-login marker"));

    await assert.rejects(
      () => executeFile(globalThis.process.execPath, [SCRIPT_PATH, dir]),
      (error) => {
        assert.equal(error.code, 1);
        assert.match(error.stderr, /Demo quick-login marker/);
        return true;
      },
    );
  });
});

test("detects every registered forbidden marker including Arabic and English demo copy", async () => {
  for (const { marker, label } of FORBIDDEN_MARKERS) {
    await withTempBuild(async (dir) => {
      await writeFile(join(dir, "assets/chunk.js"), `const text = ${JSON.stringify(marker)};`);
      const found = await findForbiddenMarkers(dir);
      assert.ok(found.has(label), `Expected ${label} to be detected for marker ${marker}`);
    });
  }
});
