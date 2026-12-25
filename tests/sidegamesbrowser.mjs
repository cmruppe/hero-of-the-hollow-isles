// Side games in the browser (Phase C): a host with the entry ticket, each arena mid-run with its clock,
// and a prize held up, in Classic, Modern and Ultra graphics. Fails on any console error.
// Screenshots go to tests/out/games-*.png.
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
// steps in the page: open a host's cave, pay, and wait out the countdown
const START = `(cave) => { const G = HH.game; G.cave = null; G.area = 'ow'; G.msg = null;
  G.openCave(G.Q.caves[cave], { sx: 7, sy: 7, x: 120, y: 96 });
  const t = G.ents.find(e => e.sgTicket); G.msg = null; G.buy(t);
  for (let i = 0; i < 300 && !(G.sg && G.sg.go === 0); i++) HH.runFrames(1); G.msg = null; }`;
try {
  for (const gfx of ['classic', 'modern', 'ultra', 'blocky']) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=' + gfx);
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = (label) => page.screenshot({ path: path.join(outDir, `games-${gfx}-${label}.png`) });
    await page.evaluate(() => { HH.quickStart(); const G = HH.game; G.s.shells = 300; HH.items.give('bow'); HH.items.give('satchel'); HH.setState('play'); });
    // the race host, with the ticket on the floor
    await page.evaluate(() => { const G = HH.game; G.openCave(G.Q.caves.gameRace, { sx: 9, sy: 4, x: 120, y: 96 }); HH.runFrames(260); });
    await shot('host');
    // the race: a few steps in, the gate flag ahead
    await page.evaluate(`(${START})('gameRace')`);
    await page.evaluate(() => HH.runFrames(50, { left: true }));
    await shot('race');
    if (!(await page.evaluate(() => !!HH.game.sg && HH.game.sg.G.kind === 'race'))) fail(gfx + ': no race under way');
    // the range: targets crossing beyond the moat, an arrow in flight
    await page.evaluate(() => { HH.game.sg.end = 1; HH.runFrames(80); });
    await page.evaluate(`(${START})('gameArrow')`);
    await page.evaluate(() => { HH.runFrames(70); HH.runFrames(1, { B: true }); HH.runFrames(5); });
    await shot('archery');
    // the blast course: jars about, a pod burning
    await page.evaluate(() => { HH.game.sg.end = 1; HH.runFrames(80); });
    await page.evaluate(`(${START})('gameBlast')`);
    await page.evaluate(() => { HH.runFrames(20, { up: true }); HH.runFrames(1, { B: true }); HH.runFrames(30, { down: true }); });
    await shot('blast');
    // a win: the host hands over the prize
    await page.evaluate(() => { const G = HH.game; G.sg.score = 99; HH.runFrames(2); for (let i = 0; i < 300 && (G.sg || G.transition); i++) HH.runFrames(1); HH.runFrames(20); });
    await shot('prize');
    if (!(await page.evaluate(() => HH.game.s.maxBombs === 12))) fail(gfx + ': the blast prize was not given');
    if (errors.length) fail(gfx + ' console: ' + errors.slice(0, 5).join(' | '));
    console.log(`  ${gfx}: done`);
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(failures ? `sidegamesbrowser: ${failures} failure(s)` : 'sidegamesbrowser: all passed');
process.exit(failures ? 1 : 0);
