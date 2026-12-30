import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3217';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run db:deploy && npm run db:seed && npm run start -- --hostname 127.0.0.1 --port 3217',
    env: {
      DATABASE_URL: `file:./.next/e2e-${Date.now()}.db`,
      REMINDER_SCAN_INTERVAL_MS: '0',
      VAPID_PRIVATE_KEY: '',
      CRON_SECRET: '',
    },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
