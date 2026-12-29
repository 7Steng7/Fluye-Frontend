import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig(({ mode }) => ({
  // The demo works in any folder of any static hosting.
  base: mode === "demo" ? "./" : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // The demo replaces the two files that talk to the backend, so their code is not even included.
      ...(mode === "demo" && {
        "@/shared/api": path("./src/demo/api.ts"),
        "@/features/practice/voiceClient": path("./src/demo/voiceClient.ts"),
      }),
      "@": path("./src"),
    },
  },
  // Same address as the backend: only this computer can open it.
  server: { host: "127.0.0.1", port: mode === "demo" ? 5174 : 5173, strictPort: true, proxy: mode === "demo" ? undefined : { "/api": "http://127.0.0.1:8000" } },
  // The security policy only allows files, not data: addresses.
  build: { assetsInlineLimit: 0, outDir: mode === "demo" ? "dist-demo" : "dist" },
  test: { environment: "jsdom", setupFiles: "./tests/setup.ts" },
}));
