// Wardens in the browser, in Classic, Modern, Ultra and Blocky (Dunecoil asleep, posed, in its fight and on its Field Notes page): each lair draws with its health bar, the
// fights' moves and the fallen mark draw without console errors, Ultra paints each model, and the
// guardian song plays. Screenshots go to tests/out/warden-<mode>-<state>.png.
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
    const shot = (label) => page.screenshot({ path: path.join(outDir, `warden-${mode}-${label}.png`) });
    const r = await page.evaluate(() => {
      const G = HH.game, [x, y] = G.Q.wardenSites.reedmaw;
      G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.player.x = 112; G.player.y = 128; G.msg = null;
      G.enterRoom(G.makeRoom(x, y)); HH.runFrames(40);
      const w = G.ents.find(e => e.type === 'reedmaw');
      return { toad: !!w, song: HH.audio.want(), model: !HH.hd || !HH.hd.isUltra || HH.hdmodels.ready('reedmaw', w.pal) };
    });
    if (!r.toad) fail(`${mode}: no Reedmaw`);
    if (r.song !== 'boss') fail(`${mode}: song ${r.song}`);
    if (!r.model) fail(`${mode}: Ultra model not painted`);
    await shot('sit');
    await page.evaluate(() => { const G = HH.game, w = G.ents.find(e => e.type === 'reedmaw'); w.x = 104; w.y = 32; w.tdir = 'down'; w.state = 'puff'; w.timer = 1; HH.runFrames(12); });
    await shot('lash');
    await page.evaluate(() => { const G = HH.game, w = G.ents.find(e => e.type === 'reedmaw'); G.player.x = 40; G.player.y = 120; w.state = 'crouch'; w.timer = 1; HH.runFrames(24); });
    await shot('leap');
    await page.evaluate(() => { const G = HH.game, w = G.ents.find(e => e.type === 'reedmaw'); w.state = 'sit'; w.timer = 999; w.hp = 1; w.inv = 0; w.hit(1, 0, 0, 'sword'); HH.runFrames(80); G.msg = null; HH.runFrames(1); });
    await shot('down');
    // the other wardens: a move or two each
    const MOVES = {
      galebeak: [['gust', 'w.state="gust";w.timer=999;w.x=96;w.y=48;w.air=20'], ['grounded', 'w.state="down";w.timer=999;w.air=0;w.x=100;w.y=56']],
      brinehorn: [['spit', 'w.x=88;w.y=36;w.hidden=false;w.state="spit";w.timer=999']],
      cinderback: [['roll', 'w.state="roll";w.timer=999;w.vx=1.5;w.vy=1;w.bounces=0;w.x=96;w.y=40'], ['flipped', 'w.state="flip";w.timer=999;w.x=96;w.y=40']],
    };
    for (const [id, moves] of Object.entries(MOVES)) {
      const q = await page.evaluate((id) => {
        const G = HH.game, [x, y] = G.Q.wardenSites[id];
        G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.player.x = 112; G.player.y = id === 'brinehorn' ? 80 : 136; G.msg = null;
        G.enterRoom(G.makeRoom(x, y)); HH.runFrames(40); G.msg = null;
        const w = G.ents.find(e => e.type === id);
        return { here: !!w, song: HH.audio.want(), model: !HH.hd || !HH.hd.isUltra || HH.hdmodels.ready(id, w.pal) };
      }, id);
      if (!q.here) fail(`${mode}: no ${id}`);
      if (q.song !== 'boss') fail(`${mode} ${id}: song ${q.song}`);
      for (const [label, code] of moves) {
        await page.evaluate(({ id, code }) => { const G = HH.game, w = G.ents.find(e => e.type === id); eval(code); w.inv = 0; HH.runFrames(6); G.msg = null; HH.runFrames(1); }, { id, code });
        await shot(id + '-' + label);
      }
      const m = await page.evaluate((id) => { const w = HH.game.ents.find(e => e.type === id); return !HH.hd || !HH.hd.isUltra || HH.hdmodels.ready(id, w.pal); }, id);
      if (!m) fail(`${mode}: ${id} Ultra model not painted`);
    }
    // Dunecoil: its sleeping lair, its poses, its fight (W3b), and its Field Notes page
    const dc = await page.evaluate(() => {
      const G = HH.game, [x, y] = G.Q.wardenSites.dunecoil;
      G.s.frames = 3000; // calm weather
      G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.player.x = 112; G.player.y = 136; G.msg = null;
      G.enterRoom(G.makeRoom(x, y)); HH.runFrames(20); G.msg = null; HH.runFrames(1);
      return { foes: G.ents.filter(e => e.isEnemy && !e.dead).length, decals: G.ents.filter(e => e.decal).map(e => e.spr).sort().join(',') };
    });
    if (dc.foes || dc.decals !== 'dc_hollow,dc_skin') fail(`${mode}: Dunecoil's sleeping lair: ${JSON.stringify(dc)}`);
    await shot('dunecoil-asleep');
    const dp = await page.evaluate(() => {
      const G = HH.game, DC = HH.dunecoil;
      G.ents = G.ents.filter(e => !e.decal);
      G.spawn(new DC.Hole(76, 132)); G.spawn(new DC.Hole(176, 132)); G.spawn(new DC.Hole(130, 150)).glass = true;
      const w = G.spawn(new HH.Enemy('dunecoil', 0, 0, 0, { posed: 1, hx: 76, hy: 132, rise: 1, sway: 10 }));
      G.spawn(new HH.Enemy('dunecoil', 0, 0, 0, { posed: 1, hx: 176, hy: 132, rise: 0.65, sway: -6, mouth: 1 }));
      G.spawn(new HH.Enemy('dunecoil', 0, 0, 0, { posed: 1, state: 'under', rx: 64, ry: 44, hx: 64, hy: 44 }));
      G.spawn(new HH.Enemy('dunecoil', 0, 0, 0, { posed: 1, state: 'crack', rx: 200, ry: 44, hx: 200, hy: 44 }));
      G.player.x = 120; G.player.y = 60;
      for (let i = 0; i < 40 && HH.hd && HH.hd.isUltra && !HH.hdmodels.ready('dunecoil', w.pal); i++) HH.runFrames(2);
      HH.runFrames(3);
      return { model: !HH.hd || !HH.hd.isUltra || HH.hdmodels.ready('dunecoil', w.pal) };
    });
    if (!dp.model) fail(`${mode}: Dunecoil's Ultra model not painted`);
    await shot('dunecoil-poses');
    // W3b: the other four down, the lair wakes: it hunts below; then its fight's moments
    const df = await page.evaluate(() => {
      const G = HH.game, [x, y] = G.Q.wardenSites.dunecoil, DC = HH.dunecoil;
      for (const o of ['reedmaw', 'galebeak', 'brinehorn', 'cinderback']) G.s.flags['wd:' + o] = 1;
      G.s.flags['wdwake:dunecoil'] = 1; G.hurtPlayer = () => {};
      G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.player.x = 112; G.player.y = 136; G.msg = null;
      G.enterRoom(G.makeRoom(x, y)); HH.runFrames(90); G.msg = null; HH.runFrames(1);
      const w = G.ents.find(e => e.type === 'dunecoil' && !e.dead);
      const out = { state: w && w.state, health: HH.wardens.active() };
      G.ents = G.ents.filter(e => !e.isEnemy && !(e instanceof DC.Hole));
      const up = (hx, o) => { const h = G.spawn(new DC.Hole(hx, 132)); const e = G.spawn(new HH.Enemy('dunecoil', 0, 0, 0, Object.assign({ state: 'up', hx, hy: 132, rise: 1 }, o))); e.hole = h; e.timer = 9999; e.st = 200; return e; };
      const fz = up(44, {}); fz.inv = 0; fz.hit(2, 0, -1, 'arrow', { owner: 'player', el: 'frost' });
      const fs = up(100, {}); fs.burnT = 9999;
      const sd = up(156, {}); sd.hole.glass = true; sd.state = 'strand'; sd.timer = 9999;
      G.spawn(new DC.Hole(212, 132)); G.spawn(new HH.Enemy('dunecoil', 0, 0, 0, { posed: 1, hx: 212, hy: 132, rise: 1, mouth: 1, lx: -14, ly: 22 }));
      const dr = G.spawn(new DC.Decoy(fz, 196, 60)); dr.posed = 1; // Quest 2's decoys
      const dk = G.spawn(new DC.Decoy(fz, 56, 60)); dk.posed = 1; dk.state = 'crack';
      G.player.x = 120; G.player.y = 40;
      HH.runFrames(14); fz.inv = fs.inv = sd.inv = 0; HH.runFrames(1);
      out.frozen = !!(fz.elSt && fz.elSt.el === 'frost'); out.flames = G.ents.some(e => e.spr && /^stflame/.test(e.spr)); out.decoys = !dr.dead && !dk.dead;
      out.model = !HH.hd || !HH.hd.isUltra || (HH.hdmodels.ready('dunecoil', 'frozen') && HH.hdmodels.ready('dunecoil', fs.pal));
      return out;
    });
    if (df.state !== 'under' || !df.health || !df.frozen || !df.flames || !df.decoys || !df.model) fail(`${mode}: Dunecoil's fight: ${JSON.stringify(df)}`);
    await shot('dunecoil-fight');
    await page.evaluate(() => { const G = HH.game; G.ents = G.ents.filter(e => e.type !== 'dunecoil'); for (const o of ['reedmaw', 'galebeak', 'brinehorn', 'cinderback']) G.s.flags['wd:' + o] = 0; });
    await page.evaluate(() => {
      HH.lore.record('e', 'dunecoil'); HH.game.msg = null; HH.setState('book');
      const b = HH.states.book; b.tab = 'e'; b.sel.e = HH.lore.available().e.indexOf('dunecoil'); b.top.e = Math.max(0, b.sel.e - 3); HH.runFrames(3);
    });
    await shot('dunecoil-page');
    await page.evaluate(() => { HH.setState('play'); HH.runFrames(2); });
    if (errors.length) fail(`${mode}: console: ` + errors.slice(0, 4).join(' | '));
    console.log(`  ${mode}: ${JSON.stringify(r)}`);
    await page.close();
  }
} finally { await browser.close(); }
console.log(failed ? `wardens browser: ${failed} failed` : 'wardens browser: all passed');
process.exit(failed ? 1 : 0);
