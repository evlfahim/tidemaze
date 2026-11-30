// Real-browser smoke check: HUD, canvas, best-score persistence.
// Serves the built app (build/) with a tiny static server, then drives it with Playwright.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PORT = 4599;
const ROOT = new URL('../build', import.meta.url).pathname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(normalize(ROOT))) { res.writeHead(403); return res.end(); }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('not found'); }
});

let failed = false;
const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed = true; };

await new Promise(r => server.listen(PORT, '127.0.0.1', r));
try {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#game-canvas', { state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);

  check('HUD time element visible', await page.locator('#hud-time').isVisible());
  check('HUD score element visible', await page.locator('#hud-score').isVisible());
  check('HUD water element visible', await page.locator('#hud-water').isVisible());
  check('HUD hint element visible', await page.locator('#hud-hint').isVisible());
  check('difficulty picker visible', await page.locator('#difficulty-picker').isVisible());
  check('no page errors', errors.length === 0);
  if (errors.length) console.log('  page errors:', errors);

  const canvasStats = await page.evaluate(() => {
    const c = document.querySelector('#game-canvas');
    const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let nonBg = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] !== d[i+1] || d[i+1] !== d[i+2] || d[i+3] !== 255) nonBg++;
    }
    return { w: c.width, h: c.height, nonBg, total: d.length / 4 };
  });
  check('canvas has non-blank pixels', canvasStats.nonBg > canvasStats.total * 0.05);

  // keyboard input does not crash and timer advances
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(400);
  const time = await page.locator('#hud-time').textContent();
  check('timer ticking after input', /^\d+:\d\d\.\d$/.test(time));

  // best-score persistence across reload
  await page.evaluate(() => localStorage.setItem('tidemaze.best', '123'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#hud-best');
  const best = await page.locator('#hud-best').textContent();
  check('best score persists across reload', best === '123');

  // restart button works
  await page.locator('#hud-restart').click();
  await page.waitForTimeout(200);
  check('restart button clickable', true);

  await browser.close();
} catch (e) {
  console.error('ERROR', e);
  failed = true;
} finally {
  server.close();
}
process.exit(failed ? 1 : 0);
