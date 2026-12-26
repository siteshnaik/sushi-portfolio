import { defineConfig } from '@playwright/test';

// Tests the built site. Run through `npm run check`, which builds first and picks a free port.
const port = process.env.CHECK_PORT ?? '4173';
const app = process.env.CHECK_APP;
// Firefox is the target browser. CHECK_BROWSER=chromium is for machines that cannot install it.
const chromium = process.env.CHECK_BROWSER === 'chromium';
const url = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  outputDir: `test-results/${app ?? 'site'}`, // two runs may overlap, and each clears its own
  timeout: 60_000,
  expect: { timeout: 20_000 }, // CPU-drawn WebGL can take over 5 s to show its first frame
  fullyParallel: true, // also split tests within one file
  workers: 2, // software WebGL is CPU-heavy; more workers makes timings unreliable
  reporter: 'list',
  use: {
    browserName: chromium ? 'chromium' : 'firefox',
    launchOptions: { executablePath: chromium ? '/opt/pw-browsers/chromium' : undefined },
    baseURL: url,
    viewport: { width: 1280, height: 720 },
  },
  webServer: {
    // --bypass-lock: a preview for the user may be running on another port
    command: `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${port} --strictPort --bypass-lock --outDir ${app ? `dist-apps/${app}` : 'dist'}`,
    url: app ? `${url}/projects/${app}/index.html` : url, // an app built alone has no start page
    reuseExistingServer: false, // a server left by another run may be about to stop
  },
});
