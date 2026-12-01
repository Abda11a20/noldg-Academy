import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";

const REPOSITORY_DIRECTORY = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const PORTAL_DIST_DIRECTORY = resolve(REPOSITORY_DIRECTORY, "apps/portal/dist");
const MANIFEST_PATH = resolve(PORTAL_DIST_DIRECTORY, ".vite/manifest.json");
const BASELINE_PATH = resolve(
  fileURLToPath(new URL(".", import.meta.url)),
  "bundle-size-baseline.json",
);
const HTML_ENTRY_KEY = "index.html";
const INITIAL_ROUTE_KEY = "src/app/layouts/AuthLayout.tsx";
const STARTUP_KEY = "src/startPortal.tsx";
const LOGIN_ROUTE_KEY = "src/features/auth/pages/LoginPage.tsx";
const LOGIN_EXCLUDED_ROUTE_KEYS = [
  "src/features/auth/pages/RegisterChoicePage.tsx",
  "src/features/auth/pages/StudentRegistrationPage.tsx",
  "src/features/auth/pages/TeacherRegistrationPage.tsx",
  "src/app/student-routes.tsx",
  "src/app/teacher-routes.tsx",
  "src/app/admin-routes.tsx",
  "src/app/account-routes.tsx",
  "src/app/layouts/StudentLayout.tsx",
  "src/app/layouts/TeacherLayout.tsx",
  "src/app/layouts/AdminLayout.tsx",
  "src/shared/i18n/load-route-namespace.ts",
  "src/shared/observability/sentry-client.ts",
];
const LOGIN_EXCLUDED_CHUNK_PATTERNS = [
  /RegisterChoicePage-/,
  /StudentRegistrationPage-/,
  /TeacherRegistrationPage-/,
  /CatalogSystemSelect-/,
  /student-routes-/,
  /teacher-routes-/,
  /admin-routes-/,
  /account-routes-/,
  /StudentLayout-/,
  /TeacherLayout-/,
  /AdminLayout-/,
  /AuthenticatedLayout-/,
  /load-route-namespace-/,
  /navigation-/,
  /sentry-client-/,
  /@sentry/,
];
export const MAX_LAZY_ROUTE_GZIP_BYTES = 80_000;
export const MAX_INITIAL_GZIP_BYTES = 200_000;
export const MAX_INITIAL_GROWTH_GZIP_BYTES = 1_000;
const LARGEST_ROUTE_CHUNK_COUNT = 5;

function readManifest() {
  try {
    return JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  } catch {
    throw new Error("Production manifest not found; run the portal production build first.");
  }
}

