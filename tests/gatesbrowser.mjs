// Element gates (E4a) in the browser, in Classic, Modern, Ultra and Blocky: the four gates shut, then
// opening (thorns burning and wilting, the channel frozen with the hero on it, bars rising, braziers
// lit), without console errors; the opening changes the picture; each gate stands in Ultra's depth
// sort by its own lowest tile; Quest 2's gates where they stand (E4b). Screenshots go to
// tests/out/gates-<mode>-<shut|open>.png and gates-<mode>-q2-<place>.png.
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
    const page = await (await browser.newContext({ viewport: { width: 1100, height: 1000 } })).newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error' && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=' + mode);
    await page.waitForFunction(() => window.HH && HH.booted);
    const shots = {};
    for (const scene of ['shut', 'open']) {
      const r = await page.evaluate((scene) => {
        HH.runFrames(30); if (!HH.game.s) { HH.quickStart(); HH.runFrames(20); }
        const G = HH.game; G.hurtPlayer = () => {}; G.area = 'ow'; G.cave = null; G.s.frames = 3000;
        Object.assign(G.s.flags, { 'gtold:thorn': 1, 'gtold:channel': 1, 'gtold:shock': 1, 'gtold:fire': 1, chanTold: 1 });
        for (const k of Object.keys(G.s.flags)) if (k.startsWith('g:')) delete G.s.flags[k];
        G.teleport(10, 7, 40, 136); HH.runFrames(20); G.msg = null;
        const rm = G.room; rm.ice = null; rm.source = null;
        for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) rm.set(tx, ty, '.');
        for (const ty of [2, 6]) { rm.set(1, ty, 'R'); rm.set(5, ty, 'R'); }
        for (let ty = 1; ty <= 9; ty++) { rm.set(7, ty, 'W'); rm.set(8, ty, 'W'); }
        for (const tx of [10, 11, 14]) rm.set(tx, 2, 'R');
        for (let tx = 10; tx <= 13; tx++) rm.set(tx, 4, 'C');
        rm.set(10, 8, 'R'); rm.set(14, 8, 'R');
        G.ents = G.ents.filter(e => !e.isEnemy);
        const GT = HH.gates, m = GT.place([
          { k: 'thorn', at: [[2, 2], [3, 2], [4, 2]] }, { k: 'thorn', at: [[2, 6], [3, 6], [4, 6]] },
          { k: 'channel', dir: 'v', at: [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(y => [[7, y], [8, y]]) },
          { k: 'shock', rod: [14, 4], at: [[12, 2], [13, 2]] }, { k: 'fire', bowls: [[11, 8], [13, 8]], at: [[12, 8]] },
        ]);
        G.player.x = 48; G.player.y = 140;
        if (scene === 'open') {
          GT.hit('fire', 3, 2); GT.hit('poison', 3, 6); GT.hit('frost', 7, 4); GT.hit('shock', 14, 4); GT.hit('fire', 11, 8); GT.hit('fire', 13, 8);
          HH.runFrames(22); G.player.x = 120; G.player.y = 76;
        }
        HH.runFrames(2); G.msg = null; HH.runFrames(1);
        const sprites = G.ents.filter(e => e.itemKind === 'gate');
        return { states: m.list.map(g => g.st).join(','), sprites: sprites.length, feet: sprites.map(e => e.footY).join(','), ice: rm.ice ? rm.ice.size : 0 };
      }, scene);
      if (r.sprites !== 4) fail(`${mode} ${scene}: ${r.sprites} gate sprites, wanted 4`);
      if (r.feet !== '47,111,79,143') fail(`${mode} ${scene}: depth ${r.feet}`);
      if (scene === 'open' && (r.states !== 'burn,wilt,shut,rise,rise' || r.ice !== 18)) fail(`${mode} open: ${r.states}, ice ${r.ice}`);
      await page.waitForTimeout(mode === 'ultra' || mode === 'modern' ? 500 : 80);
      const bb = await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].filter(c => c.getBoundingClientRect().width > 300).map(c => c.getBoundingClientRect())[0]; return { x: c.x, y: c.y, width: c.width, height: c.height }; });
      shots[scene] = await page.screenshot({ path: path.join(outDir, `gates-${mode}-${scene}.png`), clip: bb });
    }
    if (Buffer.compare(shots.shut, shots.open) === 0) fail(mode + ': opening changed nothing on screen');
    // Quest 2's gates where they stand: the summit screen (a dead gate and a channel on its edges),
    // braziers before a cave, the swamp channel, and braziers in a vault doorway
    const PLACES = [['summit', 14, 1], ['cave', 18, 0], ['swamp', 1, 10], ['vault', 'v5', 'G'], ['cq0'], ['cq1'], ['cq2'], ['cqcave']];
    for (const pl of PLACES) {
      const r = await page.evaluate((pl) => {
        let cq = null;
        if (pl[0].startsWith('cq')) { // Custom Quest (E4c): the seed's gates on the land and before a cave
          const C = HH.custom, code = C.encode(C.defaults(), 'GATEA1');
          HH.saves.startFrom(C.newSave('GATE', code)); HH.runFrames(10);
          const Q = HH.game.Q, keys = Object.keys(Q.elEdges);
          if (pl[0] === 'cqcave') { const c = Object.values(Q.caves).find(x => x.elGate); cq = c.at; }
          else { const [sx, sy, d] = keys[+pl[0][2]].split(','); cq = [+sx + (d === 'right'), +sy + (d === 'down')]; }
        } else { HH.quickStart({ quest: 2 }); HH.runFrames(10); }
        const G = HH.game; G.hurtPlayer = () => {}; G.msg = null;
        Object.assign(G.s.flags, { 'gtold:thorn': 1, 'gtold:channel': 1, 'gtold:shock': 1, 'gtold:fire': 1, chanTold: 1 });
        if (pl[0] === 'vault') { G.area = 'dungeon'; G.vault = { n: 5, def: G.Q.vaults[5], ret: { sx: 27, sy: 8 }, cleared: {}, solved: {} }; const [vx, vy] = G.Q.vaults[5].under.remap[HH.quests.VAULTS_Q2[5].letters[pl[2]]].split(',').map(Number); /* the fire gate's room, by its letter (67_vaults_q2.js) */ G.sx = vx; G.sy = vy; G.enterRoom(HH.dungeon.makeRoom(5, vx, vy)); G.player.x = 48; G.player.y = 64; }
        else if (cq) { G.teleport(cq[0], cq[1], 120, 120); }
        else { G.teleport(pl[1], pl[2], 120, 120); }
        HH.runFrames(20); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null; HH.runFrames(2);
        const m = HH.gates.of(G.room);
        return { gates: m ? m.list.map(g => g.k).join(',') : '', sprites: G.ents.filter(e => e.itemKind === 'gate').length, at: G.sx + ',' + G.sy + ' ' + G.room.screen?.info?.biome };
      }, pl);
      if (!r.gates) fail(mode + ' ' + pl[0] + ': no gate'); 
      await page.waitForTimeout(mode === 'ultra' || mode === 'modern' ? 500 : 80);
      const bb = await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].filter(c => c.getBoundingClientRect().width > 300).map(c => c.getBoundingClientRect())[0]; return { x: c.x, y: c.y, width: c.width, height: c.height }; });
      await page.screenshot({ path: path.join(outDir, `gates-${mode}-q2-${pl[0]}.png`), clip: bb });
      console.log('  ' + mode + ' ' + pl[0] + ': ' + r.gates + ' (' + r.sprites + ' sprites) at ' + r.at);
    }
    if (errors.length) fail(mode + ': console errors: ' + errors.slice(0, 3).join(' | '));
    await page.close();
  }
} finally { await browser.close(); }
console.log(failed ? `gates browser: ${failed} failed` : 'gates browser: all passed');
process.exit(failed ? 1 : 0);
