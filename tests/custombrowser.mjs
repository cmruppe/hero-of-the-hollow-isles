// Custom Quest in the browser (Phase 8): the setup screen, a quest started through the menus, the
// quest code and spoiler dialogs, and every room of a generated vault in Classic, Modern and Ultra.
// Fails on console errors. Screenshots: tests/out/cq-*.png.
import { chromium, devices } from 'playwright';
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
const CODE = 'CQ113111070-TIDE42'; // (an old 8-character code shows with VAULT FLOORS off, its 9th character 0)
try {
  for (const [gfx, view] of [['classic', 'desk'], ['modern', 'phone'], ['ultra', 'desk'], ['blocky', 'phone']]) {
    const ctx = await browser.newContext(view === 'phone' ? { ...devices['Pixel 7'] } : { viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=' + gfx);
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = (label) => page.screenshot({ path: path.join(outDir, `cq-${gfx}-${view}-${label}.png`) });
    // the file screen's row, then the setup screen with a known code
    await page.evaluate(() => { for (let i = 0; i < 3; i++) HH.store.del && HH.store.del('hh.slot.' + i); HH.setState('files'); HH.runFrames(4); HH.states.files.sel = 4; HH.runFrames(2); });
    await shot('files');
    await page.evaluate((code) => {
      HH.setState('custom'); const st = HH.states.custom, p = HH.custom.parse(code);
      st.set = p.set; st.seed = p.seed; st.sel = 2; HH.runFrames(4);
    }, CODE);
    await shot('setup');
    if ((await page.evaluate(() => HH.states.custom.code())) !== CODE) fail(gfx + ': setup screen shows another code');
    // spoiler dialog
    await page.evaluate(() => { const st = HH.states.custom; st.sel = st.rows().indexOf('spoiler'); HH.input.pressed.A = true; st.t = 10; st.update(); });
    const spoiler = await page.evaluate(() => !document.getElementById('dlg').hidden && document.getElementById('dlgText').value);
    if (!spoiler || !spoiler.includes('ONE ROUTE TO THE END')) fail(gfx + ': spoiler log did not open');
    await shot('spoiler');
    await page.evaluate(() => HH.ui.closeCode());
    // pasting a code
    await page.evaluate(() => { const st = HH.states.custom; st.sel = st.rows().indexOf('paste'); HH.input.pressed.A = true; st.t = 10; st.update(); });
    await page.fill('#dlgText', 'cq01000007-abc');
    await page.click('#dlgOk');
    if ((await page.evaluate(() => HH.states.custom.code())) !== 'CQ010000070-ABC') fail(gfx + ': pasted code was not used');
    await page.evaluate((code) => { const st = HH.states.custom, p = HH.custom.parse(code); st.set = p.set; st.seed = p.seed; }, CODE);
    // start: name entry, then play
    await page.evaluate(() => { const st = HH.states.custom; st.sel = st.rows().indexOf('start'); HH.input.pressed.A = true; st.t = 10; st.update(); });
    if ((await page.evaluate(() => HH.stateName)) !== 'name') fail(gfx + ': START did not open name entry');
    await page.evaluate(() => { const st = HH.states.name; st.name = 'ROLL'; st.finish(); HH.runFrames(60); });
    const info = await page.evaluate(() => ({ id: HH.game.Q.id, custom: HH.game.s.custom, sword: HH.game.s.items.sword, saved: !!HH.saves.read(0) }));
    if (info.id !== 'cq' || info.custom !== CODE || info.sword !== 1 || !info.saved) fail(gfx + ': custom quest did not start ' + JSON.stringify(info));
    await shot('start');
    // the save reloads into the same quest
    const same = await page.evaluate(() => { const before = JSON.stringify(HH.game.Q.dungeons); HH.saves.load(0); return before === JSON.stringify(HH.game.Q.dungeons) && HH.game.Q.custom; });
    if (!same) fail(gfx + ': reloading the file gave another quest');
    // every room of every vault, drawn
    const n = await page.evaluate(() => {
      const G = HH.game; G.hurtPlayer = () => {}; let rooms = 0;
      for (let v = 1; v <= 9; v++) {
        const def = G.Q.vaults[v];
        HH.dungeon.open(v, { sx: 7, sy: 7, x: 120, y: 112 }); G.msg = null;
        for (const k of Object.keys(def.rooms)) {
          const [x, y] = k.split(',').map(Number);
          G.enterRoom(HH.dungeon.makeRoom(v, x, y)); HH.runFrames(2); rooms++;
        }
      }
      return rooms;
    });
    if (n < 90) fail(gfx + ': only ' + n + ' vault rooms');
    await page.evaluate(() => { const G = HH.game; const def = G.Q.vaults[3], k = Object.keys(def.rooms).find(k => def.rooms[k].cellar) || def.entry.join(','); const [x, y] = k.split(',').map(Number); HH.dungeon.open(3, { sx: 7, sy: 7, x: 120, y: 112 }); G.msg = null; G.enterRoom(HH.dungeon.makeRoom(3, x, y)); G.ents = G.ents.filter(e => !e.isEnemy); HH.runFrames(20); });
    await shot('vault');
    await page.evaluate(() => { HH.setState('menu'); HH.runFrames(4); });
    await shot('menu');
    if (errors.length) fail(gfx + ' console: ' + errors.slice(0, 5).join(' | '));
    console.log(`  ${gfx} (${view}): ${n} vault rooms drawn`);
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(failures ? `custombrowser: ${failures} failure(s)` : 'custombrowser: all passed');
process.exit(failures ? 1 : 0);
