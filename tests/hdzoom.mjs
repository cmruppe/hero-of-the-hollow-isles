// Close-up screenshots of the modern renderer's characters (hero four ways, crabs, swing).
import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from './lib.mjs';
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
await page.goto(url + '?manual');
await page.waitForFunction(() => window.HH && HH.booted);
await page.evaluate(() => HH.quickStart());
const run = (n, pad) => page.evaluate(([n, pad]) => HH.runFrames(n, pad), [n, pad || null]);
await run(20);
const clip = async (name) => {
  const r = await page.evaluate(() => { const c = document.getElementById('hd').getBoundingClientRect(); const p = HH.game.player, s = c.width / 256; return { x: c.left + (p.x - 40) * s, y: c.top + (p.y - 30) * s, width: 96 * s, height: 70 * s }; });
  await page.screenshot({ path: path.join(root, 'tests', 'out', `hdzoom-${name}.png`), clip: r });
};
for (const d of ['down', 'right', 'up', 'left']) { await run(9, { [d]: true }); await run(1); await clip(d); }
await page.evaluate(() => { const G = HH.game, p = G.player; for (const [v, dx, dir] of [[0, 30, 'left'], [1, -34, 'right']]) { const e = new HH.Enemy('crab', v, p.x + dx, p.y + 4); e.spawnT = 0; e.dir = dir; G.spawn(e); } p.dir = 'right'; });
await run(2); await clip('crabs');
await run(1, { A: true }); await run(2); await clip('swing2');
await run(2); await clip('swing4');
await b.close();
