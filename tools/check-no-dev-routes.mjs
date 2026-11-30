import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const distributionDirectory = "apps/portal/dist";
const forbiddenMarkers = [
  { marker: "noldg-academy-ui-gallery-dev-only", label: "UI gallery marker" },
  { marker: "__NOLDG_E2E_NOTIFICATIONS__", label: "E2E notifications emitter marker" },
];

/** Recursively checks production output for any dev-only or E2E-only markers. */
async function findForbiddenMarkers(directory, found = new Set()) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      await findForbiddenMarkers(entryPath, found);
      continue;
    }
    const content = await readFile(entryPath);
    for (const { marker, label } of forbiddenMarkers) {
      if (content.includes(marker)) found.add(label);
    }
  }
  return found;
}

const found = await findForbiddenMarkers(distributionDirectory);
if (found.size > 0) {
  globalThis.process.stderr.write(
    `The production output contains forbidden dev/E2E markers: ${[...found].join(", ")}.\n`,
  );
  globalThis.process.exitCode = 1;
} else {
  globalThis.process.stdout.write(
    "No development UI gallery or E2E notifications emitter markers found in production output.\n",
  );
}
