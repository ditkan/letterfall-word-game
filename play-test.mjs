// Headless play-test for LETTERFALL: drives the real game in a real
// browser through real keyboard and mouse input, and checks the whole loop
// runs — title, start, keyboard steering, mouse steering, word completion,
// level advance, pause, game over, restart — with zero page/console errors.
import { chromium } from '/home/hatch/workspace/tools/shot/node_modules/playwright-core/index.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv[2] ?? 8902);
const results = [];
function note(line) {
  results.push(line);
  console.log(line);
}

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
  throw new Error(`server did not come up: ${serverLog}`);
}

function fail(message) {
  server.kill();
  console.error(`play-test FAILED: ${message}`);
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
  page.on('requestfailed', (request) => problems.push(`request failed: ${request.url()}`));

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
  await sleep(600);
  const game = () => page.evaluate(() => {
    const g = window.__letterfall;
    const s = g.state;
    const needed = g.letters.letters
      .filter((l) => l.active && l.kind === 'needed')
      .sort((a, b) => b.y - a.y)[0];
    const threats = g.letters.letters
      .filter((l) => l.active && (l.kind === 'decoy' || l.kind === 'bomb'))
      .map((l) => ({ x: l.x, y: l.y, vy: l.vy }));
    return {
      screen: s.screen, score: s.score, hearts: s.hearts, level: s.level,
      combo: s.combo, bestCombo: s.bestCombo, wordsDone: s.wordsDone,
      word: s.word, clue: s.clue, filled: s.filled, basketX: s.basketX,
      needed: needed ? { x: needed.x, y: needed.y, vy: needed.vy } : null,
      threats,
    };
  });
  const statusText = () => page.evaluate(() => document.getElementById('status').textContent);

  let state = await game();
  if (state.screen !== 'title') fail(`expected title screen, got ${state.screen}`);
  note(`title screen OK (word ready: ${state.word}, clue: "${state.clue}")`);

  // Start with Space, then steer with the keyboard and confirm the basket moves.
  await page.keyboard.press('Space');
  await sleep(400);
  state = await game();
  if (state.screen !== 'play') fail(`expected play after Space, got ${state.screen}`);
  const beforeX = state.basketX;
  await page.keyboard.down('ArrowRight');
  await sleep(500);
  await page.keyboard.up('ArrowRight');
  state = await game();
  if (!(state.basketX > beforeX + 50)) fail(`keyboard steering did not move basket right (${beforeX} -> ${state.basketX})`);
  note(`keyboard steering OK (basket ${Math.round(beforeX)} -> ${Math.round(state.basketX)})`);

  // Pause and resume.
  await page.keyboard.press('KeyP');
  await sleep(200);
  if (!(await statusText()).startsWith('Paused')) fail(`pause did not announce, status: ${await statusText()}`);
  await page.keyboard.press('KeyP');
  await sleep(200);
  note('pause/resume OK');

  // Mouse-steering autopilot: chase the needed letter, sidestep a threat
  // about to land on the basket. Play until 2 words are done, then stand
  // still so the hearts drain and game over is reached.
  const BASKET_Y = 636;
  const BASKET_W = 124;
  let phase = 'play';
  let lastWords = 0;
  const deadline = Date.now() + 150000;
  let over = false;
  while (Date.now() < deadline) {
    state = await game();
    if (state.screen === 'over') { over = true; break; }
    if (state.wordsDone >= 2 && phase === 'play') {
      phase = 'reckless';
      note(`level advanced: wordsDone=${state.wordsDone}, level=${state.level}, score=${state.score}`);
    }
    if (phase === 'reckless') {
      await sleep(150);
      continue;
    }
    if (state.wordsDone > lastWords) {
      lastWords = state.wordsDone;
      note(`word completed: wordsDone=${state.wordsDone}, level=${state.level}, score=${state.score}, bestCombo=${state.bestCombo}`);
    }
    const centre = state.basketX + BASKET_W / 2;
    let target = 640;
    if (state.needed) {
      const neededTime = (BASKET_Y - state.needed.y) / Math.max(1, state.needed.vy);
      let threat = null;
      let threatTime = Infinity;
      for (const t of state.threats) {
        if (Math.abs(t.x - centre) > BASKET_W / 2 + 20) continue;
        const time = (BASKET_Y - t.y) / Math.max(1, t.vy);
        if (time > 0 && time < threatTime) { threatTime = time; threat = t; }
      }
      if (threat && threatTime < 0.7 && neededTime > 0.5) {
        target = threat.x > centre ? centre - 200 : centre + 200;
      } else if (neededTime <= 1.8) {
        target = state.needed.x;
      } else {
        // Wait in the nearest safe spot instead of under the letter.
        let bestX = null;
        let bestDistance = Infinity;
        for (let x = 70; x <= 1210; x += 70) {
          let safe = true;
          for (const t of state.threats) {
            const time = (BASKET_Y - t.y) / Math.max(1, t.vy);
            if (time > 0 && time < 1.2 && Math.abs(t.x - x) < BASKET_W / 2 + 30) { safe = false; break; }
          }
          if (safe && Math.abs(x - centre) < bestDistance) { bestDistance = Math.abs(x - centre); bestX = x; }
        }
        target = bestX === null ? centre : bestX;
      }
    }
    target = Math.max(70, Math.min(1210, target));
    await page.mouse.move(target, 600);
    await sleep(120);
  }
  state = await game();
  if (!over) fail(`game over not reached within the time limit (screen=${state.screen}, wordsDone=${state.wordsDone}, score=${state.score}, hearts=${state.hearts})`);
  note(`game over reached: score=${state.score}, wordsDone=${state.wordsDone}, level=${state.level}, bestCombo=${state.bestCombo}`);
  if (state.wordsDone < 1) fail('no word was ever completed');
  if (state.level < 2) fail('level never advanced past 1');

  // Restart from game over with Space.
  await page.keyboard.press('Space');
  await sleep(400);
  state = await game();
  if (state.screen !== 'play' || state.score !== 0 || state.hearts !== 3) {
    fail(`restart failed: screen=${state.screen}, score=${state.score}, hearts=${state.hearts}`);
  }
  note('restart OK (fresh game, score 0, 3 hearts)');

  if (problems.length > 0) fail(`errors during play: ${problems.join(' | ')}`);
  await browser.close();
  server.kill();
  console.log('play-test: ALL CHECKS PASSED, zero page/console errors');
} catch (error) {
  fail(error.message);
}
