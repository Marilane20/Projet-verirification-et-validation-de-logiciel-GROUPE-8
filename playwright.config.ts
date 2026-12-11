
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120000,

expect: {
  timeout: 15000,
},

  // Éviter les interférences entre les tests
  // qui partagent la même base MongoDB.
  workers: 1,
  fullyParallel: false,
  retries: 0,

  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
});
