// Ultra graphics prototype checks: an overworld screen with enemies (hand-built models, cast
// shadows, reflections, weather) and vault rooms (bump-lit floors, embers), on desktop and phone.
// Screenshots go to tests/out/ultra-*.png. Also times the Ultra frame at 4x CPU throttle.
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
const only = process.env.U_ONLY;
let failures = 0;
const fail = (m) => { failures++; console.log('  FAIL ' + m); };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const devs = { desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
try {
  for (const [name, dev] of Object.entries(devs)) {
    if (only && only !== name) continue;
    const ctx = await browser.newContext(dev);
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=ultra');
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = async (label) => { const b = await page.evaluate(() => { const r = document.getElementById('hd').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); await page.screenshot({ path: path.join(outDir, `ultra-${name}-${label}.png`), clip: name === 'desktop' ? b : undefined }); };
    // runFrames advances the game; Ultra particles use real time, so also wait a little
    const run = async (n, pad) => { await page.evaluate(([n, pad]) => HH.runFrames(n, pad), [n, pad || null]); };
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(outDir, `ultra-${name}-title.png`) });
    await page.evaluate(() => HH.quickStart());
    await run(30);
    const st = await page.evaluate(() => ({ gfx: HH.options.gfx, ok: HH.hd.ok, active: HH.hd.active, ultra: HH.hd.isUltra }));
    if (!st.active || !st.ultra) fail(`${name}: ultra not active ${JSON.stringify(st)}`);
    const scene = async (label, setup, frames, arg) => {
      await page.evaluate(setup, arg);
      for (let i = 0; i < (frames || 6); i++) { await run(10); await page.waitForTimeout(60); }
      await shot(label);
    };
    await scene('start', () => {});
    await scene('enemies', () => {
      const G = HH.game, p = G.player;
      for (const [t, v, dx, dy] of [['tusk', 0, 40, 0], ['tusk', 1, -40, 16], ['spid', 0, 24, 40], ['seed', 1, -24, -32], ['crab', 0, 56, -24], ['bat', 0, -56, -10]]) {
        const e = new HH.Enemy(t, v, Math.max(16, Math.min(208, p.x + dx)), Math.max(16, Math.min(128, p.y + dy))); e.spawnT = 0; G.spawn(e);
      }
      p.dir = 'right';
    }, 4);
    await run(1, { A: true }); await run(3);
    await shot('swing');
    if (name === 'desktop') {
      // a lake screen and other biomes for water reflections and weather
      for (const b of ['lake', 'forest', 'graveyard', 'summit', 'volcano', 'desert', 'swamp']) {
        const ok = await page.evaluate((b) => {
          const G = HH.game;
          for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const sc = G.ow.get(x, y); if (sc && sc.biome === b) { G.sx = x; G.sy = y; G.enterRoom(G.makeRoom(x, y)); let best = null; for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) { const ch = G.room.get(tx, ty), k = ch == null ? 'ground' : HH.world.tt(ch).k; if (k === 'ground' || k === 'sand') { const d = Math.abs(tx - 7.5) + Math.abs(ty - 5); if (!best || d < best[2]) best = [tx, ty, d]; } } if (best) { G.player.x = best[0] * 16; G.player.y = best[1] * 16; } G.ents = G.ents.filter(e => !e.isEnemy); return true; } }
          return false;
        }, b);
        if (ok) await scene('ow-' + b, () => {}, 8);
      }
      // vault 1: entry and the rooms with Bonewalkers, Coilsnakes, Mireblobs, Kobolds and Batwraiths
      await page.evaluate(() => { const G = HH.game; HH.dungeon.open(1, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); });
      await run(20);
      await shot('vault1');
      // one room per enemy type that has a model, across the vaults
      const rooms = await page.evaluate(() => {
        const G = HH.game, want = new Set(['bone', 'snake', 'blob', 'kobold', 'wraith', 'bat', 'blobs']), out = [];
        for (let n = 1; n <= 9 && want.size; n++) {
          const def = G.Q.vaults[n]; if (!def) continue;
          for (const k in def.rooms) { const t = (def.rooms[k].e || []).map(e => e[0]).find(t => want.has(t)); if (t) { want.delete(t); out.push([n, k, t]); } }
        }
        return out;
      });
      for (const [n, r, t] of rooms) {
        await scene('vault-' + t, ([n, r]) => { const G = HH.game; if (!G.vault || G.vault.n !== n) { HH.dungeon.open(n, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); HH.runFrames(20); } const [x, y] = r.split(',').map(Number); G.sx = x; G.sy = y; G.enterRoom(HH.dungeon.makeRoom(n, x, y)); G.player.x = 120; G.player.y = 128; for (const e of G.ents) if (e.isEnemy) e.spawnT = 0; }, 6, [n, r]);
      }
      // less common enemies arrive in bubbles that hatch: mid-spawn, then just after the pop
      await page.evaluate(() => { const G = HH.game; HH.dungeon.open(3, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); HH.runFrames(20); G.hurtPlayer = () => {}; });
      await page.evaluate(() => {
        const G = HH.game;
        G.ents = G.ents.filter(e => !e.isEnemy);
        [['wrap', 60, 60], ['bulwark', 120, 50], ['cinder', 180, 60], ['gulper', 90, 100], ['tusk', 150, 100]].forEach(([t, x, y], i) => { const e = new HH.Enemy(t, 0, x, y); e.spawnT = 14 + i * 2; G.spawn(e); });
        G.player.x = 120; G.player.y = 136;
      });
      await run(4); await page.waitForTimeout(80); await shot('bubbles');
      await run(16); await page.waitForTimeout(80); await shot('hatch');
      // a gallery of the other enemy and trap models, posed in their key states and held still
      await page.evaluate(() => { const G = HH.game; HH.dungeon.open(2, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); HH.runFrames(20); G.hurtPlayer = () => {}; });
      await scene('gallery', () => {
        const G = HH.game;
        G.ents = G.ents.filter(e => !e.isEnemy);
        const list = [
          ['lurk', { phase: 'walk', hidden: false, dir: 'down' }], ['lurk', { phase: 'mound', hidden: false, timer: 4 }], ['sleep', { wake: 0, dir: 'down' }], ['sleep', { wake: 0, dir: 'right' }], ['peek', { phase: 'up', hidden: false, timer: 38 }],
          ['peek', { phase: 'ripple', hidden: false, timer: 14 }], ['slider', { phase: 'wait' }], ['wailer', {}], ['grasp', { phase: 'reach', hidden: false, timer: 100 }], ['bulwark', { dir: 'down' }],
          ['bulwark', { dir: 'left' }], ['gulper', { dir: 'down' }], ['wrap', { dir: 'down' }], ['wrap', { dir: 'right' }], ['boing', {}],
          ['rockfall', {}], ['hexmage', { phase: 'in', hidden: false, timer: 26, dir: 'down' }], ['gazer', { cool: 10 }], ['cinder', { air: 6 }], ['cinder', { air: 0, wait: 4 }],
        ];
        list.forEach(([t, o], i) => {
          const x = 40 + (i % 5) * 40, y = 32 + Math.floor(i / 5) * 28;
          const e = new HH.Enemy(t, 0, x, y); e.spawnT = 0; Object.assign(e, o); e.x = x; e.y = y; e.update = function () { this.t++; };
          G.spawn(e);
        });
        G.player.x = 24; G.player.y = 140;
      }, 6);
      // each boss in a vault room
      for (const b of ['gorgle', 'coilhead', 'twin', 'tyrant', 'devil', 'eyestalk', 'storm', 'warden', 'gast']) {
        await scene('boss-' + b, (b) => {
          const G = HH.game;
          G.ents = G.ents.filter(e => !e.isEnemy);
          const e = new HH.Enemy(b, 0, 112, 48); e.spawnT = 0; G.spawn(e);
          if (b === 'eyestalk') { e.open = 2; e.timer = 9999; }
          if (b === 'gast') { e.reel = 9999; }
          if (b === 'gorgle') e.cool = 40;
          G.player.x = 120; G.player.y = 136;
        }, 6, b);
      }
    }
    // animation time follows game frames (so GAME SPEED slows the drawing too), not the wall clock
    const clk = await page.evaluate(async () => {
      HH.runFrames(1); const t0 = HH.hd.t;
      await new Promise(r => setTimeout(r, 300)); HH.runFrames(1); const still = HH.hd.t - t0;
      HH.runFrames(60); return { still, sec: HH.hd.t - t0 };
    });
    if (Math.abs(clk.still - 1 / 60) > 1e-6 || Math.abs(clk.sec - 61 / 60) > 1e-6) fail(`${name}: HD clock not on game frames ${JSON.stringify(clk)}`);
    // Left-handed in every facing, checked from the geometry. The hero's left is the facing turned 90
    // degrees anticlockwise on screen: south -> screen right, north -> screen left, east -> north (the
    // far side), west -> south (the near side). The arm that swings the sword must be on that side (by
    // its x facing south and north; drawn behind the body for the far side, in front for the near
    // one), and the other arm's hand must be on the shield, so it never floats.
    const hand = await page.evaluate(() => {
      const G = HH.game, p = G.player, GL = HH.hdgl, S = HH.hdpaint.S, names = new Map(Object.entries(S).map(([k, v]) => [v, k]));
      Object.assign(G.s.items, { shield: 2, ring: 0, glove: 0, boots: 0, bracer: 0, feather: 0, lantern: 0, sword: 1 });
      const rec = (dir, pose) => {
        p.dir = dir; p.x = 112; p.y = 72; p.jumpT = 0; p.carry = null; p.inv = 0; p.swimming = false;
        p.state = pose.state; p.timer = pose.timer || 0; p.moving = !!pose.moving; p.anim = pose.anim || 0; p.hdShield = pose.shield; p.hdShieldF = HH.frame;
        const out = [], draw = GL.draw;
        GL.draw = (s, x, y, o) => { o = o || {}; out.push({ n: names.get(s) || '?', s, x, y, rot: o.rot || 0, sy: o.sy === undefined ? 1 : o.sy }); };
        try { HH.hd.drawHeroForTest(p, p.x, p.y, 0, 0); } finally { GL.draw = draw; }
        return out;
      };
      const LEFT = { down: [1, 0], up: [-1, 0], right: [0, -1], left: [0, 1] };
      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      // an arm's hand: from the shoulder, down the arm (the sprite hangs along +y before its turn)
      const handOf = (d) => { const L = (d.s.h - d.s.ay - 1.3) * d.sy; return [d.x - Math.sin(d.rot) * L, d.y + Math.cos(d.rot) * L]; };
      const bad = [], c = () => p.x + 8;
      const POSES = [{ state: 'walk', shield: 1 }, { state: 'walk', shield: 1, moving: true, anim: 5 }, { state: 'walk', shield: 0.6 }, { state: 'walk', shield: 0.3 }]
        .concat([1, 2, 3, 4, 6, 9].map(t => ({ state: 'attack', timer: t, shield: 0 })));
      for (const dir of ['down', 'up', 'right', 'left']) for (const pose of POSES) {
        const l = rec(dir, pose), tag = dir + ' ' + pose.state + (pose.timer || '') + '/' + pose.shield;
        const torso = l.findIndex(d => d.n.startsWith('h_torso')), arms = l.map((d, i) => ({ d, i })).filter(a => a.d.n === 'h_arm');
        if (arms.length !== 2) { bad.push(tag + ': ' + arms.length + ' arms'); continue; }
        const side = (a) => LEFT[dir][0] ? Math.sign(a.d.x - c()) : (a.i < torso ? -1 : 1); // +1: screen right, or near
        const leftSide = LEFT[dir][0] || LEFT[dir][1];
        let swordArm = null;
        if (pose.state === 'attack') {
          const want = wrap(p.swingAngle() * Math.PI / 180 - Math.PI / 2);
          swordArm = arms.find(a => Math.abs(wrap(a.d.rot - want)) < 1e-6);
          if (!swordArm) bad.push(tag + ': no arm follows the blade');
          else if (side(swordArm) !== leftSide) bad.push(tag + ': sword in the right hand');
        }
        const sh = l.find(d => d.n.startsWith('h_shield'));
        if (!sh) { bad.push(tag + ': no shield'); continue; }
        const other = swordArm ? arms.find(a => a !== swordArm) : arms.find(a => side(a) === -leftSide);
        const [hx, hy] = handOf(other.d), w = sh.s.w * 0.5, h = sh.s.h * 0.5;
        if (side(other) !== -leftSide) bad.push(tag + ': shield arm on the left');
        if (Math.abs(hx - sh.x) > w + 0.5 || Math.abs(hy - sh.y) > h + 0.5) bad.push(tag + ': shield not in hand (' + (hx - sh.x).toFixed(1) + ', ' + (hy - sh.y).toFixed(1) + ')');
      }
      return bad;
    });
    if (hand.length) fail(`${name}: handedness: ` + hand.slice(0, 8).join(' | '));
    // Depth (z) order from the 3D rig. Each part's depth toward the viewer is the world y of its point
    // in the hero's frame, and turning to face the opposite way turns that frame 180 degrees about the
    // vertical axis, so for the same pose every depth must be the exact negative (and a part behind
    // the body must come in front of it). The parts must then be drawn far to near, as the sprites
    // actually reach the screen: e.g. the stowed shield, on the far side facing west, under the scarf.
    const depth = await page.evaluate(() => {
      const G = HH.game, p = G.player, GL = HH.hdgl, S = HH.hdpaint.S, names = new Map(Object.entries(S).map(([k, v]) => [v, k]));
      Object.assign(G.s.items, { shield: 2, ring: 1, glove: 0, boots: 0, bracer: 0, feather: 0, lantern: 1, sword: 1 });
      const rec = (dir, pose) => {
        p.dir = dir; p.x = 112; p.y = 72; p.jumpT = 0; p.carry = null; p.inv = 0; p.swimming = false;
        p.state = pose.state; p.timer = pose.timer || 0; p.moving = !!pose.moving; p.anim = pose.anim || 0; p.hdShield = pose.shield; p.hdShieldF = HH.frame;
        const out = [], draw = GL.draw;
        GL.draw = (s) => out.push(names.get(s) || '?');
        try { HH.hd.drawHeroForTest(p, p.x, p.y, 0, 0); } finally { GL.draw = draw; }
        return { drawn: out, order: HH.hd.heroOrder.map(e => Object.assign({}, e)) };
      };
      const bad = [], OPP = [['down', 'up'], ['right', 'left']];
      const POSES = [{ state: 'walk', shield: 1 }, { state: 'walk', shield: 0.6 }, { state: 'walk', shield: 0.3 }, { state: 'walk', shield: 0 }]
        .concat([1, 3, 6, 9].map(t => ({ state: 'attack', timer: t, shield: 0 })));
      const FIRST = { shield: 'h_shield', scarf: 'h_scarf', torso: 'h_torso', lantern: 'h_lantern' };
      for (const pose of POSES) for (const [d1, d2] of OPP) {
        const A = rec(d1, pose), B = rec(d2, pose), tag = d1 + '/' + d2 + ' ' + pose.state + (pose.timer || '') + '/' + pose.shield;
        for (const [R, dir] of [[A, d1], [B, d2]]) {
          // drawn far to near: groups (behind, body, in front) in turn, by depth within each
          for (let i = 1; i < R.order.length; i++) { const x = R.order[i - 1], y = R.order[i]; if (x.g > y.g || (x.g === y.g && x.d > y.d + 1e-9)) bad.push(dir + ' ' + tag + ': ' + y.key + ' drawn after ' + x.key + ' out of depth order'); }
          // and the sprites reach the screen in that order
          const at = (k) => R.drawn.findIndex(n => n.startsWith(FIRST[k]));
          const keys = R.order.map(e => e.key).filter(k => FIRST[k] && at(k) >= 0);
          for (let i = 1; i < keys.length; i++) if (at(keys[i - 1]) > at(keys[i])) bad.push(dir + ' ' + tag + ': ' + keys[i] + ' reached the screen before ' + keys[i - 1]);
        }
        const mapB = new Map(B.order.map(e => [e.key, e]));
        for (const a of A.order) {
          const b = mapB.get(a.key); if (!b) { bad.push(tag + ': ' + a.key + ' missing facing ' + d2); continue; }
          if (Math.abs(a.d + b.d) > 1e-9) bad.push(tag + ': ' + a.key + ' depth ' + a.d.toFixed(2) + ' vs ' + b.d.toFixed(2) + ' (not inverted)');
          if (a.g !== 1 && Math.abs(a.d) > 1e-9 && a.key !== 'armL' && a.key !== 'armR' && a.g + b.g !== 2) bad.push(tag + ': ' + a.key + ' on the same side of the body both ways');
        }
      }
      // the case that was wrong: facing west the stowed shield is on the far side, under the scarf
      const w = rec('left', { state: 'attack', timer: 3, shield: 0 }).drawn, e = rec('right', { state: 'attack', timer: 3, shield: 0 }).drawn;
      const ix = (l, n) => l.findIndex(x => x.startsWith(n));
      if (!(ix(w, 'h_shield') < ix(w, 'h_scarf'))) bad.push('west: stowed shield drawn over the scarf');
      if (!(ix(e, 'h_shield') > ix(e, 'h_torso'))) bad.push('east: stowed shield (near side) drawn under the body');
      return bad;
    });
    if (depth.length) fail(`${name}: depth order: ` + depth.slice(0, 8).join(' | '));
    // the shield is raised while it can block, and stowed for a sword stroke (HD rig)
    const sh = await page.evaluate(() => {
      const G = HH.game, p = G.player; G.s.items.shield = 1; HH.setState('play');
      p.state = 'walk'; p.dir = 'down'; p.hdShield = 0; HH.runFrames(12);
      const up = p.hdShield, parts = !!HH.hd.api.P.S.h_shield1_f && !!HH.hd.api.P.S.h_shield2_s && !!HH.hd.api.P.S.h_leg_dash;
      p.startAttack(); HH.runFrames(6); const swing = p.hdShield;
      HH.runFrames(30); return { up, swing, after: p.hdShield, parts };
    });
    if (!sh.parts || sh.up !== 1 || sh.swing > 0.2 || sh.after !== 1) fail(`${name}: shield raise/stow ${JSON.stringify(sh)}`);
    if (errors.length) fail(`${name}: console: ` + errors.slice(0, 5).join(' | '));
    await ctx.close();
  }
  if (!only || only === 'perf') {
    const ctx = await browser.newContext(devs.phone);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?gfx=ultra');
    await page.waitForFunction(() => window.HH && HH.booted);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => HH.quickStart());
    await page.waitForTimeout(1500);
    await page.evaluate(() => { HH.input.forced = null; HH.perf.avg = 0; HH.perf.upd = 0; HH.perf.ren = 0; });
    const dirs = ['right', 'down', 'left', 'up'];
    for (let i = 0; i < 8; i++) { await page.evaluate((d) => { HH.input.forced = { [d]: true, A: (HH.frame >> 3) % 2 === 0 }; }, dirs[i % 4]); await page.waitForTimeout(500); }
    const perf = await page.evaluate(() => ({ avg: HH.perf.avg, ren: HH.perf.ren, fps: HH.perf.fps, ultra: HH.hd.isUltra }));
    console.log(`  ultra frame (4x throttle, CPU side, software GL): ${perf.avg.toFixed(2)} ms (render ${perf.ren.toFixed(2)}), ultra ${perf.ultra}`);
    // Software WebGL rasterises on the CPU, so this mostly measures Ultra's extra full-screen pixel work
    // (shadow composite, sunbeams, fog, grain), which a phone GPU does cheaply. A CPU profile shows the
    // game's own script is a small share. This is a regression guard only; real phones are the true test.
    if (perf.avg >= 25) fail('ultra frame ' + perf.avg.toFixed(2) + ' ms >= 25 ms (software GL, 4x throttle)');
    if (errors.length) fail('perf run errors: ' + errors.join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? `ultra tests: ${failures} failed` : 'ultra tests: all passed');
process.exit(failures ? 1 : 0);
