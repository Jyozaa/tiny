import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  timeout: 90000,
  workers: 1,
  expect: { timeout: 18000 },
  use: { actionTimeout: 10000, baseURL: 'http://127.0.0.1:4318', viewport: { width: 1280, height: 800 } },
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --port 4318 --strictPort', port: 4318 },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium', channel: 'chromium', launchOptions: { args: ['--enable-gpu'] } },
    },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
