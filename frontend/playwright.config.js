import { defineConfig } from 'playwright/test'

const baseURL = 'http://127.0.0.1:5186'

export default defineConfig({
  testDir: './tests/ui',
  retries: 0,
  workers: 1,
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  use: {
    baseURL,
    browserName: 'chromium',
    serviceWorkers: 'block',
    screenshot: 'on',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5186 --strictPort',
    url: baseURL,
    env: { VITE_API_URL: '' },
  },
})
