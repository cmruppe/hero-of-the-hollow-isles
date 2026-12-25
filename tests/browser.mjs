// Headless browser tests: phone portrait, phone landscape and desktop.
// Fails on any console error; saves screenshots to tests/out/; checks multi-touch and frame budget.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from '../tools/build.mjs';
import { root } from './lib.mjs';

const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
const info = build();
console.log(`build: ${(info.bytes / 1024).toFixed(1)} KB`);
if (info.bytes > 5 * 1024 * 1024) { console.log('FAIL: build over 5 MB'); process.exit(1); }
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;

const devices = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  land: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};

let failures = 0;
const fail = (m) => { failures++; console.log('  FAIL ' + m); };
const scenarioDir = path.join(root, 'tests', 'scenarios');
const scenarios = fs.existsSync(scenarioDir) ? fs.readdirSync(scenarioDir).filter(f => f.endsWith('.mjs')).sort() : [];

const browser = await chromium.launch();
try {
  for (const [name, dev] of Object.entries(devices)) {
    const ctx = await browser.newContext(dev);
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual');
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = async (label) => page.screenshot({ path: path.join(outDir, `${name}-${label}.png`) });
    const run = (n, pad) => page.evaluate(([n, pad]) => HH.runFrames(n, pad), [n, pad || null]);
    await shot('title');
    // base scenario: start, walk, scroll a screen
    await run(12); await run(2, { A: true }); await run(2);
    if (await page.evaluate(() => HH.stateName) !== 'play' && !(await page.evaluate(() => HH.stateName)).startsWith('file')) fail(`${name}: start did not leave title`);
    await shot('files');
    await page.evaluate(() => HH.quickStart());
    await run(2);
    const ctxApi = { page, run, shot, fail, name, dev, url };
    for (const s of scenarios) {
      const mod = await import(pathToFileURL(path.join(scenarioDir, s)).href);
      try { await mod.default(ctxApi); } catch (e) { fail(`${name}/${s}: ${e.message}`); }
    }
    // layout sanity
    const lay = await page.evaluate(() => {
      const r = document.getElementById('screen').getBoundingClientRect();
      return { mode: HH.layout.mode, x: r.left, y: r.top, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, scrollY: window.scrollY,
        ta: getComputedStyle(document.body).touchAction, us: getComputedStyle(document.body).userSelect || getComputedStyle(document.body).webkitUserSelect };
    });
    if (lay.x < -0.5 || lay.y < -0.5 || lay.x + lay.w > lay.vw + 0.5 || lay.y + lay.h > lay.vh + 0.5) fail(`${name}: canvas offscreen ${JSON.stringify(lay)}`);
    if (lay.ta !== 'none') fail(`${name}: touch-action not none`);
    if (lay.us !== 'none') fail(`${name}: user-select not none`);
    console.log(`  ${name}: mode=${lay.mode} canvas ${lay.w.toFixed(0)}x${lay.h.toFixed(0)} at ${lay.x.toFixed(0)},${lay.y.toFixed(0)}`);

    // multi-touch: hold the d-pad right and press A at the same time
    if (dev.hasTouch) {
      const cdp = await ctx.newCDPSession(page);
      const geo = await page.evaluate(() => {
        const z = document.getElementById('dpadZone').getBoundingClientRect();
        const a = document.querySelector('[data-btn="A"]').getBoundingClientRect();
        return { dx: z.left + z.width / 2, dy: z.top + z.height / 2, ax: a.left + a.width / 2, ay: a.top + a.height / 2 };
      });
      const tp = (pts) => pts.map(([x, y, id]) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 }));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[geo.dx, geo.dy, 0]]) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[geo.dx + 30, geo.dy + 2, 0]]) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[geo.dx + 30, geo.dy + 2, 0], [geo.ax, geo.ay, 1]]) });
      await run(1);
      const held = await page.evaluate(() => ({ ...HH.input.held }));
      if (!held.right || !held.A) fail(`${name}: multi-touch move+attack not both held ${JSON.stringify(held)}`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await run(1);
      const after = await page.evaluate(() => ({ ...HH.input.held, sy: window.scrollY, vv: window.visualViewport ? visualViewport.scale : 1 }));
      if (after.right || after.A) fail(`${name}: touch release not cleared`);
      if (after.sy !== 0 || after.vv !== 1) fail(`${name}: page scrolled or zoomed`);
      // a lift the browser never reported leaves the pad holding a finger that is gone (right, and A):
      // a new touch on the pad takes over, and lifting it leaves nothing held
      await page.evaluate(([x, y]) => { const T = HH.input.touchState; T.dpad = { id: 999, cx: x, cy: y }; T.buttons.set(998, document.querySelector('[data-btn="A"]')); HH.input.touch.right = true; HH.input.touch.A = true; }, [geo.dx, geo.dy]);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[geo.dx, geo.dy, 3]]) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[geo.dx - 30, geo.dy + 2, 3]]) });
      await run(1);
      const rec = await page.evaluate(() => ({ ...HH.input.held }));
      if (!rec.left || rec.right || rec.A) fail(`${name}: a stuck pad did not recover on a new touch ${JSON.stringify(rec)}`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await run(1);
      const rec2 = await page.evaluate(() => ({ ...HH.input.held, dpad: !!HH.input.touchState.dpad, b: HH.input.touchState.buttons.size }));
      if (rec2.left || rec2.right || rec2.A || rec2.dpad || rec2.b) fail(`${name}: touch not all let go after a stuck pad ${JSON.stringify(rec2)}`);
      // ZONES: a tap far from every circle (the bottom corner of the button side) still presses the
      // nearest button, and sliding the thumb into another zone switches to that button
      const zg = await page.evaluate(() => {
        HH.options.touchStyle = 'zones'; HH.applyOptions();
        const pr = document.getElementById('pad').getBoundingClientRect(), z = HH.layout.zone;
        const c = (k) => { const r = document.querySelector('[data-btn="' + k + '"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
        const px = pr.left + z.x + z.w - 6, py = pr.top + z.y + z.h - 6, B = { A: c('A'), B: c('B'), C: c('C') };
        const near = HH.input.zoneAt(px - pr.left, py - pr.top).k;
        // the middle of B's region (A gets the most room, then B, then C: the regions are weighted)
        const bc = HH.input.zoneCells().find(c => c.k === 'B').poly, bmx = bc.reduce((s, p) => s + p[0], 0) / bc.length, bmy = bc.reduce((s, p) => s + p[1], 0) / bc.length;
        const outside = Object.values(B).every(([x, y, r]) => Math.hypot(px - x, py - y) > r * 1.35);
        return { px, py, near, outside, bx: pr.left + bmx, by: pr.top + bmy, cls: document.getElementById('pad').className, ring: getComputedStyle(document.querySelector('[data-btn="A"]')).borderTopWidth };
      });
      if (!/zones/.test(zg.cls) || zg.ring !== '0px') fail(`${name}: zones look not applied ${JSON.stringify(zg)}`);
      if (!zg.outside) fail(`${name}: test spot is not outside the circles`);
      // the regions are drawn in their colours: one per button, together covering the button side
      const cells = await page.evaluate(() => {
        const cv = document.getElementById('zonesCv'), z = HH.layout.zone;
        const area = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [x2, y2] = p[(i + 1) % p.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
        const cs = HH.input.zoneCells();
        const share = Object.fromEntries(cs.map(c => [c.k, area(c.poly) / (z.w * z.h)]));
        return { shown: !!cv && cv.style.display === 'block', keys: cs.map(c => c.k).sort().join(''), cover: cs.reduce((s, c) => s + area(c.poly), 0) / (z.w * z.h), share };
      });
      if (!cells.shown || cells.keys !== 'ABC' || Math.abs(cells.cover - 1) > 0.001) fail(`${name}: zone regions ${JSON.stringify(cells)}`);
      // A gets the most room, then B, then C (44%, 36%, 20%)
      if (Math.abs(cells.share.A - 0.44) > 0.01 || Math.abs(cells.share.B - 0.36) > 0.01 || Math.abs(cells.share.C - 0.2) > 0.01) fail(`${name}: zone shares ${JSON.stringify(cells.share)}`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[zg.px, zg.py, 2]]) });
      await run(1);
      const z1 = await page.evaluate(() => ({ ...HH.input.held }));
      if (!z1[zg.near]) fail(`${name}: zones corner tap did not press ${zg.near} ${JSON.stringify(z1)}`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[zg.bx, zg.by, 2]]) });
      await run(1);
      const z2 = await page.evaluate(() => ({ ...HH.input.held }));
      if (!z2.B || (zg.near !== 'B' && z2[zg.near])) fail(`${name}: sliding into the B zone did not switch ${JSON.stringify(z2)}`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await run(1);
      const hid = await page.evaluate(() => { HH.options.touchStyle = 'classic'; HH.applyOptions(); const cv = document.getElementById('zonesCv'); return !cv || cv.style.display === 'none'; });
      if (!hid) fail(`${name}: zone regions still shown in CLASSIC`);
      // CONTROLS on KEYS hides the pad; a touch offers a button that brings touch back
      const padOff = await page.evaluate(() => { HH.options.controls = 'keys'; HH.applyOptions(); return getComputedStyle(document.getElementById('pad')).display === 'none'; });
      if (!padOff) fail(`${name}: KEYS did not hide the touch pad`);
      await page.touchscreen.tap(Math.round(lay.vw / 2), Math.round(lay.vh / 3));
      const offer = await page.evaluate(() => { const b = document.getElementById('touchRescue'); return b && getComputedStyle(b).display !== 'none'; });
      if (!offer) fail(`${name}: a touch on KEYS did not offer touch controls`);
      else {
        await page.tap('#touchRescue');
        const back = await page.evaluate(() => ({ c: HH.options.controls, pad: getComputedStyle(document.getElementById('pad')).display, b: getComputedStyle(document.getElementById('touchRescue')).display, saved: JSON.parse(HH.store.get('hh.options') || '{}').controls }));
        if (back.c !== 'auto' || back.pad === 'none' || back.b !== 'none') fail(`${name}: the button did not bring touch back ${JSON.stringify(back)}`);
      }
      const noMouse = await page.evaluate(() => { HH.options.controls = 'keys'; HH.applyOptions(); document.body.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true })); const b = document.getElementById('touchRescue'); const r = getComputedStyle(b).display === 'none'; HH.options.controls = 'auto'; HH.applyOptions(); return r; });
      if (!noMouse) fail(`${name}: a mouse click offered touch controls`);
    }
    if (errors.length) fail(`${name}: console errors: ${errors.slice(0, 5).join(' | ')}`);
    await ctx.close();
  }

  // frame budget: real loop, 4x CPU throttling, phone size
  {
    const ctx = await browser.newContext(devices.phone);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + (process.env.PERF_QUERY || '?gfx=classic')); // game-logic budget; tests/hd.mjs times the modern renderer
    await page.waitForFunction(() => window.HH && HH.booted);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => HH.quickStart());
    await page.waitForTimeout(500);
    await page.evaluate(() => { HH.input.forced = null; HH.perf.avg = 0; HH.perf.upd = 0; HH.perf.ren = 0; HH.perfDrive = (HH.perfDrive || 0); });
    // wander around for 4 seconds
    const dirs = ['right', 'down', 'left', 'up'];
    for (let i = 0; i < 8; i++) { await page.evaluate((d) => { HH.input.forced = { [d]: true, A: (HH.frame >> 3) % 2 === 0 }; }, dirs[i % 4]); await page.waitForTimeout(500); }
    const perf = await page.evaluate(() => ({ avg: HH.perf.avg, upd: HH.perf.upd, ren: HH.perf.ren, fps: HH.perf.fps, state: HH.stateName }));
    console.log(`  frame budget (4x throttle): ${perf.avg.toFixed(2)} ms (update ${perf.upd.toFixed(2)}, render ${perf.ren.toFixed(2)}), fps ${perf.fps}, state ${perf.state}`);
    if (perf.avg >= 8) fail(`frame budget ${perf.avg.toFixed(2)} ms >= 8 ms`);
    if (errors.length) fail('perf run errors: ' + errors.join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? `browser tests: ${failures} failed` : 'browser tests: all passed');
process.exit(failures ? 1 : 0);
