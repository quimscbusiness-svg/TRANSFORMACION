import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'list' : [['list']],
  use: { baseURL: 'http://localhost:4173', serviceWorkers: 'allow', locale: 'es-ES', timezoneId: 'Europe/Madrid' },
  webServer: { command: 'npm run serve', url: 'http://localhost:4173/index.html', reuseExistingServer: !process.env.CI, timeout: 30_000 },
  projects: [
    { name: 'iPhone', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, colorScheme: 'dark' } },
    { name: 'Android', use: { browserName: 'chromium', viewport: { width: 412, height: 915 }, colorScheme: 'light' } }
  ]
});
