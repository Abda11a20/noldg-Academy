import { defineConfig, devices } from "@playwright/test";

const DEMO_E2E_BASE_URL = "http://127.0.0.1:4175";

export default defineConfig({
  testDir: "./e2e-demo",
  testIgnore: ["**/referencebackend/**", "**/node_modules/**"],
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["json", { outputFile: "test-results/e2e-demo-results.json" }]],
  use: {
    baseURL: process.env.PORTAL_DEMO_E2E_BASE_URL ?? DEMO_E2E_BASE_URL,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
});
