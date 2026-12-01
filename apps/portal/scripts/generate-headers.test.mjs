import assert from "node:assert/strict";
import test from "node:test";
import { createDemoHeaders, createHeaders, createRedirects } from "./generate-headers.mjs";

test("uses configured API and upload origins in the CSP connect-src and media-src directives", () => {
  const headers = createHeaders(
    "https://api.example.test",
    "https://uploads.example.test,https://media.example.test",
    "https://images.example.test,https://cdn.example.test",
  );
  assert.match(
    headers,
    /connect-src 'self' https:\/\/api\.example\.test https:\/\/uploads\.example\.test https:\/\/media\.example\.test;/,
  );
  assert.match(
    headers,
    /media-src 'self' https:\/\/uploads\.example\.test https:\/\/media\.example\.test;/,
  );
  assert.match(
    headers,
    /img-src 'self' data: https:\/\/images\.example\.test https:\/\/cdn\.example\.test;/,
  );
  assert.match(headers, /Strict-Transport-Security: max-age=31536000; includeSubDomains/);
  assert.doesNotMatch(headers, /res\.cloudinary\.com/u);
  assert.doesNotMatch(headers, /X-Robots-Tag:/u);
});

test("includes immutable asset caching and non-cached index.html rules in production headers", () => {
  const headers = createHeaders(
    "https://api.example.test",
    "https://uploads.example.test",
    "https://images.example.test",
  );
  assert.match(headers, /\/assets\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headers, /\/index\.html\n {2}Cache-Control: no-cache, no-store, must-revalidate/);
  assert.match(headers, /\n\/\n {2}Cache-Control: no-cache, no-store, must-revalidate/);
});

test("generates demo headers with noindex, cache rules, and zero external API, upload, or image origins", () => {
  const headers = createDemoHeaders();
  assert.match(headers, /X-Robots-Tag: noindex, nofollow/);
  assert.match(headers, /connect-src 'self';/);
  assert.match(headers, /img-src 'self' data: blob:;/);
  assert.match(headers, /media-src 'self' blob:;/);
  assert.doesNotMatch(headers, /https?:\/\//u);
  assert.match(headers, /\/assets\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headers, /\/index\.html\n {2}Cache-Control: no-cache, no-store, must-revalidate/);
});

test("generates the SPA fallback _redirects rule", () => {
  assert.equal(createRedirects(), "/* /index.html 200\n");
});

test("derives the Sentry ingest origin from VITE_SENTRY_DSN into connect-src and rejects invalid DSNs", () => {
  const withSentry = createHeaders(
    "https://api.example.test",
    "https://uploads.example.test",
    "https://images.example.test",
    undefined,
    "https://publicKey123@o456.ingest.us.sentry.io/789",
  );
  assert.match(
    withSentry,
    /connect-src 'self' https:\/\/api\.example\.test https:\/\/uploads\.example\.test https:\/\/o456\.ingest\.us\.sentry\.io;/,
  );
  assert.doesNotMatch(withSentry, /publicKey123|\/789/u);

  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "https://uploads.example.test",
        "https://images.example.test",
        undefined,
        "http://publicKey@o456.ingest.us.sentry.io/789",
      ),
    /VITE_SENTRY_DSN must use HTTPS/,
  );
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "https://uploads.example.test",
        "https://images.example.test",
        undefined,
        "not-a-valid-dsn",
      ),
    /VITE_SENTRY_DSN must be a valid HTTPS URL/,
  );
});

test("merges optional VITE_MEDIA_ORIGINS into media-src and rejects non-HTTPS values", () => {
  const headers = createHeaders(
    "https://api.example.test",
    "https://uploads.example.test",
    "https://images.example.test",
    "https://media.example.test,https://uploads.example.test",
  );
  assert.match(
    headers,
    /media-src 'self' https:\/\/uploads\.example\.test https:\/\/media\.example\.test;/,
  );
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "https://uploads.example.test",
        "https://images.example.test",
        "http://media.example.test",
      ),
    /VITE_MEDIA_ORIGINS must contain HTTPS origins/,
  );
});

test("rejects a missing production API origin", () => {
  assert.throws(
    () => createHeaders(undefined, "https://uploads.example.test", "https://images.example.test"),
    /VITE_API_ORIGIN is required/,
  );
});

test("rejects API URLs with a path", () => {
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test/v1",
        "https://uploads.example.test",
        "https://images.example.test",
      ),
    /origin without a path/,
  );
});

test("requires valid HTTPS upload origins", () => {
  assert.throws(
    () => createHeaders("https://api.example.test", undefined, "https://images.example.test"),
    /VITE_UPLOAD_ORIGINS is required/,
  );
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "https://uploads.example.test/path",
        "https://images.example.test",
      ),
    /HTTPS origins without paths/,
  );
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "http://uploads.example.test",
        "https://images.example.test",
      ),
    /HTTPS origins without paths/,
  );
  assert.throws(
    () => createHeaders("https://api.example.test", "https://uploads.example.test", undefined),
    /VITE_IMAGE_ORIGINS is required/,
  );
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "https://uploads.example.test",
        "http://images.example.test",
      ),
    /VITE_IMAGE_ORIGINS must contain HTTPS origins/,
  );
});

test("rejects wildcard hosts in image origins", () => {
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "https://uploads.example.test",
        "https://*.example.test",
      ),
    /VITE_IMAGE_ORIGINS must not contain wildcard hosts/,
  );
  assert.throws(
    () =>
      createHeaders(
        "https://api.example.test",
        "https://uploads.example.test",
        "https://images.example.test,https://cdn*.example.test",
      ),
    /VITE_IMAGE_ORIGINS must not contain wildcard hosts/,
  );
});
