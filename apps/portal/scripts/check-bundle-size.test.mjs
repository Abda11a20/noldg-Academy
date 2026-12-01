import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateBundleBudgets,
  MAX_INITIAL_GROWTH_GZIP_BYTES,
  MAX_INITIAL_GZIP_BYTES,
  MAX_LAZY_ROUTE_GZIP_BYTES,
} from "./check-bundle-size.mjs";

function createManifest(extra = {}) {
  return {
    "index.html": { file: "assets/index-aaa.js", imports: [] },
    "src/startPortal.tsx": { file: "assets/startPortal-bbb.js", imports: [] },
    "src/app/layouts/AuthLayout.tsx": { file: "assets/AuthLayout-ccc.js", imports: [] },
    "src/features/auth/pages/LoginPage.tsx": { file: "assets/LoginPage-ddd.js", imports: [] },
    "src/app/student-routes.tsx": {
      file: "assets/student-routes-eee.js",
      isDynamicEntry: true,
      imports: [],
    },
    "src/features/finance/pages/FinanceDashboardPage.tsx": {
      file: "assets/FinanceDashboardPage-fff.js",
      isDynamicEntry: true,
      imports: [],
    },
    ...extra,
  };
}

function sizeMap(overrides = {}) {
  const defaults = {
    "assets/index-aaa.js": 2_000,
    "assets/startPortal-bbb.js": 170_000,
    "assets/AuthLayout-ccc.js": 5_000,
    "assets/LoginPage-ddd.js": 13_000,
    "assets/student-routes-eee.js": 4_000,
    "assets/FinanceDashboardPage-fff.js": 12_000,
    ...overrides,
  };
  return (file) => defaults[file] ?? 0;
}

test("passes when initial route, growth guard, lazy routes, and login exclusions are within budget", () => {
  assert.equal(MAX_INITIAL_GZIP_BYTES, 200_000);
  assert.equal(MAX_INITIAL_GROWTH_GZIP_BYTES, 1_000);
  assert.equal(MAX_LAZY_ROUTE_GZIP_BYTES, 80_000);

  const result = evaluateBundleBudgets({
    manifest: createManifest(),
    initialRouteBaselineGzipBytes: 190_000,
    sizeOf: sizeMap(),
  });
  assert.equal(result.initialGzipBytes, 190_000);
  assert.deepEqual(result.violations, []);
});

test("fails when initial route exceeds 200 kB gzip or grows by more than 1 kB over baseline", () => {
  const overBudget = evaluateBundleBudgets({
    manifest: createManifest(),
    initialRouteBaselineGzipBytes: 200_000,
    sizeOf: sizeMap({ "assets/startPortal-bbb.js": 181_000 }),
  });
  assert.ok(overBudget.violations.some((item) => item.includes("exceeds 200 kB gzip")));

  const overGrowth = evaluateBundleBudgets({
    manifest: createManifest(),
    initialRouteBaselineGzipBytes: 188_999,
    sizeOf: sizeMap(),
  });
  assert.ok(overGrowth.violations.some((item) => item.includes("grew by more than 1 kB gzip")));
});

test("fails when /login pulls in a role subtree or deferred namespace loader, or a lazy route exceeds 80 kB", () => {
  const leakedRoleSubtree = evaluateBundleBudgets({
    manifest: createManifest({
      "src/features/auth/pages/LoginPage.tsx": {
        file: "assets/LoginPage-ddd.js",
        imports: ["src/app/student-routes.tsx"],
      },
    }),
    initialRouteBaselineGzipBytes: 194_000,
    sizeOf: sizeMap(),
  });
  assert.ok(
    leakedRoleSubtree.violations.some((item) => item.includes("src/app/student-routes.tsx")),
  );

  const oversizedLazy = evaluateBundleBudgets({
    manifest: createManifest(),
    initialRouteBaselineGzipBytes: 190_000,
    sizeOf: sizeMap({ "assets/FinanceDashboardPage-fff.js": 80_001 }),
  });
  assert.ok(oversizedLazy.violations.some((item) => item.includes("exceeds 80 kB gzip")));

  const leakedSentry = evaluateBundleBudgets({
    manifest: createManifest({
      "src/shared/observability/sentry-client.ts": {
        file: "assets/sentry-client-ggg.js",
        isDynamicEntry: true,
        imports: [],
      },
      "src/startPortal.tsx": {
        file: "assets/startPortal-bbb.js",
        imports: ["src/shared/observability/sentry-client.ts"],
      },
    }),
    initialRouteBaselineGzipBytes: 190_000,
    sizeOf: sizeMap({ "assets/sentry-client-ggg.js": 200 }),
  });
  assert.ok(
    leakedSentry.violations.some((item) =>
      item.includes("src/shared/observability/sentry-client.ts"),
    ),
  );
});
