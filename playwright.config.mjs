import { defineConfig, devices } from '@playwright/test';

const executablePath = process.env.CLAIMHER_CHROMIUM;
export default defineConfig({
  testDir: './test',
  testMatch: '*.spec.mjs',
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 950 },
    userAgent: undefined,
    baseURL: 'http://127.0.0.1:4177',
    launchOptions: { executablePath, args: ['--disable-gpu'] },
  },
  webServer: {
    command: 'node test/serve-dist.mjs',
    url: 'http://127.0.0.1:4177/claimher-seat/',
  },
});
