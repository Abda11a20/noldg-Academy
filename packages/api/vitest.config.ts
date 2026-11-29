import { defineConfig } from "vitest/config";
import { vitestPreset } from "@noldg/config/vitest";

export default defineConfig({
  test: {
    ...vitestPreset,
    environment: "node",
    include: ["src/**/*.test.ts"],
    exclude: ["**/referencebackend/**", "**/node_modules/**", "**/dist/**"],
    setupFiles: ["./test/setup.ts", "./test/console-guard.ts"],
    coverage: {
      ...vitestPreset.coverage,
      thresholds: { statements: 93.95, branches: 83.3, functions: 99.1, lines: 96.15 },
    },
  },
});
