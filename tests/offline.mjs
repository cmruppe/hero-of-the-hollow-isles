// Offline: the game needs nothing from the server once the page has loaded, and with the service
// worker (HTTPS or localhost only) the page itself reopens with the server shut off.
// Served from 127.0.0.1 (a secure context, so the service worker runs), in each graphics mode:
//  1. the only requests ever made are the page and sw.js: no images, sounds, scripts or styles,
//     through the title (and its up-front painting), a new game, play, a vault and a Custom Quest;
//  2. with the server stopped, a reload still boots the game from the saved copy and it plays.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.env.NO_BUILD) execSync('node tools/build.mjs', { cwd: root, stdio: 'inherit' });
const docs = path.join(root, 'docs');
let failed = 0;
const fail = (m) => { failed++; console.log('  FAIL ' + m); };

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  let p = new URL(req.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html';
  const file = path.join(docs, path.basename(p));
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

for (const gfx of ['ultra', 'modern', 'classic']) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 760 } });
  const page = await ctx.newPage();
  const errors = [], asked = new Set();
  page.on('pageerror', e => errors.push(String(e)));
  ctx.on('request', r => { const u = new URL(r.url()); if (u.protocol.startsWith('http')) asked.add(u.pathname); });
  // pick the mode the way a player would have saved it
  await page.goto(url);
  await page.evaluate((gfx) => { localStorage.setItem('hh.options', JSON.stringify({ gfx })); }, gfx);
  await page.goto(url + '?manual');
  await page.waitForFunction(() => window.HH && HH.booted);
  // the title paints everything up front, then lets the player in
  const title = await page.evaluate(() => {
    let n = 0; while (HH.hd && HH.hd.prepStep && !HH.hd.prepStep(50) && n < 400) n++;
    const M = HH.hdmodels, ultra = HH.options.gfx === 'ultra';
    const missing = ultra ? Object.entries(HH.ENEMIES).flatMap(([t, d]) => (d.pal || []).filter(p => !M.ready(t, p)).map(p => t + '/' + p)) : [];
    const flora = HH.hd.wanted() ? Object.keys(HH.hdpaint.BIOMES).filter(b => !HH.hdpaint.S['tree_' + b + '0']) : [];
    return { missing, flora };
  });
  if (title.missing.length) fail(`${gfx}: models not painted up front: ${title.missing.slice(0, 5).join(' ')}`);
  if (title.flora.length) fail(`${gfx}: biomes not painted up front: ${title.flora.join(' ')}`);
  // play: a new game, walk about, a vault, a Custom Quest
  await page.evaluate(() => {
    HH.quickStart(); HH.runFrames(120, { right: true }); HH.runFrames(60, { down: true, A: true });
    const [sx, sy] = HH.game.Q.dungeons[1]; HH.game.teleport(sx, sy);
    const door = HH.game.ow.get(sx, sy).info.doors.find(d => d.kind === 'dungeon');
    HH.game.player.x = door.x * 16 + 4; HH.game.player.y = (door.y + 1) * 16; HH.game.player.dir = 'up'; HH.game.ents = [];
    HH.runFrames(30, { up: true }); HH.runFrames(60);
    if (!HH.custom.generate('CQ11311107-TIDE42').Q) throw new Error('custom quest');
    HH.render();
  });
  await page.waitForTimeout(500);
  const extra = [...asked].filter(p => p !== '/' && p !== '/index.html' && p !== '/sw.js');
  if (extra.length) fail(`${gfx}: the game asked the server for more than the page: ${extra.join(' ')}`);
  // the service worker keeps a copy; then the server goes away
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  if (!sw) fail(`${gfx}: no service worker`);
  await page.evaluate(async () => { const c = await caches.open('hollow-isles'); return !!(await c.match('./index.html')); }).then(ok => { if (!ok) fail(`${gfx}: page not saved for offline`); });
  await ctx.setOffline(true);
  await page.reload();
  const back = await page.waitForFunction(() => window.HH && HH.booted, null, { timeout: 30000 }).then(() => true, () => false);
  if (!back) fail(`${gfx}: the game did not reopen offline`);
  else {
    const played = await page.evaluate(() => { HH.quickStart(); HH.runFrames(60, { left: true }); return HH.stateName === 'play' && !!HH.game.player && !!HH.game.area; });
    if (!played) fail(`${gfx}: offline reload does not play`);
  }
  if (errors.length) fail(`${gfx}: page errors: ${errors.slice(0, 3).join(' | ')}`);
  console.log(`  ${gfx}: requests ${[...asked].join(' ')}; offline reload ${back ? 'ok' : 'FAILED'}`);
  await ctx.close();
}
await browser.close();
server.close();
console.log(failed ? `offline tests: ${failed} failed` : 'offline tests: all passed');
process.exit(failed ? 1 : 0);
