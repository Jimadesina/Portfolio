// Cross-browser and cross-device tests of the built site (_site/). Run: npm run build:site && npm test
// The three engines cover every mainstream browser: Chromium (Chrome, Edge, Samsung Internet, Opera),
// Firefox, and WebKit (Safari on Mac, and every browser on iPhone and iPad).
// First time on a machine: npx playwright install chromium firefox webkit
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  projects: [
    { name: "desktop-chrome",  use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } } },
    { name: "desktop-safari",  use: { ...devices["Desktop Safari"], viewport: { width: 1280, height: 800 } } },
    { name: "tablet-ipad",     use: { ...devices["iPad (gen 7)"] } },
    { name: "phone-android",   use: { ...devices["Pixel 7"] } },
    { name: "phone-iphone",    use: { ...devices["iPhone 14"] } },
    { name: "phone-small",     use: { ...devices["iPhone SE"] } }
  ],
  webServer: {
    command: "node tests/serve.mjs",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI
  }
});
