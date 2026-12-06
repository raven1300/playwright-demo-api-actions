import { test as setup, expect } from '@playwright/test';
import { API_URL, AUTH_FILE, USERS, WEB_URL } from '../support/settings';

// Runs once before all other tests (see "setup" in playwright.config.ts).

// A safety net for local runs only: tests do not rely on it, because each test
// creates its own data and deletes it afterwards (see the cleanup fixture).
setup('reset test data', async ({ request }) => {
  const res = await request.post(`${API_URL}/test/reset`);
  expect(res.status(), 'Reset failed: is the API running with TEST_MODE=true?').toBe(204);
});

// Log in through the API once per role and save the browser state,
// so UI tests start already logged in instead of using the login screen every time.
for (const role of ['user', 'admin'] as const) {
  setup(`save login state for ${role}`, async ({ page, request }) => {
    const res = await request.post(`${API_URL}/login`, { data: USERS[role] });
    expect(res.status()).toBe(200);
    const session = await res.json();

    await page.goto(WEB_URL);
    await page.evaluate((s) => localStorage.setItem('session', JSON.stringify(s)), session);
    await page.context().storageState({ path: AUTH_FILE[role] });
  });
}
