import { defineConfig, devices } from '@playwright/test';
const PORT = 4321;
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  // Tests run against the production build (with the Pagefind index), not the dev server.
  webServer: { command: `npx astro preview --port ${PORT} --ignore-lock`, url: `http://localhost:${PORT}${process.env.BASE_PATH ?? '/Portfolio'}/`, reuseExistingServer: !process.env.CI, timeout: 60_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }
  ]
});