function readInitialRouteBaseline() {
  try {
    const baseline = JSON.parse(readFileSync(BASELINE_PATH, "utf8"));
    if (
      !Number.isSafeInteger(baseline.initialRouteGzipBytes) ||
      baseline.initialRouteGzipBytes <= 0
    )
      throw new Error("The initial-route baseline must contain a positive integer byte count.");
    return baseline.initialRouteGzipBytes;
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Could not read a valid initial-route baseline: ${error.message}`
        : "Could not read a valid initial-route baseline.",
    );
  }
}

function resolveAsset(file) {
  const assetPath = resolve(PORTAL_DIST_DIRECTORY, file);
  if (!assetPath.startsWith(PORTAL_DIST_DIRECTORY + sep)) {
    throw new Error(`Manifest asset escapes the portal build directory: ${file}`);
  }
  return assetPath;
}

function compressedSize(file) {
  return gzipSync(readFileSync(resolveAsset(file))).byteLength;
}

function collectStaticScripts(manifest, entryKey, scripts = new Set()) {
  const chunk = manifest[entryKey];
  if (!chunk || scripts.has(chunk.file)) return scripts;
  if (chunk.file.endsWith(".js")) scripts.add(chunk.file);
  for (const importedKey of chunk.imports ?? []) {
    collectStaticScripts(manifest, importedKey, scripts);
  }
  return scripts;
}

function collectRouteScripts(manifest, routeKey, scripts = new Set()) {
  const chunk = manifest[routeKey];
  if (!chunk || scripts.has(chunk.file)) return scripts;
  collectStaticScripts(manifest, routeKey, scripts);
  for (const dynamicKey of chunk.dynamicImports ?? []) {
    collectRouteScripts(manifest, dynamicKey, scripts);
  }
  return scripts;
}

function lazyChunks(manifest, sizeOf) {
  return Object.entries(manifest)
    .filter(
      ([key, chunk]) =>
        key !== STARTUP_KEY &&
        chunk.isDynamicEntry === true &&
        (key.startsWith("src/app/layouts/") ||
          key.startsWith("src/app/") ||
          key.startsWith("src/pages/") ||
          key.startsWith("src/features/") ||
          key.includes("/pages/")),
    )
    .map(([key, chunk]) => ({ key, file: chunk.file, gzipBytes: sizeOf(chunk.file) }))
    .sort((left, right) => right.gzipBytes - left.gzipBytes);
}

function formatKilobytes(bytes) {
  return `${(bytes / 1000).toFixed(2)} kB gzip`;
}

/** Evaluates initial-route, growth, excluded-chunk, and lazy-route budgets against a Vite manifest. */
export function evaluateBundleBudgets({
  manifest,
  initialRouteBaselineGzipBytes,
  sizeOf = compressedSize,
}) {
  const entry = manifest[HTML_ENTRY_KEY];
  if (!entry) throw new Error("Production manifest has no entry chunk.");
  if (!manifest[INITIAL_ROUTE_KEY]) {
    throw new Error(`Initial route chunk missing: ${INITIAL_ROUTE_KEY}`);
  }
  if (!manifest[LOGIN_ROUTE_KEY]) {
    throw new Error(`Login route chunk missing: ${LOGIN_ROUTE_KEY}`);
  }

  const entryGzipBytes = sizeOf(entry.file);
  const mainAppGzipBytes = sizeOf(manifest[STARTUP_KEY].file);
  const initialScripts = collectStaticScripts(manifest, HTML_ENTRY_KEY);
  collectStaticScripts(manifest, STARTUP_KEY, initialScripts);
  collectRouteScripts(manifest, INITIAL_ROUTE_KEY, initialScripts);
  collectRouteScripts(manifest, LOGIN_ROUTE_KEY, initialScripts);
  const loadedChunks = [...initialScripts].sort();
  const initialGzipBytes = [...initialScripts].reduce((total, file) => total + sizeOf(file), 0);
  const routes = lazyChunks(manifest, sizeOf);

  const violations = [];
  if (initialGzipBytes > MAX_INITIAL_GZIP_BYTES) {
    violations.push(
      `initial JavaScript exceeds ${MAX_INITIAL_GZIP_BYTES / 1000} kB gzip (${formatKilobytes(initialGzipBytes)})`,
    );
  }
  if (initialGzipBytes - initialRouteBaselineGzipBytes > MAX_INITIAL_GROWTH_GZIP_BYTES) {
    violations.push(
      `initial route grew by more than ${MAX_INITIAL_GROWTH_GZIP_BYTES / 1000} kB gzip from its committed baseline`,
    );
  }
  for (const key of LOGIN_EXCLUDED_ROUTE_KEYS) {
    const chunk = manifest[key];
    if (chunk && initialScripts.has(chunk.file)) {
      violations.push(`/login loads an excluded non-login chunk: ${key}`);
    }
  }
  for (const file of loadedChunks) {
    if (LOGIN_EXCLUDED_CHUNK_PATTERNS.some((pattern) => pattern.test(file))) {
      violations.push(`/login loads an excluded chunk pattern: ${file}`);
    }
  }
  for (const { key, gzipBytes } of routes) {
    if (gzipBytes > MAX_LAZY_ROUTE_GZIP_BYTES) {
      violations.push(
        `lazy route chunk ${key} exceeds ${MAX_LAZY_ROUTE_GZIP_BYTES / 1000} kB gzip (${formatKilobytes(gzipBytes)})`,
      );
    }
  }

  return {
    entryGzipBytes,
    mainAppGzipBytes,
    initialGzipBytes,
    loadedChunks,
    routes,
    violations,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = readManifest();
  const initialRouteBaselineGzipBytes = readInitialRouteBaseline();
  const result = evaluateBundleBudgets({ manifest, initialRouteBaselineGzipBytes });
  const largestRoutes = result.routes.slice(0, LARGEST_ROUTE_CHUNK_COUNT);

  process.stdout.write(`Portal entry: ${formatKilobytes(result.entryGzipBytes)}\n`);
  process.stdout.write(`Main app chunk: ${formatKilobytes(result.mainAppGzipBytes)}\n`);
  process.stdout.write(`Total initial JavaScript: ${formatKilobytes(result.initialGzipBytes)}\n`);
  process.stdout.write(
    `Initial-route growth: ${formatKilobytes(result.initialGzipBytes - initialRouteBaselineGzipBytes)}; limit ${formatKilobytes(MAX_INITIAL_GROWTH_GZIP_BYTES)} over ${formatKilobytes(initialRouteBaselineGzipBytes)} baseline\n`,
  );
  process.stdout.write("JavaScript chunks loaded by /login:\n");
  result.loadedChunks.forEach((file) => {
    process.stdout.write(`  ${file}: ${formatKilobytes(compressedSize(file))}\n`);
  });
  process.stdout.write("Largest lazy route chunks:\n");
  largestRoutes.forEach(({ key, gzipBytes }) => {
    process.stdout.write(`  ${key}: ${formatKilobytes(gzipBytes)}\n`);
  });

  if (result.violations.length) throw new Error(result.violations.join("; "));
  process.stdout.write("Portal JavaScript budgets passed.\n");
}
