// Towns in the browser, in Classic, Modern and Ultra: every town screen and each kind of interior
// draws without console errors, walking into a door enters the building, and the town song plays.
// Screenshots go to tests/out/town-<mode>-<screen>.png.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { root } from './lib.mjs';

if (!process.env.NO_BUILD) execFileSync(process.execPath, [path.join(root, 'tools', 'build.mjs')], { stdio: 'inherit' });
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
let failed = 0;
const fail = (m) => { failed++; console.log('  FAIL ' + m); };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const mode of ['classic', 'modern', 'ultra', 'blocky']) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error' && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=' + mode);
    await page.waitForFunction(() => window.HH && HH.booted);
    await page.evaluate(() => { HH.runFrames(30); HH.quickStart(); HH.runFrames(20); });
    const shot = (label) => page.screenshot({ path: path.join(outDir, `town-${mode}-${label}.png`) });
    for (const k of ['19,10', '19,11', '19,12', '17,6', '18,6', '18,7', '26,0', '26,1']) {
      await page.evaluate((k) => {
        const G = HH.game, [x, y] = k.split(',').map(Number);
        G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 112; G.msg = null;
        G.enterRoom(G.makeRoom(x, y)); G.placePlayerSafe(); HH.runFrames(40);
      }, k);
      if (k === '19,11' || k === '18,6' || k === '26,0') await shot(k.replace(',', '_'));
    }
    // walk in through the Saltmere inn's door
    const r = await page.evaluate(() => {
      const G = HH.game; G.area = 'ow'; G.sx = 19; G.sy = 10; G.enterRoom(G.makeRoom(19, 10));
      G.player.x = 144; G.player.y = 64; G.player.dir = 'up'; G.msg = null;
      HH.runFrames(40, { up: true }); HH.runFrames(40);
      return { area: G.area, kind: G.room.kind, build: G.room.build, song: HH.audio.want() };
    });
    if (r.area !== 'cave' || r.kind !== 'house' || r.build !== 'inn') fail(`${mode}: did not enter the inn ${JSON.stringify(r)}`);
    if (r.song !== 'town') fail(`${mode}: song ${r.song}`);
    await shot('inn');
    for (const ref of ['town:saltmere:19,12:0', 'town:cragwell:17,6:0', 'town:palmrest:26,1:1']) {
      await page.evaluate((ref) => { const G = HH.game; G.cave = null; G.openCave(G.caveDef(ref), { sx: G.sx, sy: G.sy, x: 120, y: 96 }); HH.runFrames(40); }, ref);
      await shot(ref.split(':')[1] + '-' + ref.split(':')[2].replace(',', '_') + '-' + ref.split(':')[3]);
    }
    if (errors.length) fail(`${mode}: console: ` + errors.slice(0, 4).join(' | '));
    console.log(`  ${mode}: ${JSON.stringify(r)}`);
    await page.close();
  }
} finally { await browser.close(); }
console.log(failed ? `towns browser: ${failed} failed` : 'towns browser: all passed');
process.exit(failed ? 1 : 0);
