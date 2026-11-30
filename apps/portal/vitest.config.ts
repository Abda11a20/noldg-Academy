import { defineConfig } from "vitest/config";
import { vitestPreset } from "@noldg/config/vitest";

export default defineConfig({
  test: {
    ...vitestPreset,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["**/referencebackend/**", "**/node_modules/**", "**/dist/**"],
    setupFiles: [
      "../../packages/api/test/setup.ts",
      "./test/setup.ts",
      "../../packages/api/test/console-guard.ts",
    ],
    passWithNoTests: true,
    coverage: {
      ...vitestPreset.coverage,
      thresholds: {
        statements: 88.55,
        branches: 75.8,
        functions: 82.4,
        lines: 90.85,
      },
    },
  },
});
