// One screenshot per biome with the modern renderer (the screen with the most water where possible).
import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from './lib.mjs';
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(url + '?manual');
await page.waitForFunction(() => window.HH && HH.booted);
await page.evaluate(() => { HH.quickStart(); HH.runFrames(5); });
const picks = await page.evaluate(() => {
  const G = HH.game, M = G.Q.macro, best = {};
  for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) {
    const sc = G.ow.get(sx, sy); if (!sc) continue;
    const w = sc.rows.join('').split('').filter(c => c === 'W').length;
    if (!best[sc.biome] || w > best[sc.biome].w) best[sc.biome] = { sx, sy, w };
  }
  return best;
});
const r = await page.evaluate(() => { const c = document.getElementById('hd').getBoundingClientRect(); return { x: c.left, y: c.top, width: c.width, height: c.height }; });
for (const [biome, s] of Object.entries(picks)) {
  await page.evaluate(([sx, sy]) => { const G = HH.game; G.sx = sx; G.sy = sy; G.enterRoom(G.makeRoom(sx, sy)); G.ents = []; HH.runFrames(3); }, [s.sx, s.sy]);
  await page.screenshot({ path: path.join(root, 'tests', 'out', `hdbiome-${biome}.png`), clip: r });
  console.log(`  ${biome} at ${s.sx},${s.sy} water ${s.w}`);
}
if (errors.length) console.log('ERRORS: ' + errors.join(' | '));
await b.close();
