// Townsfolk (39_hd_folk.js) keep the hero's proportions in Modern and Ultra. Each figure is measured
// from the painted pixels of the parts the renderer draws (game px), then compared with the hero:
// grown-ups 1.0 to 1.12 times his height (hats aside), heads as wide as his, bodies about his width
// (dresses flare), and the child a little shorter than him with the same heads-per-height.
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
  const page = await (await browser.newContext({ viewport: { width: 1024, height: 960 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + '?manual&gfx=ultra');
  await page.waitForFunction(() => window.HH && HH.booted);
  const res = await page.evaluate(() => {
  HH.quickStart(); HH.runFrames(5);
  const Gm = HH.game, HD = HH.hd, GL = HD.api.GL, P = HH.hdpaint;
  const name = (s) => Object.keys(P.S).find(k => P.S[k] === s) || '?';
  let rec = null;
  const orig = GL.draw.bind(GL);
  const tight = new Map(); const trim = (s) => { let r = tight.get(s); if (r) return r; const PS = P.PS, X = Math.round(s.u0 * 2048), Y = Math.round(s.v0 * 2048), W = Math.ceil(s.w * PS), H = Math.ceil(s.h * PS); const d = s.pg.ctx.getImageData(X, Y, W, H).data; let x0 = W, x1 = -1, y0 = H, y1 = -1; for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (d[(yy * W + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } r = { x0: x0 / PS, x1: (x1 + 1) / PS, y0: y0 / PS, y1: (y1 + 1) / PS }; tight.set(s, r); return r; };
  GL.draw = (s, x, y, o) => { if (rec) { o = o || {}; const sx = Math.abs(o.sx || 1), sy = Math.abs(o.sy || 1), q = trim(s); rec.push({ n: name(s), x0: x + (q.x0 - s.ax) * sx, x1: x + (q.x1 - s.ax) * sx, y0: y + (q.y0 - s.ay) * sy, y1: y + (q.y1 - s.ay) * sy }); } return orig(s, x, y, o); };
  const box = (r, re) => { const q = r.filter(p => re.test(p.n)); if (!q.length) return null; return { x0: Math.min(...q.map(p => p.x0)), x1: Math.max(...q.map(p => p.x1)), y0: Math.min(...q.map(p => p.y0)), y1: Math.max(...q.map(p => p.y1)) }; };
  const out = {};
  const p = Gm.player; p.x = 100; p.y = 80; p.dir = 'down'; p.state = 'walk'; p.moving = false;
  rec = []; HD.drawHeroForTest(p, p.x, p.y, 0, 0); const hr = rec; rec = null;
  const meas = (r, pre) => {
    const head = box(r, new RegExp('^' + pre + '.*head')), body = box(r, new RegExp('^' + pre + '.*(torso|body)')), all = box(r, new RegExp('^' + pre + '(?!.*(staff|cane|shadow))')), noHat = box(r, new RegExp('^' + pre + '(?!.*(hat|staff|cane|shadow))'));
    const arms = r.filter(q => new RegExp('^' + pre + '.*arm$').test(q.n));
    return { total: +(all.y1 - all.y0).toFixed(1), noHat: +(noHat.y1 - noHat.y0).toFixed(1), headH: +(head.y1 - head.y0).toFixed(1), headW: +(head.x1 - head.x0).toFixed(1), bodyW: +(body.x1 - body.x0).toFixed(1), bodyH: +(body.y1 - body.y0).toFixed(1), shoulders: arms.length > 1 ? +(Math.max(...arms.map(a => a.x1)) - Math.min(...arms.map(a => a.x0))).toFixed(1) : null };
  };
  out.hero = meas(hr, 'h_');
  for (const k of HH.hdfolk.all()) {
    const e = new HH.Npc(100, 80, 'hermit', 'npc'); e.folk = k; e.dir = 'down';
    HH.hdfolk.paint(k);
    rec = []; HH.hdfolk.draw(e, 0, 0, HD.api); out[k] = meas(rec, 'f_' + k + '_'); rec = null;
  }
  GL.draw = orig;
  return out;
});

  const H = res.hero;
  console.log('  hero: ' + JSON.stringify(H));
  for (const [k, v] of Object.entries(res)) {
    if (k === 'hero') continue;
    const h = v.noHat / H.noHat, hw = v.headW / H.headW, bw = v.bodyW / H.bodyW, heads = (v.noHat / v.headW) / (H.noHat / H.headW);
    console.log(`  ${k}: height ${h.toFixed(2)}, head width ${hw.toFixed(2)}, body width ${bw.toFixed(2)}, heads tall ${heads.toFixed(2)} (of the hero\'s)`);
    if (k === 'child') { if (h < 0.8 || h > 0.96) fail('child height ' + h.toFixed(2)); if (heads > 1.05) fail('child heads tall ' + heads.toFixed(2)); continue; }
    if (h < 0.98 || h > 1.12) fail(k + ' height ' + h.toFixed(2) + ' of the hero\'s');
    if (hw < 0.9 || hw > 1.15) fail(k + ' head width ' + hw.toFixed(2));
    if (bw < 0.95 || bw > 1.3) fail(k + ' body width ' + bw.toFixed(2));
    if (heads > 1.2) fail(k + ' is ' + heads.toFixed(2) + ' times as many heads tall as the hero');
    if (v.total / H.total > 1.15) fail(k + ' with hat ' + (v.total / H.total).toFixed(2));
  }
  if (errors.length) fail('page errors: ' + errors.join('; '));
} finally {
  await browser.close();
}
console.log(failures ? `folk tests: ${failures} failed` : 'folk tests: all passed');
process.exit(failures ? 1 : 0);
