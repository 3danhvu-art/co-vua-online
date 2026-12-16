import { defineConfig, devices } from '@playwright/test';
import { authOrigin } from './e2e/auth';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5187',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1280, height: 800 },
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : undefined,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev -- --port 5187 --strictPort',
    url: 'http://localhost:5187',
    env: {
      VITE_SUPABASE_URL: authOrigin,
      VITE_SUPABASE_PUBLISHABLE_KEY: 'e2e-publishable-key',
      VITE_SERVER_URL: 'http://localhost:5187',
      VITE_SUN_MOON_ACCOUNT_EVENT: process.env.VITE_SUN_MOON_ACCOUNT_EVENT ?? 'false',
    },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
