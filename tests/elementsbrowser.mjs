// Elements (E1, E2) in the browser, in all four modes: each status draws on foes (and on a
// warden's Ultra model), elemental arrows fly with their glow, the arrow ring and the pause menu's
// arrow row draw, the Cragwell shop lays out its five wares, and a beast page shows the element
// marks, all without console errors. Modern and Ultra paint the elemental arrows and the marks. E2:
// a frozen, poisoned and stunned hero (ice block, an icon each), poison staining the water, a sixth ware (an antidote) and the menu's bottle row.
// E3a: pods, the swap and menu on them, an eight-ware shop. E3b: the world's sources, a boomerang carrying fire, an oiled blade, the smithy's oils.
// E3c: burning grass, an iced strip of pond, a charged pool, flaring embers and a frost vent's puff.
// Screenshots go to tests/out/elements-<mode>-<label>.png.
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
    const shot = (label) => page.screenshot({ path: path.join(outDir, `elements-${mode}-${label}.png`) });
    // four foes, one status each, and a fire arrow in flight
    const r = await page.evaluate(() => {
      HH.runFrames(30); HH.quickStart(); HH.runFrames(20);
      const G = HH.game, s = G.s, EL = HH.elements;
      s.items.bow = 1; s.arrows = 12; s.bSel = 'bow'; s.items.lens = 1;
      for (const el of EL.LIST) EL.add(el, 6);
      G.teleport(7, 7, 112, 128); HH.runFrames(40);
      G.ents.forEach(e => { if (e.isEnemy) e.dead = true; }); HH.runFrames(1);
      for (const [t, el, x] of [['tusk', 'fire', 40], ['bone', 'frost', 88], ['bulwark', 'shock', 136], ['blob', 'poison', 184]]) {
        const e = new HH.Enemy(t, 0, x, 80); e.spawnT = 0; e.hp = 99; G.spawn(e); EL.inflict(e, el, 'N'); e.elSt.t = 9999;
      }
      EL.equip('fire'); G.player.dir = 'up'; HH.runFrames(1, { B: true }); HH.runFrames(4);
      const arrow = G.ents.find(e => e.itemKind === 'arrow' && !e.dead);
      HH.runFrames(6);
      return { fx: G.ents.filter(e => e instanceof EL.StatusFx && !e.dead).length, arrow: !!(arrow && arrow.el === 'fire') };
    });
    if (r.fx !== 4) fail(`${mode}: ${r.fx} status pieces, not 4`);
    if (!r.arrow) fail(`${mode}: no fire arrow`);
    await shot('status');
    // a status on a warden (an Ultra model in Ultra)
    await page.evaluate(() => {
      const G = HH.game, [x, y] = G.Q.wardenSites.reedmaw;
      G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.player.x = 112; G.player.y = 136; G.msg = null;
      G.enterRoom(G.makeRoom(x, y)); HH.runFrames(40); G.msg = null;
      const w = G.ents.find(e => e.type === 'reedmaw'); w.state = 'sit'; w.timer = 999; HH.elements.inflict(w, 'frost', 'W'); w.elSt.t = 9999; HH.runFrames(8);
    });
    await shot('warden');
    // the arrow ring
    const ring = await page.evaluate(() => { HH.items.give('boom1'); HH.items.give('satchel'); HH.game.s.bSel = 'bow'; HH.setState('bswap'); HH.runFrames(1, { B: true }); HH.runFrames(1, { B: true, right: true }); HH.runFrames(1, { B: true }); return HH.stateName; });
    if (ring !== 'bswap') fail(`${mode}: swap state ${ring}`);
    await shot('ring');
    // the pause menu's arrow row
    const menu = await page.evaluate(() => {
      HH.runFrames(2); HH.setState('menu'); HH.runFrames(6);
      const m = HH.states.menu; m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf('bow');
      HH.runFrames(1, { A: true }); HH.runFrames(2); HH.runFrames(1, { right: true }); HH.runFrames(9);
      return m.zone;
    });
    if (menu !== 'quiver') fail(`${mode}: menu zone ${menu}`);
    await shot('menu');
    // the Cragwell shop with five wares
    const shop = await page.evaluate(() => {
      HH.setState('play'); HH.runFrames(2);
      const G = HH.game, s = G.s, sm = HH.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell');
      s.items.bombs = 1; s.items.letter = 1; s.shells = 300;
      G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(30); G.msg = null; HH.runFrames(2);
      return G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack' && !/_pods$/.test(e.item)).length; // card packs: 96_cards_collect.js; pods below
    });
    if (shop !== 5) fail(`${mode}: ${shop} wares in the Cragwell shop`);
    await shot('shop');
    // a beast page with its marks
    await page.evaluate(() => {
      HH.elements.learn('bulwark'); HH.lore.record('e', 'bulwark'); HH.setState('book');
      const b = HH.states.book; b.tab = 'e'; b.sel.e = b.list().indexOf('bulwark'); HH.runFrames(4);
    });
    await shot('notes');
    // E2: the hero frozen, poisoned and stunned at once (the ice block, the pieces, an icon each by the hearts),
    // poison washing off in the water as green rings, then the shop's sixth ware
    // (an antidote, once the hero has a bottle) and the pause menu's bottle row
    const e2 = await page.evaluate(() => {
      HH.setState('play'); HH.runFrames(2);
      const G = HH.game, s = G.s, HS = HH.herostatus, out = {};
      G.cave = null; G.area = 'ow'; G.teleport(7, 7, 120, 96); HH.runFrames(30); G.msg = null;
      G.ents.forEach(e => { if (e.isEnemy) e.dead = true; }); G.hurtPlayer = () => {};
      for (const el of ['frost', 'poison', 'shock']) { s.flags['st:' + el] = 1; HS.inflict(el); HS.sts()[el].t = HS.sts()[el].max = 9999; } HS.sts().frost.t = 6000; HS.sts().shock.t = 3000;
      HH.options.autoCure = false; s.hp = s.maxHp; HH.runFrames(4);
      out.fx = G.ents.filter(e => e instanceof HS.HeroFx && !e.dead).length;
      out.hud = G.hudExtra();
      return out;
    });
    if (e2.fx !== 1) fail(`${mode}: ${e2.fx} effects on the frozen hero`);
    if (!/^poison\d+,frost\d+,shock\d+\//.test(e2.hud)) fail(`${mode}: the HUD key does not show the status: ${e2.hud}`);
    await shot('frozen');
    const e2r = await page.evaluate(() => {
      const G = HH.game, HS = HH.herostatus; HS.clear();
      G.cave = null; G.area = 'ow'; G.teleport(26, 0, 96, 128); HH.runFrames(30); G.msg = null;
      G.ents.forEach(e => { if (e.isEnemy) e.dead = true; });
      G.spawn(new HS.Stain(6 * 16 + 8, 7 * 16 + 8)); HH.runFrames(14);
      return G.ents.filter(e => e instanceof HS.Stain).length;
    });
    if (e2r !== 1) fail(mode + ': no stain on the water');
    await shot('stain');
    const e2b = await page.evaluate(() => {
      const G = HH.game, s = G.s;
      HH.herostatus.clear(); HH.options.autoCure = true;
      HH.items.give('bottle'); HH.items.give('bottle'); s.bottles = ['water', 'empty']; s.bSel = 'bt1';
      const sm = HH.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell');
      G.cave = null; G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(30); G.msg = null; HH.runFrames(2);
      return G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack' && !/_pods$/.test(e.item)).map(e => e.item).join(',');
    });
    if (!/anti$/.test(e2b) || e2b.split(',').length !== 6) fail(`${mode}: the Cragwell shop with a bottle: ${e2b}`);
    await shot('shop6');
    const e2c = await page.evaluate(() => {
      HH.setState('menu'); HH.runFrames(6);
      const m = HH.states.menu; m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf('bt2'); HH.runFrames(9);
      return HH.items.name(HH.items.BSLOTS[m.sel]);
    });
    if (e2c !== 'EMPTY BOTTLE') fail(`${mode}: the menu's bottle row: ${e2c}`);
    await shot('bottles');
    await page.evaluate(() => { HH.setState('play'); HH.runFrames(2); });
    // E3a: filled pods. A poison cloud, burning ground and a frost blast on the field; the hold-B swap
    // and the pause menu's row on the pods; the Cragwell shop's eight wares, the pods in a lower row
    const e3 = await page.evaluate(() => {
      const G = HH.game, s = G.s, PD = HH.pods;
      G.cave = null; G.area = 'ow'; G.teleport(7, 7, 120, 136); HH.runFrames(30); G.msg = null;
      G.ents.forEach(e => { if (e.isEnemy) e.dead = true; }); G.hurtPlayer = () => {}; HH.runFrames(1);
      for (const el of ['poison', 'fire', 'frost', 'shock']) s.flags['st:' + el] = 1;
      G.spawn(new PD.ElBlast(48, 56, 'poison')); G.spawn(new PD.ElBlast(184, 56, 'fire')); HH.runFrames(30);
      G.spawn(new PD.ElBlast(116, 76, 'frost')); HH.runFrames(4);
      HH.herostatus.clear();
      return ['Gas', 'Ground', 'ElBlast'].map(k => G.ents.filter(e => e instanceof PD[k] && !e.dead).length).join(',');
    });
    if (e3 !== '1,1,1') fail(mode + ': pods on the field (gas, ground, blasts): ' + e3);
    await shot('pods');
    const e3b = await page.evaluate(() => {
      const G = HH.game, s = G.s, PD = HH.pods;
      HH.runFrames(300); G.ents.forEach(e => { if (e.itemKind === 'gas' || e.itemKind === 'fireground') e.dead = true; });
      PD.add('fire', 4); PD.add('frost', 2); PD.equip('fire'); s.bSel = 'bombs'; G.player.state = 'walk';
      HH.setState('bswap'); HH.runFrames(3, { B: true });
      return HH.states.bswap.rack() ? HH.elements.TYPES[HH.states.bswap.q] : 'none';
    });
    if (e3b !== 'fire') fail(mode + ': the swap on the pods: ' + e3b);
    await shot('podswap');
    const e3c = await page.evaluate(() => {
      HH.setState('play'); HH.runFrames(2); HH.setState('menu'); HH.runFrames(6);
      const m = HH.states.menu; m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf('bombs');
      HH.runFrames(1, { A: true }); HH.runFrames(2); HH.runFrames(1, { right: true }); HH.runFrames(9);
      return m.zone + ':' + m.rackId;
    });
    if (e3c !== 'quiver:bombs') fail(mode + ': the menu\'s pod row: ' + e3c);
    await shot('podmenu');
    const e3d = await page.evaluate(() => {
      const G = HH.game, s = G.s;
      HH.setState('play'); HH.runFrames(2); s.potion = 0;
      const sm = HH.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell');
      G.cave = null; G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(30); G.msg = null; HH.runFrames(2);
      return G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack').length;
    });
    if (e3d !== 8) fail(mode + ': the Cragwell shop: ' + e3d + ' wares');
    await shot('shop8');
    await page.evaluate(() => { HH.setState('play'); HH.runFrames(2); });
    // E3b: the four world sources, a boomerang carrying fire, a frost-oiled blade mid-swing (the A
    // slot shows the oil); the Cragwell smithy's four oils under the tempering
    const e3e = await page.evaluate(() => {
      const G = HH.game, s = G.s, SR = HH.sources;
      G.cave = null; G.area = 'ow'; G.teleport(7, 7, 120, 136); HH.runFrames(30); G.msg = null;
      G.ents.forEach(e => { if (e.isEnemy || e.itemKind === 'source') e.dead = true; }); HH.runFrames(1);
      [['G', 'fire', 'lantern', 3], ['R', 'frost', 'crystal', 6], ['R', 'shock', 'coil', 9], ['W', 'poison', 'bog', 12]].forEach(([ch, el, kind, tx]) => {
        G.setTile(tx, 4, ch, true); G.spawn(new SR.Source({ el, kind, tx, ty: 4 }));
      });
      s.items.boom = 2; s.items.sword = 2; s.flags.rangTold = 1; HH.oils.coat('frost'); s.hp = 1;
      const e = new HH.Enemy('tusk', 0, 120, 114); e.spawnT = 0; e.hp = 99; e.update = function () { this.t++; }; G.spawn(e);
      HH.runFrames(40); G.player.dir = 'up'; G.player.startAttack();
      const b = G.spawn(new HH.items.Boomerang(G.player, 0, -1, 2)); b.x = 72; b.y = 100; b.vx = -3.5; b.vy = 0; b.el = 'fire'; b.owner = 'player';
      HH.runFrames(4);
      return G.ents.filter(x => x instanceof SR.Source && !x.dead).length + ':' + (e.elSt ? e.elSt.el : '-');
    });
    if (e3e !== '4:frost') fail(mode + ': sources and the oiled blade: ' + e3e);
    await shot('sources');
    const e3f = await page.evaluate(() => {
      const G = HH.game;
      const sm = HH.quests.townBuildings().find(b => b.kind === 'smithy' && b.town === 'cragwell');
      G.cave = null; G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(30); G.msg = null; HH.runFrames(2);
      return G.ents.filter(e => e.shop && !e.dead && /_oil$/.test(e.item)).length;
    });
    if (e3f !== 4) fail(mode + ': the smithy\'s oils: ' + e3f);
    await shot('smithy');
    await page.evaluate(() => { HH.setState('play'); HH.runFrames(2); });
    // E3c: the world. Grass burning along a patch, a pond iced in a strip, a charged pool, embers
    // flaring, a frost vent puffing over the ground in front of it
    const e3g = await page.evaluate(() => {
      const G = HH.game, s = G.s, WE = HH.worldel;
      G.cave = null; G.area = 'ow'; G.teleport(7, 7, 120, 136); HH.runFrames(30); G.msg = null;
      G.ents.forEach(e => { if (e.isEnemy || e.itemKind === 'source' || e.itemKind === 'worldfx') e.dead = true; }); HH.runFrames(1);
      HH.herostatus.clear(); HH.oils.coat && (s.oil = null); s.flags.iceTold = 1;
      const r = G.room, idx = (x, y) => y * 16 + x;
      for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) r.set(tx, ty, '.');
      for (let ty = 2; ty < 4; ty++) for (let tx = 2; tx < 7; tx++) r.set(tx, ty, 'W');
      for (let ty = 2; ty < 4; ty++) for (let tx = 9; tx < 13; tx++) r.set(tx, ty, 'W');
      r.set(13, 6, 'R');
      r.grass = new Map([[idx(2, 7), { s: 2, t: 0 }], [idx(3, 7), { s: 1, t: 30 }], [idx(4, 7), { s: 1, t: 5 }], [idx(5, 7), { s: 0, t: 0 }], [idx(6, 7), { s: 0, t: 0 }], [idx(4, 8), { s: 0, t: 0 }]]);
      r.embers = new Map([[idx(8, 8), { out: false }], [idx(9, 8), { out: false }], [idx(10, 8), { out: true }]]);
      r.vent = { tx: 13, ty: 6, dx: -1, dy: 0 };
      const fx = G.spawn(new WE.WorldFx(r)); fx.t = WE.VENT_EVERY - WE.VENT_PUFF + 10 - 6;
      fx.flare = () => true; // both embers flaring for the picture (when each flares is in tests/worldel.mjs)
      G.hurtPlayer = () => {}; G.player.x = 184; G.player.y = 120;
      G.spawn(new HH.Projectile(16, 2 * 16, 4, 0, { owner: 'player', hits: true, dmg: 2, spr: 'arrow', pal: 'el_frost', kind: 'arrow', itemKind: 'arrow', el: 'frost' }));
      HH.runFrames(20);
      WE.electrify(r, 10, 3);
      HH.runFrames(6);
      return [[2, 3, 4, 5, 6].filter(x => WE.frozen(r, x, 2)).length, G.ents.filter(e => e instanceof WE.Charge && !e.dead).length, [...r.grass.values()].filter(g => g.s === 1).length, fx.puffing() ? 1 : 0].join(',');
    });
    if (!/^5,1,[1-9],1$/.test(e3g)) fail(mode + ': the world (ice, charge, burning grass, vent): ' + e3g);
    await shot('world');
    await page.evaluate(() => { HH.herostatus.clear(); HH.runFrames(2); });
    // E3d: weather on real screens in a storm: a downpour with shock in the puddles, a sandstorm's
    // circle of sight, a blizzard, the volcano spitting embers
    for (const biome of ['graveyard', 'desert', 'summit', 'volcano']) {
      const wx = await page.evaluate((biome) => {
        const G = HH.game, s = G.s, WX = HH.weather, M = G.Q.macro;
        for (const k of ['rain', 'sand', 'wind', 'blizzard', 'embers', 'chill']) s.flags['wx:' + k] = 1;
        let at = null;
        for (let sy = 0; sy < M.rows && !at; sy++) for (let sx = 0; sx < M.cols && !at; sx++) {
          if (M.biome[sy][sx] !== biome) continue;
          const r = G.makeRoom(sx, sy), info = r.screen && r.screen.info;
          if (info && !info.town && !(G.Q.wardenAt && G.Q.wardenAt(sx, sy)) && r.get(7, 7) !== null && !HH.world.tt(r.get(7, 7)).solid) at = [sx, sy];
        }
        G.cave = null; G.area = 'ow'; G.hurtPlayer = () => {}; s.hp = s.maxHp; G.dying = 0; HH.herostatus.clear();
        s.frames = (WX.CYCLE - WX.BIOME[biome].off) % WX.CYCLE + 500;
        G.teleport(at[0], at[1], 112, 112); HH.runFrames(40); G.msg = null;
        G.ents.forEach(e => { if (e.isEnemy) e.dead = true; }); HH.runFrames(1);
        HH.herostatus.clear(); G.player.chillT = 0;
        if (biome === 'graveyard') { const e = new HH.Enemy('kobold', 0, 150, 112); e.spawnT = 0; e.hp = 99; e.update = function () { this.t++; }; G.spawn(e); WX.puddle(150, 120); HH.runFrames(6); }
        if (biome === 'summit') { G.player.chillT = WX.CHILL; HH.runFrames(16); }
        if (biome === 'volcano') { for (const [x, y, t] of [[80, 90, 10], [150, 130, 25], [190, 70, 34]]) { const em = G.spawn(new WX.Ember(x, y)); em.t = t; } HH.runFrames(2); }
        HH.runFrames(4);
        const w = WX.at();
        if (HH.stateName !== 'play' || G.dying) return 'not in play: ' + HH.stateName + ' hp ' + s.hp;
        return w ? [w.biome, w.k, w.heavy, w.sand, w.blizzard, w.embers].join(',') : 'none';
      }, biome);
      const want = { graveyard: 'graveyard,1,true,0,false,false', desert: 'desert,1,false,1,false,false', summit: 'summit,1,false,0,true,false', volcano: 'volcano,1,false,0,false,true' }[biome];
      if (wx !== want) fail(`${mode}: ${biome} storm: ${wx}`);
      await shot('wx-' + biome);
    }
    await page.evaluate(() => { HH.game.s.frames = 2000 * 4800 + 3000; HH.herostatus.clear(); HH.runFrames(2); });
    // Modern and Ultra paint the elemental arrows and the marks
    if (mode === 'modern' || mode === 'ultra') {
      const painted = await page.evaluate(() => {
        const IC = HH.hdicons, out = [];
        for (const el of HH.elements.LIST) {
          if (!IC.paint('i_arrow', HH.elements.PAL[el], false, 0, 16, 16)) out.push('arrow ' + el);
          if (!IC.paint('elg_' + el, HH.elements.PAL[el], false, 0, 8, 8)) out.push('mark ' + el);
          if (!IC.paint('i_oil', HH.elements.PAL[el], false, 0, 16, 16)) out.push('oil ' + el);
        }
        return out;
      });
      if (painted.length) fail(`${mode}: not painted: ${painted.join(', ')}`);
    }
    if (errors.length) fail(`${mode}: console errors: ${errors.slice(0, 3).join(' | ')}`);
    console.log(`  ${mode}: ${JSON.stringify({ fx: r.fx, ring, menu, shop, e2: e2.fx, e2b, e3, e3d })}`);
    await page.close();
  }
} finally { await browser.close(); }
console.log(failed ? `elements browser: ${failed} failed` : 'elements browser: all passed');
process.exit(failed ? 1 : 0);
