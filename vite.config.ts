import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import vike from "vike/plugin"
import { fileURLToPath } from "node:url"

export default defineConfig({
  plugins: [react(), vike(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    // Bind every loopback interface, not just the one `localhost` happens to
    // resolve to. On Windows that is often ::1 only, so 127.0.0.1:8443 would
    // otherwise refuse the connection and the dashboard looks unreachable.
    host: true,
    port: 8443,
    strictPort: true,
    proxy: {
      // Same-origin /api in dev keeps the httpOnly session cookie working
      // without CORS. Override the backend with VITE_PROXY_TARGET.
      "/api": {
        target: process.env.VITE_PROXY_TARGET ?? "http://localhost:4000",
        changeOrigin: true,
        // The dashboard's WebSocket shares the /api prefix, so the dev proxy
        // must forward the upgrade handshake as well as normal HTTP requests.
        ws: true,
      },
    },
  },
  preview: {
    port: 8443,
  },
  build: {
    sourcemap: false,
    target: "es2020",
    chunkSizeWarningLimit: 800,
  },
})
