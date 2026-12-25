// The underground in the browser (Phase 10): echoes in vault rooms (drips, roots, sand, webs, embers,
// dust), the land above a vault (cracks, a vent over a guardian), the shortcut ladder and its hatch,
// a skylight's grate before and after the moss is cut, the world map's two layers and the vault map
// with the land above it, in Classic, Modern and Ultra graphics. Fails on any console error.
// Screenshots go to tests/out/under-*.png.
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
    const shot = (label) => page.screenshot({ path: path.join(outDir, `under-${gfx}-${label}.png`) });
    await page.evaluate(() => { HH.quickStart(); const G = HH.game; G.hurtPlayer = () => {}; HH.setState('play'); });

    // one vault room under each kind of land
    const want = gfx === 'modern' ? ['lake', 'forest', 'desert', 'graveyard', 'volcano', 'highland'] : ['lake', 'forest'];
    for (const b of want) {
      const okRoom = await page.evaluate((b) => {
        const G = HH.game, U = HH.under, D = HH.dungeon, Q = G.Q;
        for (const [n, def] of Object.entries(Q.vaults)) for (const k of Object.keys(def.rooms).filter(HH.floors.main)) { // (other floors lie under no land)
          const [wx, wy] = U.screenOf(def, k);
          if (Q.macro.biome[wy][wx] !== b || def.rooms[k].boss || k === def.entry.join(',')) continue;
          D.open(+n, U.mainDoor(n)); HH.runFrames(40);
          const [x, y] = k.split(',').map(Number);
          G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 112; G.enterRoom(D.makeRoom(+n, x, y));
          G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null; G.vault.lit = { [D.key(G.room)]: 1 };
          HH.runFrames(40);
          return true;
        }
        return false;
      }, b);
      if (!okRoom) { fail(gfx + ': no vault room under ' + b); continue; }
      await shot('below-' + b);
    }

    // the ladder room, the hatch bolted, then climbed and open
    await page.evaluate(() => {
      const G = HH.game, U = HH.under, D = HH.dungeon;
      const n = Object.keys(G.Q.vaults).find(k => G.Q.vaults[k].under.ladder), L = G.Q.vaults[n].under.ladder;
      HH.__ladder = n;
      D.open(+n, U.mainDoor(n)); HH.runFrames(40);
      const [x, y] = L.k.split(',').map(Number);
      G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(+n, x, y)); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null; G.vault.lit = { [D.key(G.room)]: 1 };
      G.player.x = L.tile[0] * 16; G.player.y = (L.tile[1] + 2) * 16; G.player.dir = 'up';
      HH.runFrames(20);
    });
    await shot('ladder');
    await page.evaluate(() => { const G = HH.game, L = G.Q.vaults[HH.__ladder].under.ladder; G.vault = null; G.teleport(...L.at); G.ents = []; const h = G.room.screen.info.hatch; G.player.x = h.x * 16 + 24; G.player.y = h.y * 16; HH.runFrames(20); });
    await shot('hatch-bolted');
    const climbed = await page.evaluate(() => {
      const G = HH.game, D = HH.dungeon, U = HH.under, n = HH.__ladder, L = G.Q.vaults[n].under.ladder;
      D.open(+n, U.mainDoor(n)); HH.runFrames(40);
      const [x, y] = L.k.split(',').map(Number);
      G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(+n, x, y)); G.ents = []; G.msg = null;
      G.player.x = L.tile[0] * 16; G.player.y = (L.tile[1] + 1) * 16; G.player.dir = 'up'; G.player.state = 'walk';
      HH.runFrames(30, { up: true }); HH.runFrames(80);
      G.ents = G.ents.filter(e => !e.isEnemy);
      return G.area === 'ow' && G.sx + ',' + G.sy === L.at.join(',') && !!G.s.flags['hatch:' + n];
    });
    if (!climbed) fail(gfx + ': the ladder does not climb to its hatch');
    await shot('hatch-open');

    // a skylight: the mossy grate, cut, and the room below lit by it (and a dark room for contrast)
    await page.evaluate(() => {
      const G = HH.game, n = Object.keys(G.Q.vaults).find(k => G.Q.vaults[k].under.sky), sky = G.Q.vaults[n].under.sky;
      HH.__sky = n; G.teleport(...sky.at); G.ents = []; G.msg = null;
      const gr = G.room.screen.info.grate; G.player.x = gr.x * 16; G.player.y = (gr.y + 1) * 16 + 2; G.player.dir = 'up';
      HH.runFrames(20);
    });
    await shot('grate-moss');
    const cut = await page.evaluate(() => { const G = HH.game; G.player.startAttack(); HH.runFrames(40); return !!G.s.flags['sky:' + HH.__sky]; });
    if (!cut) fail(gfx + ': the sword does not clear the grate');
    await shot('grate-cut');
    await page.evaluate(() => {
      const G = HH.game, D = HH.dungeon, U = HH.under, n = HH.__sky, sky = G.Q.vaults[n].under.sky;
      D.open(+n, U.mainDoor(n)); HH.runFrames(40);
      const [x, y] = sky.k.split(',').map(Number);
      G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 120; G.enterRoom(D.makeRoom(+n, x, y)); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null;
      HH.runFrames(40);
    });
    await shot('skylit-room');
    const dark = await page.evaluate(() => {
      const G = HH.game, D = HH.dungeon, def = G.vault.def;
      const k = Object.keys(def.rooms).find(k => { const [x, y] = k.split(',').map(Number); return G.isDark(D.makeRoom(G.vault.n, x, y)) && k !== def.under.sky.k; });
      if (!k) return false;
      const [x, y] = k.split(',').map(Number);
      G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 120; G.enterRoom(D.makeRoom(G.vault.n, x, y)); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null;
      HH.runFrames(30);
      return true;
    });
    if (dark) await shot('dark-room');

    // the land above: a vent over a guardian, cracks over other rooms
    await page.evaluate(() => {
      const G = HH.game, U = HH.under, def = G.Q.vaults[1], bk = Object.keys(def.rooms).find(k => def.rooms[k].boss);
      G.vault = null; G.teleport(...U.screenOf(def, bk)); G.ents = []; G.msg = null; HH.runFrames(60);
    });
    await shot('above-vent');
    await page.evaluate(() => {
      const G = HH.game, U = HH.under, def = G.Q.vaults[1];
      for (const k of Object.keys(def.rooms)) {
        if (def.rooms[k].boss || k === def.entry.join(',')) continue;
        G.teleport(...U.screenOf(def, k)); G.ents = []; G.msg = null;
        if (U.echoOf(G.room).list.some(i => i.k === 'crack')) break;
      }
      HH.runFrames(20);
    });
    await shot('above-cracks');

    // a drop-in: the thin ground, broken open, the fall into the sealed room, and the bar lifted
    await page.evaluate(() => {
      const G = HH.game, n = Object.keys(G.Q.vaults).find(k => G.Q.vaults[k].under.drop), dr = G.Q.vaults[n].under.drop;
      HH.__drop = n; G.vault = null; G.teleport(...dr.at); G.ents = []; G.msg = null;
      const th = G.room.screen.info.thin; G.player.x = th.x * 16 + 24; G.player.y = th.y * 16 + 16; HH.runFrames(20);
    });
    await shot('thin-ground');
    await page.evaluate(() => {
      const G = HH.game, th = G.room.screen.info.thin;
      G.spawn(new HH.items.Bomb(th.x * 16 + 4, th.y * 16 + 14)); HH.runFrames(52);
      if (!G.s.flags['thin:' + HH.__drop]) G.bombAt(th.x * 16 + 8, th.y * 16 + 18);
      HH.runFrames(10);
    });
    await shot('thin-blast');
    await page.evaluate(() => { const G = HH.game; G.msg = null; G.ents = []; HH.runFrames(150); });
    await shot('hole');
    const fell = await page.evaluate(() => {
      const G = HH.game, th = G.room.screen.info.thin; G.msg = null;
      G.player.x = th.x * 16; G.player.y = (th.y + 1) * 16 + 4; G.player.dir = 'up'; G.player.state = 'walk';
      HH.runFrames(12, { up: true }); HH.runFrames(70);
      return G.area === 'dungeon' && G.sx + ',' + G.sy === G.vault.def.under.drop.k;
    });
    if (!fell) fail(gfx + ': the hole does not drop into the sealed room');
    await shot('drop-room');
    await page.evaluate(() => {
      const G = HH.game, D = HH.dungeon, dr = G.vault.def.under.drop, opp = { up: 'down', down: 'up', left: 'right', right: 'left' }[dr.dir];
      G.msg = null; HH.runFrames(90); D.tryUnlock(opp); HH.runFrames(30);
    });
    await shot('drop-bar');

    // maps: vault 1 explored in part and its map held, vault 2 seen in part; the hero in vault 1
    await page.evaluate(() => {
      const G = HH.game, s = G.s, D = HH.dungeon, U = HH.under;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) if ((x * 7 + y * 3) % 5 !== 0 && y > 3) s.visited['ow:' + x + ',' + y] = 1;
      for (const n of [1, 2]) { const def = G.Q.vaults[n]; Object.keys(def.rooms).slice(0, 6).forEach(k => { s.visited['v' + n + ':' + k] = 1; }); }
      s.flags['map:1'] = 1; s.flags['compass:1'] = 1;
      for (const id of ['sword', 'shopA', 'hintA']) s.visited['c:' + id] = 1;
      D.open(1, U.mainDoor(1)); HH.runFrames(40); G.msg = null;
      G.ents = G.ents.filter(e => !e.isEnemy);
      HH.runFrames(10);
    });
    await shot('vault-hud-map');
    await page.evaluate(() => { HH.setState('menu'); const m = HH.states.menu; m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf(''); HH.runFrames(12); });
    await shot('menu-map-slot');
    await page.evaluate(() => { HH.runFrames(1, { A: true }); HH.runFrames(20); });
    const st = await page.evaluate(() => HH.stateName);
    if (st !== 'map') fail(gfx + ': A on the map slot opens ' + st);
    await shot('map-below');
    await page.evaluate(() => { HH.runFrames(1, { right: true }); HH.runFrames(20); });
    await shot('map-surface');
    await page.evaluate(() => { HH.runFrames(1, { B: true }); HH.runFrames(10); });
    const back = await page.evaluate(() => HH.stateName);
    if (back !== 'menu') fail(gfx + ': B leaves the map to ' + back);

    if (errors.length) fail(gfx + ': console errors: ' + errors.slice(0, 4).join(' | '));
    console.log('  ' + gfx + ': underground scenes drawn');
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? failures + ' failures' : 'underground browser test passed');
process.exit(failures ? 1 : 0);
