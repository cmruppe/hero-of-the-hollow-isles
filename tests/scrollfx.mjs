// Ultra: weather and air belong to their screen. Takes mid-scroll shots between screens of
// different biomes (the old screen's air leaves with it, the new one's arrives with it), checks
// that each scrolling screen keeps its own particle set, and shoots a cave entrance and interior.
// Screenshots go to tests/out/scrollfx-*.png. Fails on console errors.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from '../tools/build.mjs';
import { root } from './lib.mjs';

const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
if (!process.env.NO_BUILD) build();
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
let failures = 0;
const fail = (m) => { failures++; console.log('  FAIL ' + m); };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + '?manual&gfx=' + (process.env.GFX || 'ultra'));
  await page.waitForFunction(() => window.HH && HH.booted);
  const shot = (label) => page.screenshot({ path: path.join(outDir, `scrollfx-${label}.png`) });
  await page.evaluate(() => { HH.quickStart(); HH.game.hurtPlayer = () => {}; HH.game.noEnemies = true; });
  // find neighbouring screens with different biomes
  const pairs = await page.evaluate(() => {
    const G = HH.game, out = [], want = [['meadow', 'graveyard'], ['forest', 'meadow'], ['summit', 'highland'], ['desert', 'lake'], ['volcano', 'highland'], ['swamp', 'meadow'], ['forest', 'graveyard']];
    for (const [a, b] of want) {
      let hit = null;
      for (let y = 0; y < 8 && !hit; y++) for (let x = 0; x < 16 && !hit; x++) {
        if (G.ow.get(x, y).biome !== a) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = G.ow.get(x + dx, y + dy); if (n && n.biome === b) { hit = [x, y, dx, dy, a, b]; break; } }
      }
      if (hit) out.push(hit);
    }
    return out;
  });
  for (const [x, y, dx, dy, a, b] of pairs.slice(0, 4)) {
    const r = await page.evaluate(([x, y, dx, dy]) => {
      const G = HH.game;
      G.teleport(x, y, 120, 80); G.ents = []; HH.runFrames(150);
      G.player.x = dx > 0 ? 238 : dx < 0 ? 2 : 120; G.player.y = dy > 0 ? 158 : dy < 0 ? 2 : 80;
      G.beginScroll(dx, dy);
      const s = G.scroll; if (!s) return { err: 'no scroll' };
      while (s.t < s.dur * 0.5) HH.runFrames(1);
      HH.render();
      const sets = HH.hdfx._sets ? HH.hdfx._sets() : null;
      return { sets };
    }, [x, y, dx, dy]);
    if (r.err) { fail(r.err); continue; }
    if (r.sets && r.sets.length !== 2) fail(`${a}->${b}: expected 2 screens of air, got ${r.sets.length}`);
    await shot(`${a}-${b}`);
    await page.evaluate(() => { const G = HH.game; while (G.scroll) HH.runFrames(1); HH.runFrames(2); });
    const after = await page.evaluate(() => HH.hdfx._sets ? HH.hdfx._sets() : null);
    if (after && after.length !== 1) fail(`${a}->${b}: after scroll expected 1 screen of air, got ${after.length}`);
    console.log(`  ${a} -> ${b}: ${JSON.stringify(r.sets)}`);
  }
  // cave entrance and interior
  await page.evaluate(() => {
    const G = HH.game, c = G.Q.caves.sword, d = G.ow.get(c.at[0], c.at[1]).info.doors.find(o => o.ref === 'sword');
    G.teleport(c.at[0], c.at[1], d.x * 16, (d.y + 2) * 16); G.ents = []; HH.runFrames(60);
  });
  await shot('cave-door');
  await page.evaluate(() => { const G = HH.game; G.player.dir = 'up'; HH.runFrames(40, { up: true }); HH.runFrames(90); });
  await shot('cave-inside');
  if (errors.length) fail('console: ' + errors.slice(0, 5).join(' | '));
  await ctx.close();
} finally { await browser.close(); }
console.log(failures ? `scrollfx: ${failures} failure(s)` : 'scrollfx: all passed');
process.exit(failures ? 1 : 0);
