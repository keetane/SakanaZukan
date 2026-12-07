import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:4173/ocean/",
    channel: "chrome",
    headless: true,
    viewport: { width: 1365, height: 1000 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  reporter: [["list"], ["html", { open: "never" }]],
  webServer: [
    {
      command: "node scripts/serve.mjs",
      url: "http://127.0.0.1:4173/ocean/",
      reuseExistingServer: !process.env.CI,
      timeout: 15000,
    },
    {
      command: "npm run dev -- --port 5174 --strictPort",
      url: "http://127.0.0.1:5174",
      reuseExistingServer: !process.env.CI,
      timeout: 15000,
    },
  ],
});
