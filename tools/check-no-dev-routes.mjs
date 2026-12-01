import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const distributionDirectory = "apps/portal/dist";
export const FORBIDDEN_MARKERS = [
  { marker: "noldg-academy-ui-gallery-dev-only", label: "UI gallery marker" },
  { marker: "__NOLDG_E2E_NOTIFICATIONS__", label: "E2E notifications emitter marker" },
  { marker: "noldg-academy-demo-banner-only", label: "Demo banner marker" },
  { marker: "noldg-academy-demo-quick-login-only", label: "Demo quick-login marker" },
  { marker: "Demo with fake data", label: "Demo banner English copy" },
  { marker: "نسخة تجريبية ببيانات وهمية", label: "Demo banner Arabic copy" },
  { marker: "Quick demo sign-in", label: "Demo quick-login English copy" },
  { marker: "دخول سريع للتجربة", label: "Demo quick-login Arabic copy" },
];

/** Recursively checks a build output directory for any dev-only, E2E-only, or demo-only markers. */
export async function findForbiddenMarkers(directory, found = new Set()) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      await findForbiddenMarkers(entryPath, found);
      continue;
    }
    const content = await readFile(entryPath);
    for (const { marker, label } of FORBIDDEN_MARKERS) {
      if (content.includes(marker)) found.add(label);
    }
  }
  return found;
}

if (globalThis.process.argv[1] === fileURLToPath(import.meta.url)) {
  const targetDirectory = globalThis.process.argv[2] ?? distributionDirectory;
  const found = await findForbiddenMarkers(targetDirectory);
  if (found.size > 0) {
    globalThis.process.stderr.write(
      `The production output contains forbidden dev/E2E/demo markers: ${[...found].join(", ")}.\n`,
    );
    globalThis.process.exitCode = 1;
  } else {
    globalThis.process.stdout.write(
      "No development UI gallery, E2E emitter, or demo markers found in production output.\n",
    );
  }
}
