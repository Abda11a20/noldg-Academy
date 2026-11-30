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
      thresholds: { statements: 94.6, branches: 84.1, functions: 99.25, lines: 96.75 },
    },
  },
});
