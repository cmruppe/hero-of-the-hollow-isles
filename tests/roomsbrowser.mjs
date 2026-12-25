// Room layouts in the browser (Phase 11): every layout drawn (a contact sheet per graphics mode:
// all of them in Classic and Modern, one of each set in Ultra), and every guardian fought for a while
// in every arena, with no console errors. Sheets go to tests/out/rooms-*.png.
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
    await page.evaluate(() => { HH.quickStart(); HH.game.hurtPlayer = () => {}; HH.setState('play'); });
    const names = await page.evaluate((all) => {
      const S = HH.quests.ROOMSETS;
      return all ? Object.values(S).flat() : Object.values(S).map(s => s[s.length - 1]).concat(['diamond', 'spiral', 'loop', 'hookgap']);
    }, gfx !== 'ultra');
    // the play area of the canvas, as the page shows it
    const box = await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].map(c => c.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0]; const r = c; return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const shots = [];
    for (const t of names) {
      await page.evaluate((t) => {
        const G = HH.game, D = HH.dungeon, def = G.Q.vaults[2];
        if (!G.vault) { D.open(2, HH.under.mainDoor(2)); HH.runFrames(30); }
        const k = Object.keys(def.rooms).find(k => !def.rooms[k].boss && !def.rooms[k].push && k !== def.entry.join(','));
        def.rooms[k] = Object.assign({}, def.rooms[k], { t, e: [], item: null });
        const [x, y] = k.split(',').map(Number);
        G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 140; G.enterRoom(D.makeRoom(2, x, y)); G.ents = []; G.msg = null;
        G.vault.lit = { [D.key(G.room)]: 1 };
        HH.runFrames(6);
      }, t);
      const hudFrac = 0.27;
      const buf = await page.screenshot({ clip: { x: box.x, y: box.y + box.h * hudFrac * 0.86, width: box.w, height: box.h * (1 - hudFrac * 0.86) } });
      shots.push([t, buf.toString('base64')]);
    }
    // guardians in arenas
    const fights = await page.evaluate(() => {
      const G = HH.game, D = HH.dungeon, out = [];
      const arenas = HH.quests.ROOMSETS.arena, bosses = ['gorgle', 'coilhead', 'tyrant', 'twin', 'devil', 'eyestalk', 'storm', 'warden', 'gast'];
      const def = G.Q.vaults[2], bk = Object.keys(def.rooms).find(k => def.rooms[k].boss), base = def.rooms[bk];
      for (const a of arenas) for (const b of bosses) {
        def.rooms[bk] = Object.assign({}, base, { t: a, boss: b });
        delete G.s.flags['boss:2:' + bk];
        const [x, y] = bk.split(',').map(Number);
        G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 136; G.player.inv = 9999; G.msg = null;
        G.enterRoom(D.makeRoom(2, x, y));
        for (let i = 0; i < 240; i++) HH.runFrames(1, { [['left', 'up', 'right', 'down'][(i >> 5) & 3]]: true, A: (i & 15) === 0 });
        const boss = G.ents.find(e => e.isEnemy && e.def && e.def.boss);
        if (boss && (boss.x < -8 || boss.x > 248 || boss.y < -8 || boss.y > 168)) out.push(b + ' left the room in ' + a);
      }
      def.rooms[bk] = base;
      return out;
    });
    for (const f of fights) fail(gfx + ': ' + f);
    await page.evaluate(() => HH.runFrames(4));
    // the contact sheet
    const sheet = await ctx.newPage();
    const html = '<body style="margin:0;background:#111;font:10px monospace;color:#ccc"><div style="display:grid;grid-template-columns:repeat(8,250px);gap:4px">' +
      shots.map(([t, b]) => `<div><img src="data:image/png;base64,${b}" style="width:250px;display:block">${t}</div>`).join('') + '</div></body>';
    await sheet.setContent(html);
    await sheet.screenshot({ path: path.join(outDir, `rooms-${gfx}.png`), fullPage: true });
    await sheet.close();
    if (errors.length) fail(gfx + ': console errors: ' + errors.slice(0, 4).join(' | '));
    console.log('  ' + gfx + ': ' + names.length + ' layouts drawn, guardians fought in ' + 7 + ' arenas');
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? failures + ' failures' : 'rooms browser test passed');
process.exit(failures ? 1 : 0);
