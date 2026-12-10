import { defineConfig, devices } from "@playwright/test";

// Bout en bout : la vraie API (json-server) et le vrai serveur Vite.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://localhost:5173", trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: [
    { command: "npm run api", port: 3001, reuseExistingServer: true },
    { command: "npm run dev", port: 5173, reuseExistingServer: true },
  ],
});
