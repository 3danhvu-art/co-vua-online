import { defineConfig } from '@playwright/test';
import base from './playwright.config';
import { authOrigin } from './e2e/auth';

export default defineConfig({
  ...base,
  testDir: './e2e-online',
  workers: 1,
  use: { ...base.use, baseURL: 'http://localhost:5191' },
  webServer: {
    command: 'npm run dev -- --port 5191 --strictPort',
    url: 'http://localhost:5191',
    env: {
      VITE_SUPABASE_URL: authOrigin,
      VITE_SUPABASE_PUBLISHABLE_KEY: 'e2e-publishable-key',
      VITE_SERVER_URL: 'http://127.0.0.1:5192',
    },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
