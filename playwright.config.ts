import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

if (existsSync('.env')) {
  process.loadEnvFile();
}

const apiUrl = 'http://127.0.0.1:4100';
const appUrl = 'http://127.0.0.1:3100';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: appUrl,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node server/app.ts',
      url: `${apiUrl}/me`,
      name: 'API',
      timeout: 120 * 1000,
      reuseExistingServer: !process.env.CI,
      env: {
        ...process.env,
        PORT: '4100',
        CORS_ORIGIN: appUrl,
        COOKIE_SECURE: 'false',
        JWT_SECRET: process.env.JWT_SECRET ?? 'secret_jwt_secret',
      },
    },
    {
      command: 'npx next start --port 3100',
      url: appUrl,
      name: 'App',
      timeout: 120 * 1000,
      reuseExistingServer: !process.env.CI,
      env: {
        ...process.env,
        NEXT_PUBLIC_API_URL: apiUrl,
      },
    },
  ],
});
