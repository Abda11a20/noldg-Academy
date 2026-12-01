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
      thresholds: { statements: 94.85, branches: 84.4, functions: 99.25, lines: 96.8 },
    },
  },
});
