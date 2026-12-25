// Frame-gap check: from a fresh start, records the time between animation frames for the first
// seconds of play (standing still, then walking across screens) (no throttle by default; THROTTLE=4 to slow the CPU) and reports
// frames longer than 50 ms. Usage: node tests/hitch.mjs [modern|ultra]
import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from './lib.mjs';
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
const mode = process.argv[2] || 'ultra';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(url + '?gfx=' + mode);
await page.waitForFunction(() => window.HH && HH.booted);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.env.THROTTLE || 1) });
await page.evaluate(() => {
  window.GAPS = []; let last = performance.now(), t0 = last;
  const tick = (t) => { const d = t - last; last = t; if (d > 50) GAPS.push([Math.round((t - t0) / 100) / 10, Math.round(d)]); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  HH.quickStart();
});
await page.waitForTimeout(5000);
for (const d of ['right', 'up', 'left', 'down']) { await page.evaluate((d) => { HH.input.forced = { [d]: true }; }, d); await page.waitForTimeout(2000); }
const gaps = await page.evaluate(() => GAPS);
console.log(`${mode}: ${gaps.length} frames over 50 ms; worst ${Math.max(0, ...gaps.map(g => g[1]))} ms`);
console.log('  ' + gaps.map(g => g[0] + 's:' + g[1] + 'ms').join('  '));
await b.close();
