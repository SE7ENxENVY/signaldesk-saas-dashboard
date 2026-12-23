import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";
const installedChrome = process.env.PLAYWRIGHT_CHROME_PATH ||
  (existsSync("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe") ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : undefined);
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45000,
  fullyParallel: true,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], launchOptions: installedChrome ? { executablePath: installedChrome } : {} } }],
  webServer: {
    command: "pnpm start", url: "http://127.0.0.1:3100",
    reuseExistingServer: false, timeout: 60000,
    env: { PORT: "3100", DATABASE_PATH: ".data/e2e.sqlite" },
  },
});
