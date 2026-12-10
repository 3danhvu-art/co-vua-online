import type { Page } from '@playwright/test';

export const authOrigin = 'https://weirdchess-e2e.example.test';

export async function signInTestProfile(page: Page) {
  await page.route(`${authOrigin}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/rest/v1/profiles') {
      await route.fulfill({ json: [{ display_name: 'Test Player', rating: 1200 }] });
    } else if (path === '/rest/v1/learning_progress') {
      await route.fulfill({ json: [] });
    } else {
      await route.fulfill({ status: 404, json: {} });
    }
  });
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({
      access_token: 'test-access-token',
      refresh_token: 'test-refresh-token',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: 'e2e-player', email: 'player@example.test' },
    }));
  }, `sb-${new URL(authOrigin).hostname.split('.')[0]}-auth-token`);
}
