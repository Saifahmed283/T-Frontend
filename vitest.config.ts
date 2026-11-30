import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    // jsdom setup dominates CI time; a busy runner can exceed the 5s default
    // without indicating a real regression.
    testTimeout: 15_000,
    restoreMocks: true,
    clearMocks: true,
    exclude: ["**/node_modules/**", "**/tests/**", "**/*.spec.ts"],
  },
})
