// Lore Lens and Field Notes in the browser: the book (both tabs, known and unknown pages), a scan
// in progress and the vault map's you-are-here marker, in Classic, Modern and Ultra graphics.
// Fails on any console error. Screenshots go to tests/out/lore-*.png.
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
  for (const gfx of ['classic', 'modern', 'ultra', 'blocky']) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=' + gfx);
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = (label) => page.screenshot({ path: path.join(outDir, `lore-${gfx}-${label}.png`) });
    await page.evaluate(() => {
      HH.quickStart();
      const G = HH.game; G.hurtPlayer = () => {};
      HH.items.give('lens'); HH.items.give('bow'); HH.items.give('boom'); HH.items.give('candle1');
      for (const t of ['crab', 'tusk', 'bat', 'snake', 'blob', 'bone', 'bulwark', 'wrap', 'gorgle', 'tyrant']) G.s.book.e[t] = 1;
      G.s.book.i.heart = 1; G.s.bSel = 'bow'; G.s.arrows = 12;
    });
    // a scan: a beast on a cleared screen, the beam in flight, then the mark and the note
    await page.evaluate(() => {
      const G = HH.game; HH.setState('play');
      G.teleport(G.Q.start.sx, G.Q.start.sy, 48, 80); G.ents = []; G.msg = null;
      for (let y = 2; y < 9; y++) for (let x = 2; x < 14; x++) G.room.t[y * 16 + x] = '.';
      G.room.dirty = true;
      G.player.dir = 'right'; G.player.state = 'walk';
      const e = G.spawn(new HH.Enemy('kobold', 0, 160, 80)); e.spawnT = 0; e.update = function () { this.t++; };
      HH.runFrames(30);
      HH.runFrames(1, { C: true }); HH.runFrames(4);
    });
    await shot('scan-beam');
    await page.evaluate(() => HH.runFrames(30));
    await shot('scan-hit');
    if (!(await page.evaluate(() => HH.game.s.book.e.kobold))) fail(gfx + ': kobold not recorded');
    // Thornbows in every facing, one drawing its bow, one just loosed, frozen in place
    await page.evaluate(() => {
      const G = HH.game; G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null;
      [['down', 0, 64, 48], ['up', 0, 112, 48], ['left', 0, 160, 48], ['right', 1, 64, 112], ['down', 1, 112, 112], ['right', 0, 160, 112]].forEach(([d, v, x, y], i) => {
        const e = G.spawn(new HH.Enemy('archer', v, x, y)); e.spawnT = 0; e.dir = d; e.update = function () { this.t++; };
        if (i === 4) e.pause = 20; if (i === 5) e.pause = 8;
      });
      HH.runFrames(3);
    });
    await shot('archers');
    // the book
    await page.evaluate(() => { HH.game.msg = null; HH.setState('book'); const b = HH.states.book; b.tab = 'e'; b.sel.e = HH.lore.available().e.indexOf('bulwark'); b.top.e = 4; HH.runFrames(2); });
    await shot('book-beast');
    await page.evaluate(() => { const b = HH.states.book; b.sel.e = HH.lore.available().e.indexOf('gorgle'); b.top.e = 14; HH.runFrames(2); });
    await shot('book-boss');
    await page.evaluate(() => { const b = HH.states.book; b.sel.e = HH.lore.available().e.indexOf('gazer'); HH.runFrames(2); });
    await shot('book-unknown');
    await page.evaluate(() => { const b = HH.states.book; b.tab = 'i'; b.sel.i = HH.lore.available().i.indexOf('bow'); b.top.i = 0; HH.runFrames(2); });
    await shot('book-item');
    // every page renders without throwing
    const bad = await page.evaluate(() => {
      const G = HH.game, L = HH.lore, b = HH.states.book, out = [];
      for (const t of L.BEASTS) G.s.book.e[t] = 1; for (const t of L.ITEMS) G.s.book.i[t] = 1;
      for (const [tab, list] of [['e', L.BEASTS], ['i', L.ITEMS]]) list.forEach((id, k) => { b.tab = tab; b.sel[tab] = k; try { b.update(); HH.render(); } catch (err) { out.push(id + ': ' + err); } });
      return out;
    });
    if (bad.length) fail(gfx + ': ' + bad.join('; '));
    await page.evaluate(() => { HH.setState('menu', 'book'); HH.runFrames(2); });
    await shot('menu');
    // vault map marker, both blink phases
    await page.evaluate(() => {
      const G = HH.game; HH.setState('play');
      HH.dungeon.open(2, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); HH.runFrames(40);
      G.s.flags['map:2'] = 1; G.ents = G.ents.filter(e => !e.isEnemy);
      do HH.runFrames(1); while (((HH.frame >> 4) & 1) !== 1);
    });
    await shot('vaultmap-on');
    await page.evaluate(() => { do HH.runFrames(1); while (((HH.frame >> 4) & 1) !== 0); });
    await shot('vaultmap-off');
    if (errors.length) fail(gfx + ' console: ' + errors.slice(0, 5).join(' | '));
    console.log(`  ${gfx}: done`);
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(failures ? `lorebrowser: ${failures} failure(s)` : 'lorebrowser: all passed');
process.exit(failures ? 1 : 0);
