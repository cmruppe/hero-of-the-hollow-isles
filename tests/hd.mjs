// Modern renderer checks on the shipped page (modern is the default): WebGL active on phone and
// desktop, no console errors, and screenshots of the title, overworld, a sword swing, a cave, vault
// rooms (entry, a boss room, a cellar), the inventory and options, plus the classic toggle.
// Also measures the frame time of the real loop at 4x CPU throttle on a phone-sized page.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from '../tools/build.mjs';
import { root } from './lib.mjs';

const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
build();
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
const devices = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  land: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};
const only = process.env.HD_ONLY;
let failures = 0;
const fail = (m) => { failures++; console.log('  FAIL ' + m); };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const [name, dev] of Object.entries(devices)) {
    if (only && only !== name) continue;
    const ctx = await browser.newContext(dev);
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual');
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = (label) => page.screenshot({ path: path.join(outDir, `hd-${name}-${label}.png`) });
    const run = (n, pad) => page.evaluate(([n, pad]) => HH.runFrames(n, pad), [n, pad || null]);
    await run(40);
    await shot('title');
    await page.evaluate(() => HH.quickStart());
    await run(30);
    const st = await page.evaluate(() => ({ ok: HH.hd.ok, active: HH.hd.active, R: HH.gfx.R, w: HH.hdgl.w, h: HH.hdgl.h }));
    console.log(`  ${name}: modern ok=${st.ok} active=${st.active} 2D x${st.R} target ${st.w}x${st.h}`);
    if (!st.ok || !st.active || st.R !== 4) fail(`${name}: modern renderer not active`);
    await shot('start');
    if (name !== 'desktop') { if (errors.length) fail(`${name}: console: ` + errors.join(' | ')); await ctx.close(); continue; }
    await page.evaluate(() => {
      const G = HH.game, p = G.player;
      for (const [t, v, dx, dy] of [['crab', 0, 40, 0], ['tusk', 1, -40, 16], ['spid', 0, 24, 40], ['seed', 1, -24, -32]]) {
        const e = new HH.Enemy(t, v, Math.max(16, Math.min(208, p.x + dx)), Math.max(16, Math.min(128, p.y + dy))); e.spawnT = 0; G.spawn(e);
      }
      G.spawn(new HH.Pickup(p.x + 20, p.y - 24, 'shell')); G.spawn(new HH.Pickup(p.x - 20, p.y - 24, 'key'));
      p.dir = 'right';
    });
    await run(6);
    await run(1, { A: true }); await run(3);
    await shot('swing');
    // a cave
    await page.evaluate(() => { const G = HH.game; const ref = Object.keys(G.Q.caves).find(k => G.Q.caves[k].type === 'shop') || Object.keys(G.Q.caves)[0]; G.openCave(G.caveDef(ref), { sx: G.sx, sy: G.sy, x: 120, y: 96 }); });
    await run(20);
    await shot('cave');
    // vaults: entry rooms of 1 and 6, a boss room, a cellar
    for (const n of [1, 6]) {
      await page.evaluate((n) => { const G = HH.game; G.cave = null; HH.dungeon.open(n, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); }, n);
      await run(20);
      await shot('vault' + n);
    }
    await page.evaluate(() => {
      const G = HH.game, v = G.vault, def = v.def;
      const k = Object.keys(def.rooms).find(k => def.rooms[k].boss);
      const [x, y] = k.split(',').map(Number);
      G.sx = x; G.sy = y; G.enterRoom(HH.dungeon.makeRoom(v.n, x, y));
      G.player.x = 120; G.player.y = 128;
    });
    await run(60);
    await shot('boss');
    await page.evaluate(() => { const G = HH.game, def = G.vault.def, id = def.cellars && Object.keys(def.cellars)[0]; if (id) HH.dungeon.openCellar(id, { x: G.sx, y: G.sy, tx: 7, ty: 5 }); });
    await run(20);
    await shot('cellar');
    // menus
    await page.evaluate(() => HH.setState('menu'));
    await run(4);
    await shot('inventory');
    await page.evaluate(() => HH.setState('options', 'files'));
    await run(4);
    await shot('options');
    // classic toggle
    await page.evaluate(() => { HH.options.gfx = 'classic'; HH.applyOptions(); HH.setState('title'); });
    await run(3);
    const cl = await page.evaluate(() => ({ R: HH.gfx.R, active: HH.hd.active }));
    if (cl.R !== 1 || cl.active) fail(`${name}: classic toggle did not restore pixel mode`);
    await page.evaluate(() => { HH.options.gfx = 'modern'; HH.applyOptions(); });
    await run(2);
    if (errors.length) fail(`${name}: console: ` + errors.join(' | '));
    await ctx.close();
  }
  if (!only) {
    const ctx = await browser.newContext(devices.phone);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url);
    await page.waitForFunction(() => window.HH && HH.booted);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => HH.quickStart());
    await page.waitForTimeout(1500);
    await page.evaluate(() => { HH.input.forced = null; HH.perf.avg = 0; HH.perf.upd = 0; HH.perf.ren = 0; });
    const dirs = ['right', 'down', 'left', 'up'];
    for (let i = 0; i < 8; i++) { await page.evaluate((d) => { HH.input.forced = { [d]: true, A: (HH.frame >> 3) % 2 === 0 }; }, dirs[i % 4]); await page.waitForTimeout(500); }
    const perf = await page.evaluate(() => ({ avg: HH.perf.avg, ren: HH.perf.ren, fps: HH.perf.fps, active: HH.hd.active }));
    console.log(`  modern frame (4x throttle, CPU side, software GL): ${perf.avg.toFixed(2)} ms (render ${perf.ren.toFixed(2)}), active ${perf.active}`);
    // software WebGL in headless Chrome is far slower than a phone GPU; this only guards against regressions
    if (perf.avg >= 14) fail('modern frame ' + perf.avg.toFixed(2) + ' ms >= 14 ms (software GL, 4x throttle)');
    if (errors.length) fail('perf run errors: ' + errors.join(' | '));
    await ctx.close();
  }
  if (!only) {
    // a room picture with a hole in it (Edge on the Xbox One left a corner of one empty) is painted
    // again on the other kind of canvas, or, when that has a hole too, filled in
    const page = await browser.newPage();
    await page.goto(url + '?manual&gfx=modern');
    await page.waitForFunction(() => window.HH && HH.booted);
    const r = await page.evaluate(() => {
      const out = [], P = HH.hdpaint, od = P.dungeon, G = HH.game, D = HH.dungeon;
      for (const times of [1, 2]) {
        HH.quickStart(); G.hurtPlayer = () => {}; HH.hd.holeLog.found = HH.hd.holeLog.repainted = HH.hd.holeLog.filled = 0; P.gpuCanvas = false;
        let left = times;
        P.dungeon = function () {
          const d = od.apply(this, arguments);
          if (left-- > 0) { const g = d.canvas.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(1024, 0); g.lineTo(1024, 124); g.lineTo(884, 124); g.closePath(); g.fill(); g.restore(); }
          return d;
        };
        D.open(1 + times, { sx: 7, sy: 7, x: 120, y: 120 }); HH.render();
        P.dungeon = od;
        const L = HH.hd.holeLog;
        out.push({ found: L.found, repainted: L.repainted, filled: L.filled, gpu: !!P.gpuCanvas });
        P.gpuCanvas = false;
      }
      return out;
    });
    if (r[0].found !== 1 || r[0].repainted !== 1 || !r[0].gpu) fail('a room picture with a hole is painted again: ' + JSON.stringify(r[0]));
    if (r[1].found !== 1 || r[1].filled !== 1 || r[1].gpu) fail('a hole left after the repaint is filled in: ' + JSON.stringify(r[1]));
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? `hd tests: ${failures} failed` : 'hd tests: all passed');
process.exit(failures ? 1 : 0);
