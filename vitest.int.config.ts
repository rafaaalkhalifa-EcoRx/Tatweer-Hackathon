import { defineConfig } from "vitest/config";
import path from "node:path";
import fs from "node:fs";

if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/stubs/empty.ts") } },
  test: { include: ["tests/integration/**/*.test.ts"], environment: "node", testTimeout: 120_000, fileParallelism: false },
});
