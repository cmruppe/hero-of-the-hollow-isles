// Second Quest in the browser (Phase 7): a file named SEAWARD starts Quest 2; vault rooms with
// conveyor belts, ice and a walk-through wall; an errand with a new person; the Field Notes; the
// inventory badge. Classic, Modern and Ultra. Fails on console errors. Screenshots: tests/out/q2-*.png.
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
// enter a Quest 2 vault room with its foes gone (by its letter on the vault's map, 67_vaults_q2.js)
const ROOM = `(n, ch) => { let [x, y] = HH.quests.VAULTS_Q2[n].letters[ch].split(',').map(Number); const G = HH.game; G.hurtPlayer = () => {}; G.msg = null; const [sx, sy] = G.Q.dungeons[n];
  G.teleport(sx, sy); const d = G.ow.get(sx, sy).info.doors.find(d => d.kind === 'dungeon');
  G.player.x = d.x * 16 + 4; G.player.y = (d.y + 1) * 16; G.player.dir = 'up'; G.ents = [];
  HH.runFrames(30, { up: true }); HH.runFrames(40);
  [x, y] = HH.dungeon.tableRoom(n, x, y); G.sx = x; G.sy = y; G.enterRoom(HH.dungeon.makeRoom(n, x, y)); HH.runFrames(2); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null; }`;
try {
  for (const gfx of ['classic', 'modern', 'ultra', 'blocky']) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=' + gfx);
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = (label) => page.screenshot({ path: path.join(outDir, `q2-${gfx}-${label}.png`) });
    // a new file named SEAWARD
    await page.evaluate(() => { HH.store.del && HH.store.del('hh.slot.0'); HH.setState('name', 0); const st = HH.states.name; st.name = 'SEAWARD'; st.finish(); HH.runFrames(60); });
    if ((await page.evaluate(() => HH.game.Q.id)) !== 'q2') fail(gfx + ': SEAWARD did not start Quest 2');
    await shot('start');
    await page.evaluate(() => { const G = HH.game; G.s.sword = 1; HH.items.give('sword1'); HH.items.give('bow'); HH.items.give('lens'); HH.setState('menu'); HH.runFrames(4); });
    await shot('menu');
    await page.evaluate(() => HH.setState('play'));
    // conveyor belts in the Roothold Vault
    await page.evaluate(`(${ROOM})(1, 'C')`);
    await page.evaluate(() => { const p = HH.game.player; p.x = 64; p.y = 40; HH.runFrames(20); });
    await shot('belts');
    // the walk-through wall beside the pods room
    await page.evaluate(`(${ROOM})(1, 'K')`);
    const fw = await page.evaluate(() => {
      const G = HH.game, [bx, by] = HH.dungeon.tableRoom(1, ...HH.quests.VAULTS_Q2[1].letters.J.split(',').map(Number)), dir = bx > G.sx ? 'right' : bx < G.sx ? 'left' : by > G.sy ? 'down' : 'up', p = G.player;
      Object.assign(p, ({ up: { x: 120, y: 40 }, down: { x: 120, y: 120 }, left: { x: 40, y: 80 }, right: { x: 200, y: 80 } })[dir]);
      HH.runFrames(8, { [dir]: true }); return { dir, want: bx + ',' + by };
    });
    await shot('fakewall');
    await page.evaluate((fw) => { const G = HH.game; for (let i = 0; i < 120 && G.room.rx + ',' + G.room.ry !== fw.want; i++) HH.runFrames(1, { [fw.dir]: true }); for (let i = 0; i < 60 && G.scroll; i++) HH.runFrames(1); }, fw);
    if ((await page.evaluate(() => HH.game.room.rx + ',' + HH.game.room.ry)) !== fw.want) fail(gfx + ': did not walk through the wall');
    // ice in the Mire Vault
    await page.evaluate(`(${ROOM})(2, 'F')`);
    await page.evaluate(() => { const p = HH.game.player; p.x = 48; p.y = 104; HH.runFrames(20, { right: true }); HH.runFrames(6); });
    await shot('ice');
    // the bird-watcher's errand
    await page.evaluate(() => { const G = HH.game; G.area = 'ow'; G.cave = null; G.msg = null; G.openCave(G.Q.caves.erBird, { sx: 2, sy: 3, x: 120, y: 96 }); HH.runFrames(300); });
    await shot('errand');
    await page.evaluate(() => { const G = HH.game; G.msg = null; HH.setState('book'); const b = HH.states.book; b.tab = 'q'; b.sel.q = 0; HH.runFrames(2); });
    await shot('notes');
    if (errors.length) fail(gfx + ' console: ' + errors.slice(0, 5).join(' | '));
    console.log(`  ${gfx}: done`);
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(failures ? `quest2browser: ${failures} failure(s)` : 'quest2browser: all passed');
process.exit(failures ? 1 : 0);
