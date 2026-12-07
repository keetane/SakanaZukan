import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    {
      name: "environment-csp",
      // React's development refresh preamble is inline; production stays self-only.
      transformIndexHtml(html) {
        return command === "serve"
          ? html.replace(
              "script-src 'self';",
              "script-src 'self' 'unsafe-inline';",
            )
          : html.replace(
              "connect-src 'self' ws://127.0.0.1:*;",
              "connect-src 'self';",
            );
      },
    },
  ],
  base: "./",
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
        },
      },
    },
  },
}));
