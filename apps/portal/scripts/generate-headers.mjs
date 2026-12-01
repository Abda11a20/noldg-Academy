import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const CACHE_RULES = [
  "/assets/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
  "/index.html",
  "  Cache-Control: no-cache, no-store, must-revalidate",
  "",
  "/",
  "  Cache-Control: no-cache, no-store, must-revalidate",
].join("\n");

const COMMON_SECURITY_HEADERS = [
  "  Strict-Transport-Security: max-age=31536000; includeSubDomains",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  X-Frame-Options: DENY",
  "  Cross-Origin-Opener-Policy: same-origin",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
].join("\n");

function parseHttpsOrigins(value, envName, { rejectWildcards = false } = {}) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${envName} is required for a production build.`);
  }
  return value.split(",").map((raw) => {
    const origin = raw.trim();
    if (rejectWildcards && origin.includes("*")) {
      throw new Error(`${envName} must not contain wildcard hosts.`);
    }
    const parsed = new globalThis.URL(origin);
    if (parsed.protocol !== "https:" || parsed.origin !== origin) {
      throw new Error(`${envName} must contain HTTPS origins without paths or queries.`);
    }
    return parsed.origin;
  });
}

function parseSentryOrigin(dsnValue) {
  if (typeof dsnValue !== "string" || dsnValue.trim().length === 0) return null;
  let parsed;
  try {
    parsed = new globalThis.URL(dsnValue.trim());
  } catch {
    throw new Error("VITE_SENTRY_DSN must be a valid HTTPS URL when set.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("VITE_SENTRY_DSN must use HTTPS in production builds.");
  }
  return parsed.origin;
}

/** Creates the SPA fallback redirects file for static hosts such as Cloudflare Pages. */
export function createRedirects() {
  return "/* /index.html 200\n";
}

/** Creates static hosting headers with a restrictive CSP and cache rules for production builds.
 * @param apiOrigin Public API origin; a path, query, or fragment is not accepted.
 * @param uploadOriginsValue Comma-separated HTTPS upload origins.
 * @param imageOriginsValue Comma-separated HTTPS image origins.
 * @param mediaOriginsValue Optional comma-separated HTTPS media playback origins.
 * @param sentryDsnValue Optional public Sentry DSN whose HTTPS ingest origin is added to connect-src.
 */
export function createHeaders(
  apiOrigin,
  uploadOriginsValue,
  imageOriginsValue,
  mediaOriginsValue,
  sentryDsnValue,
) {
  if (typeof apiOrigin !== "string" || apiOrigin.length === 0) {
    throw new Error("VITE_API_ORIGIN is required for a production build.");
  }
  const parsedOrigin = new globalThis.URL(apiOrigin);
  if (parsedOrigin.protocol !== "https:" && parsedOrigin.protocol !== "http:") {
    throw new Error("VITE_API_ORIGIN must use HTTP or HTTPS.");
  }
  if (parsedOrigin.origin !== apiOrigin.replace(/\/$/, "")) {
    throw new Error("VITE_API_ORIGIN must be an origin without a path or query.");
  }
  const parsedUploadOrigins = parseHttpsOrigins(uploadOriginsValue, "VITE_UPLOAD_ORIGINS");
  const parsedImageOrigins = parseHttpsOrigins(imageOriginsValue, "VITE_IMAGE_ORIGINS", {
    rejectWildcards: true,
  });
  const parsedMediaOrigins =
    typeof mediaOriginsValue === "string" && mediaOriginsValue.trim().length > 0
      ? parseHttpsOrigins(mediaOriginsValue, "VITE_MEDIA_ORIGINS")
      : [];
  const sentryOrigin = parseSentryOrigin(sentryDsnValue);

  const connectSources = [
    ...new Set([
      parsedOrigin.origin,
      ...parsedUploadOrigins,
      ...(sentryOrigin ? [sentryOrigin] : []),
    ]),
  ].join(" ");
  const imageSources = parsedImageOrigins.join(" ");
  const mediaSources = [...new Set([...parsedUploadOrigins, ...parsedMediaOrigins])].join(" ");
  return [
    "/*",
    `  Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: ${imageSources}; font-src 'self'; connect-src 'self' ${connectSources}; media-src 'self' ${mediaSources}; worker-src 'self'; upgrade-insecure-requests`,
    COMMON_SECURITY_HEADERS,
    "",
    CACHE_RULES,
    "",
  ].join("\n");
}

/** Creates static hosting headers for the demo build: noindex, cache rules, and zero external origins. */
export function createDemoHeaders() {
  return [
    "/*",
    "  Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self'; upgrade-insecure-requests",
    "  X-Robots-Tag: noindex, nofollow",
    COMMON_SECURITY_HEADERS,
    "",
    CACHE_RULES,
    "",
  ].join("\n");
}

if (globalThis.process.argv[1] === fileURLToPath(import.meta.url)) {
  const isDemo =
    globalThis.process.argv.includes("--demo") || globalThis.process.env.VITE_DEMO_MODE === "true";
  const outputDirectory = resolve(scriptsDir, isDemo ? "../dist-demo" : "../dist");
  const headers = isDemo
    ? createDemoHeaders()
    : createHeaders(
        globalThis.process.env.VITE_API_ORIGIN,
        globalThis.process.env.VITE_UPLOAD_ORIGINS,
        globalThis.process.env.VITE_IMAGE_ORIGINS,
        globalThis.process.env.VITE_MEDIA_ORIGINS,
        globalThis.process.env.VITE_SENTRY_DSN,
      );
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(resolve(outputDirectory, "_headers"), headers, "utf8");
  await writeFile(resolve(outputDirectory, "_redirects"), createRedirects(), "utf8");
}
