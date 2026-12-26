import { defineConfig } from '@playwright/test';

// Tests the built site, so run `npm run build` first.
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  workers: 2, // software WebGL is CPU-heavy; more workers makes timings unreliable
  reporter: 'list',
  use: { browserName: 'firefox', baseURL: 'http://localhost:4173', viewport: { width: 1280, height: 720 } },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
