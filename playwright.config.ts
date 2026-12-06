import { defineConfig, devices } from '@playwright/test';
import { API_URL, AUTH_FILE, WEB_URL } from './tests/support/settings';

const isCI = !!process.env.CI;

export default defineConfig({
  fullyParallel: true, // every test is independent, so all of them can run in parallel
  forbidOnly: isCI, // a forgotten test.only fails the CI run
  retries: isCI ? 1 : 0,
  // Locally: an HTML report. In CI: each job (and shard) writes a "blob" report, and a final
  // job merges them into one HTML report. "github" adds failure notes to the pull request.
  reporter: isCI ? [['blob'], ['github'], ['list']] : [['html', { open: 'never' }], ['list']],

  use: {
    trace: 'on-first-retry', // a failed test is retried once with a full trace
    screenshot: 'only-on-failure',
  },

  // Playwright starts the API (in test mode) and the frontend itself.
  webServer: [
    { command: 'npm run server:test', url: `${API_URL}/health`, reuseExistingServer: !isCI },
    { command: 'npm run web', url: WEB_URL, reuseExistingServer: !isCI },
  ],

  projects: [
    // Resets the data and saves the logins. Everything else waits for it.
    { name: 'setup', testDir: './tests/setup', testMatch: /.*\.setup\.ts/ },

    // API tests need no browser, so they run once, not once per browser.
    { name: 'api', testDir: './tests/api', use: { baseURL: API_URL }, dependencies: ['setup'] },

    // UI tests (including the mocked ones) start logged in as the normal user.
    {
      name: 'chromium',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'], baseURL: WEB_URL, storageState: AUTH_FILE.user },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      testDir: './tests/ui',
      use: { ...devices['Desktop Firefox'], baseURL: WEB_URL, storageState: AUTH_FILE.user },
      dependencies: ['setup'],
    },
  ],
});
