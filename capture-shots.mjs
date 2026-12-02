// Capture LETTERFALL's staged screenshots with headless Chromium.
// Serves game/ on a local port, opens each ?shot=N scene from shots.json,
// waits for window.__shotReady, and saves a 1280x720 JPEG per scene.
// Fails loudly on any page error or console error.
import { chromium } from '/home/hatch/workspace/tools/shot/node_modules/playwright-core/index.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv[2] ?? 8901);
const outDir = join(here, 'screenshots');
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: here, stdio: 'pipe' });
let serverLog = '';
server.stdout.on('data', (chunk) => { serverLog += chunk; });
server.stderr.on('data', (chunk) => { serverLog += chunk; });

async function waitForServer() {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/index.html`);
      if (response.ok) return;
    } catch { /* not up yet */ }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`server did not come up on port ${port}: ${serverLog}`);
}

function fail(message) {
  server.kill();
  console.error(`capture-shots: ${message}`);
  process.exit(1);
}

try {
  await waitForServer();
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
    args: ['--no-sandbox', '--disable-gpu', '--force-device-scale-factor=1'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const problems = [];
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console error: ${message.text()}`);
  });
  page.on('requestfailed', (request) => problems.push(`request failed: ${request.url()} ${request.failure()?.errorText}`));

  for (const shot of shots) {
    problems.length = 0;
    await page.goto(`http://127.0.0.1:${port}/${shot.query}`, { waitUntil: 'load' });
    try {
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
    } catch {
      fail(`shot ${shot.name}: __shotReady never became true`);
    }
    await page.waitForTimeout(150);
    if (problems.length > 0) fail(`shot ${shot.name}: ${problems.join(' | ')}`);
    const path = join(outDir, shot.name);
    await page.screenshot({ path, type: 'jpeg', quality: 82 });
    console.log(`captured ${shot.name} (${shot.query})`);
  }
  await browser.close();
  server.kill();
  console.log('capture-shots: all shots captured with zero page/console errors');
} catch (error) {
  fail(error.message);
}
