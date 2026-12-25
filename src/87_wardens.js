// Wardens in play (data and quest hooks: 62_wardens.js; Reedmaw itself: 76_reedmaw.js).
//  - A warden waits on its lair screen until it falls. The edges stay open, so you can flee; a warden
//    you leave is whole again when you come back.
//  - Neighbouring screens show signs of it (a trail), with a warning the first time, and the lair
//    gives a line as you step in. During the fight its health shows at the top of the play area,
//    and the guardian music plays.
//  - A fallen warden stays down (flag 'wd:id'): its screen goes quiet and keeps a mark. It leaves its
//    charm and a lump of warden ore for the Cragwell smith.
//  - Bounties: each living warden has a WANTED poster on the town notice boards. Reading it adds the
//    warden's Field Notes page; reading a board after the win pays the bounty (flag 'wdb:id').
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, QS = HH.quests;
const WD = HH.wardens = {};
const W = (id) => QS.WARDENS[id];

// ---------- items: the charms (worn later, see the plan) and warden ore ----------
const D = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
D('i_charm', (p) => {
  p.line(5, 1, 8, 4, 3); p.line(11, 1, 8, 4, 3); // cord
  p.disc(8, 9, 5, 2); p.outline(1);
  p.disc(8, 9, 2.4, 3); p.px(7, 8, 1);
});
D('i_ore', (p) => {
  p.ell(8, 10, 6, 4.5, 2); p.ell(6, 7, 3.5, 3, 2); p.outline(1);
  for (const [x, y] of [[5, 7], [9, 9], [11, 11], [6, 11]]) p.px(x, y, 3);
});
// The mark a fallen Reedmaw leaves: a sunken mound of mud and broken reeds. 32x16.
D('wdmark_reedmaw', (p) => {
  p.ell(16, 11, 14, 4.5, 2); p.outline(1);
  for (const x of [6, 11, 20, 26]) { p.line(x, 9, x - 2, 2, 3); p.px(x - 2, 1, 1); }
  for (const [x, y] of [[9, 12], [16, 10], [23, 12]]) p.px(x, y, 3);
}, 32, 16);
// The trail on a neighbouring screen: flattened reeds. 16x16.
// a webbed footprint as wide as the hero, toes pointing up
D('wdtrail', (p) => {
  p.ell(8, 11, 4.5, 3.5, 2);
  for (const [x, y] of [[3, 3], [8, 1], [13, 3]]) { p.line(8, 9, x, y + 1, 2); p.disc(x, y + 1, 1.6, 2); }
  p.line(4, 6, 12, 6, 2); p.outline(1);
});
// Galebeak: scattered storm feathers and a crack in the rock. Brinehorn: a shed horn on the dock.
// Cinderback: a cooled crater holding a husk of shell.
D('wdmark_galebeak', (p) => {
  p.line(4, 12, 28, 10, 1); p.line(10, 11, 14, 14, 1); p.line(20, 10, 23, 6, 1);
  for (const [x, y, r] of [[6, 6, 0], [16, 4, 1], [25, 13, 0], [12, 13, 1]]) { p.line(x, y + 3, x + 5, y - r, 2); p.line(x + 1, y + 3, x + 6, y - r + 1, 2); }
  p.outline(1);
  for (const [x, y] of [[8, 7], [18, 4], [27, 12]]) p.px(x, y, 3);
}, 32, 16);
D('wdmark_brinehorn', (p) => {
  p.ell(16, 10, 13, 3.5, 2); p.line(5, 9, 1, 3, 2); p.line(6, 9, 2, 4, 2); p.outline(1);
  for (let x = 6; x < 28; x += 4) p.px(x, 10, 3);
  p.px(1, 3, 3);
}, 32, 16);
D('wdmark_cinderback', (p) => {
  p.ell(16, 10, 14, 5, 1); p.ell(16, 9, 10, 4, 2); p.outline(1);
  for (const [x, y] of [[10, 8], [16, 7], [22, 8], [13, 10], [19, 10]]) p.px(x, y, 3);
}, 32, 16);
// trails on the neighbouring screens: a storm feather, a shed scale, a scorched clawprint
D('wdfeather', (p) => { p.line(4, 14, 11, 2, 2); p.line(5, 14, 12, 3, 2); p.line(6, 13, 12, 5, 2); p.outline(1); p.px(9, 7, 3); p.px(10, 5, 3); }, 16, 16);
D('wdscale', (p) => { p.ell(8, 8, 5, 4, 2); p.outline(1); p.line(5, 8, 11, 8, 3); p.px(8, 6, 3); }, 16, 16);
D('wdclaw', (p) => { p.ell(8, 11, 4, 3, 2); for (const x of [3, 8, 13]) p.line(8, 9, x, 3, 1); p.outline(1); p.px(8, 11, 3); }, 16, 16);
WD.ART = {
  reedmaw: { trail: 'wdtrail', tpal: 'brown', mpal: 'brown' },
  galebeak: { trail: 'wdfeather', tpal: 'silver', mpal: 'silver' },
  brinehorn: { trail: 'wdscale', tpal: 'teal', mpal: 'teal' },
  cinderback: { trail: 'wdclaw', tpal: 'fire', mpal: 'brown' },
  dunecoil: { trail: 'wdsand', tpal: 'brown', mpal: 'bone' },
};
Object.assign(IT.DEF, {
  marshcharm: { tiers: ['MARSH CHARM'], icon: ['i_charm', ['green']] },
  galecharm: { tiers: ['GALE CHARM'], icon: ['i_charm', ['blue']] },
  brinecharm: { tiers: ['BRINE CHARM'], icon: ['i_charm', ['teal']] },
  cindercharm: { tiers: ['CINDER CHARM'], icon: ['i_charm', ['fire']] },
  suncharm: { tiers: ['SUN CHARM'], icon: ['i_charm', ['gold']] },
});
IT.GOODS.ore = { name: 'WARDEN ORE', icon: ['i_ore', 'gray'] };
// Charms are worn one at a time, chosen on their own row of the pause menu (94_wardens_ui.js), so
// they are not listed with the treasures. s.charm: the one worn.
WD.CHARMS = ['marshcharm', 'galecharm', 'brinecharm', 'cindercharm', 'suncharm'];
WD.CHARM_EL = { marshcharm: 'poison', galecharm: 'shock', brinecharm: 'frost', cindercharm: 'fire' };
WD.owned = () => WD.CHARMS.filter(id => Gm.s && Gm.s.items[id]);
WD.worn = () => (Gm.s && Gm.s.charm && Gm.s.items[Gm.s.charm] ? Gm.s.charm : null);
WD.wear = (id) => { Gm.s.charm = id && Gm.s.items[id] ? id : null; };
// For the elements (E1): the damage an element does is multiplied by resist(el); a status of that
// element wears off statusRate(el) times as fast.
WD.resist = (el) => (WD.CHARM_EL[WD.worn()] === el ? 0.5 : 1);
WD.statusRate = (el) => (WD.CHARM_EL[WD.worn()] === el || WD.worn() === 'suncharm' ? 2 : 1);
const give0 = IT.give;
IT.give = function (id) {
  if (id === 'ore') { Gm.s.ore = (Gm.s.ore || 0) + 1; HH.sfx && HH.sfx('item'); return IT.GOODS.ore.name; }
  return give0.call(this, id);
};

// ---------- Field Notes pages ----------
if (HH.lore) {
  const L = HH.lore;
  L.BEASTS.push('reedmaw', 'galebeak', 'brinehorn', 'cinderback', 'dunecoil');
  for (const id of ['reedmaw', 'galebeak', 'brinehorn', 'cinderback', 'dunecoil']) L.BOSS[id] = 1;
  L.PART.reedtongue = 'reedmaw';
  L.BEAST_TEXT.reedmaw = ['A SWAMP WARDEN. ITS TONGUE REELS YOU IN. ITS LEAPS SHAKE THE MUD.',
    'STRIKE THE TONGUE, THEN THE OPEN MOUTH. A SWALLOWED POD BURSTS INSIDE.'];
  L.BEAST_TEXT.galebeak = ['A SUMMIT WARDEN. ITS WINGS RAISE A GALE AND IT DIVES FROM THE SKY.',
    'SHOOT IT DOWN WITH ARROWS, THEN USE THE SWORD. STRIKE IT AS IT DIVES.'];
  L.BEAST_TEXT.brinehorn = ['A LAKE WARDEN. IT RISES BESIDE THE DOCKS AND SPITS JETS OF WATER.',
    'WATCH THE BUBBLES. STRIKE ITS HEAD WHEN IT RISES, OR SHOOT IT.'];
  L.BEAST_TEXT.cinderback = ['A VOLCANO WARDEN. ITS SHELL TURNS BLADES, AND IT ROLLS IN FIRE.',
    'A BLAST POD TIPS IT ONTO ITS BACK. THEN STRIKE THE SOFT BELLY.'];
  L.BEAST_TEXT.dunecoil = ['A DESERT WARDEN. IT SLEEPS UNTIL THE OTHER FOUR FALL, THEN ERUPTS UNDER YOU.',
    'PLAIN BLOWS BARELY SCRATCH IT. USE THE ELEMENTS TOGETHER.'];
  if (L.ITEM_TEXT) {
    L.ITEM_TEXT.marshcharm = ['A CHARM OF SWAMP GLASS, FROM REEDMAW.', 'WEAR IT TO HALVE POISON. CHOOSE IT IN THE MENU.'];
    L.ITEM_TEXT.galecharm = ['A CHARM OF STORM GLASS, FROM GALEBEAK.', 'WEAR IT TO HALVE SHOCK. CHOOSE IT IN THE MENU.'];
    L.ITEM_TEXT.brinecharm = ['A CHARM OF SEA GLASS, FROM BRINEHORN.', 'WEAR IT TO HALVE FROST. CHOOSE IT IN THE MENU.'];
    L.ITEM_TEXT.cindercharm = ['A CHARM OF FIRE GLASS, FROM CINDERBACK.', 'WEAR IT TO HALVE FIRE. CHOOSE IT IN THE MENU.'];
    L.ITEM_TEXT.suncharm = ['A CHARM OF DESERT GLASS, FROM DUNECOIL.', 'WEAR IT AND EVERY STATUS WEARS OFF TWICE AS FAST.'];
    L.ITEM_TEXT.ore = ['A LUMP OF ORE FROM A FALLEN WARDEN.', 'THE CRAGWELL SMITH CAN USE IT.'];
  }
}

// ---------- state ----------
WD.at = (sx, sy) => (Gm.Q && Gm.Q.wardenAt ? Gm.Q.wardenAt(sx, sy) : null);
WD.down = (id) => !!(Gm.s && Gm.s.flags['wd:' + id]);
WD.sites = () => (Gm.Q && Gm.Q.wardenSites) || {};
WD.living = () => Object.keys(WD.sites()).filter(id => !WD.down(id));
WD.active = () => Gm.area === 'ow' && Gm.ents ? Gm.ents.find(e => e.isEnemy && !e.dead && e.def.warden) : null;
// the last warden sleeps until every other warden of the quest has fallen (and its fight is built)
WD.awake = (id) => !W(id).after || (Object.keys(WD.sites()).every(o => o === id || WD.down(o)) && !!(HH.AI[W(id).enemy] && HH.AI[W(id).enemy].fight));
WD.where = (id) => { const w = W(id).where, Q = Gm.Q; return Q && Q.custom ? w.cq : Q && Q.id === 'q2' ? w.q2 : w.q1; };

// a mark, a trail: plain decorations that sit on the ground
class Decal extends HH.Ent {
  constructor(x, y, spr, pal, flip, rot) { super(x, y); this.spr = spr; this.pal = pal; this.flip = flip; this.rot = rot || 0; this.drawBelow = true; this.decal = true; }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, this.spr, this.x + ox, this.y + oy, this.pal, this.flip, this.rot); }
}
WD.Decal = Decal;

// ---------- entering a screen ----------
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.call(this, room);
  if (room.kind !== 'ow' || !Gm.Q) return;
  const id = WD.at(room.sx, room.sy);
  if (id) {
    if (WD.down(id)) { Gm.spawn(new Decal(112, 64, 'wdmark_' + id, (WD.ART[id] || WD.ART.reedmaw).mpal)); return; }
    if (!WD.awake(id)) { // asleep: its shed skin, and the sealed hollow it sleeps under
      Gm.spawn(new Decal(56, 36, 'dc_skin', 'duneskin'));
      Gm.spawn(new Decal(104, 72, 'dc_hollow', 'dunehole'));
      Gm.say(W(id).sleep, { wait: false, hold: 150 });
      return;
    }
    const e = new HH.Enemy(W(id).enemy, Gm.Q.harder ? 1 : 0, 104, 32, { spawnT: 0, warden: id });
    Gm.spawn(e);
    Gm.say(W(id).enter, { wait: false, hold: 120 });
    return;
  }
  // a neighbouring screen: the trail leads toward the lair, and a warning the first time
  for (const [d, [dx, dy]] of Object.entries(HH.DIRS)) {
    const nid = WD.at(room.sx + dx, room.sy + dy);
    if (!nid || WD.down(nid) || !WD.awake(nid)) continue;
    const info = room.screen && room.screen.info, o = info && info.openings && info.openings[d];
    if (!o) continue; // no way through on that side
    const mid = ((o.a + o.b) >> 1) * 16;
    // prints leading out of the screen toward the lair, toes first
    const rot = { up: 0, right: 1, down: 2, left: 3 }[d];
    for (let k = 0; k < 4; k++) {
      const along = 40 + k * 26, side = (k & 1) ? 7 : -7;
      const x = dx ? (dx > 0 ? 240 - along : along - 16) : mid + side, y = dy ? (dy > 0 ? 160 - along : along - 16) : mid + side;
      const A = WD.ART[nid] || WD.ART.reedmaw;
      Gm.spawn(new Decal(x, y, A.trail, A.tpal, false, rot));
    }
    if (!Gm.s.flags['wdw:' + nid]) { Gm.s.flags['wdw:' + nid] = 1; Gm.say(W(nid).warn, { wait: false, hold: 150 }); }
  }
};

// the towns talk of the wyrm once it wakes, while it lives
const enter1 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter1.call(this, room);
  if (room.kind !== 'ow' || !Gm.Q || !(room.screen && room.screen.info && room.screen.info.town)) return;
  for (const id of Object.keys(WD.sites())) {
    if (!W(id).rumour || !WD.awake(id) || WD.down(id)) continue;
    const w = Gm.ents.find(e => e.folk && e.lines);
    if (w && w.lines[0] !== W(id).rumour) { w.lines = [W(id).rumour].concat(w.lines); w.line = 0; }
  }
};

// ---------- the fight's end ----------
Gm.onWardenDown = function (e) {
  const id = e.warden || Object.keys(QS.WARDENS).find(k => QS.WARDENS[k].enemy === e.type);
  if (!id || WD.down(id)) return;
  const s = Gm.s;
  s.flags['wd:' + id] = 1;
  // the fourth warden down wakes the last one
  for (const o of Object.keys(WD.sites())) if (o !== id && W(o).after && !WD.down(o) && WD.awake(o) && !s.flags['wdwake:' + o]) {
    s.flags['wdwake:' + o] = 1;
    Gm.after(320, () => { Gm.shake = 30; HH.sfx && HH.sfx('bomb'); Gm.say(W(o).wake, { wait: false, hold: 170 }); });
  }
  if (HH.lore) HH.lore.record('e', W(id).enemy);
  HH.sfx && HH.sfx('bossdie');
  Gm.after(60, () => {
    Gm.spawn(new HH.Pickup(104, 80, 'wprize', { item: W(id).charm, timed: false, fixed: true, wprize: id }));
    Gm.spawn(new HH.Pickup(136, 80, 'wprize', { item: 'ore', timed: false, fixed: true, wprize: id }));
    Gm.say(W(id).down + (s.flags['wdp:' + id] ? ' A NOTICE BOARD WILL PAY THE BOUNTY.' : ''), { wait: false, hold: 200 });
  });
};
const special0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  if (!pk.wprize) { if (special0) special0.call(this, pk); return; }
  const name = IT.give(pk.item);
  if (HH.lore && pk.item !== 'ore') HH.lore.record('i', pk.item);
  Gm.player.holdUp && Gm.player.holdUp(pk.item, 50);
  Gm.say('YOU FOUND THE ' + name + '!' + (pk.item === 'ore' ? ' THE CRAGWELL SMITH WILL WANT IT.' : ''), { wait: false, hold: 140 });
};

// ---------- health bar over the play area ----------
const overlay0 = Gm.drawOverlay;
Gm.drawOverlay = function (ctx, hy) {
  if (overlay0) overlay0.call(this, ctx, hy);
  const e = WD.active();
  if (!e || Gm.transition || Gm.scroll) return;
  const g = HH.gfx, name = (e.def.name || '').toUpperCase(), x = 56, w = 144, y = hy + 4;
  g.fillRect(ctx, x - 2, y - 2, w + 4, 15, 'k');
  g.text(ctx, name, x, y, 'y2');
  const bx = x + g.textW(name) + 6, bw = x + w - bx, k = Math.max(0, e.hp) / e.maxHp;
  g.fillRect(ctx, bx, y + 1, bw, 6, 'g4'); g.fillRect(ctx, bx + 1, y + 2, bw - 2, 4, 'k');
  g.fillRect(ctx, bx + 1, y + 2, Math.round((bw - 2) * k), 4, k > 0.5 ? 'r2' : 'r1');
};

// ---------- music: the guardian song while a warden fights ----------
if (HH.audio && HH.audio.want) {
  const want0 = HH.audio.want;
  HH.audio.want = function () { const w = want0(); return w === 'ow' && WD.active() ? 'boss' : w; };
}

// ---------- the Cragwell smith tempers your blade with warden ore ----------
// s.temper: 1 honed (+1 damage), 2 keen (the beam flies one heart short of full), 3 tempered (the
// beam goes on through the first foe it hits). Side upgrades: the sword tiers stay the solver's.
WD.TEMPER = [null, { name: 'HONED', ore: 1, price: 100 }, { name: 'KEEN', ore: 2, price: 200 }, { name: 'TEMPERED', ore: 3, price: 300 }];
WD.TEMPER_TALK = {
  1: 'HONING YOUR BLADE TAKES 1 WARDEN ORE AND 100 SHELLS. IT WILL BITE HARDER.',
  2: 'A KEEN EDGE TAKES 2 ORE AND 200 SHELLS. THE BLADE WILL FLY ONE HEART SHORT OF FULL.',
  3: 'TO TEMPER IT TRUE: 3 ORE, 300 SHELLS. ITS FLIGHT WILL CUT THROUGH A FOE AND ON.',
  done: 'YOUR BLADE IS AS FINE AS MY FORGE CAN MAKE IT. GO WELL.',
  noSword: 'NO BLADE TO WORK ON? COME BACK WHEN YOU CARRY ONE.',
  noOre: 'NOT ENOUGH WARDEN ORE. THE GREAT BEASTS OF THE WILDS SIT ON IT.',
};
const smithy = () => Gm.area === 'cave' && Gm.cave && Gm.cave.def && Gm.cave.def.town && Gm.cave.def.kind === 'smithy';
const open0 = Gm.openCave;
Gm.openCave = function (def, ret) {
  open0.call(this, def, ret);
  if (!smithy()) return;
  const s = Gm.s, next = (s.temper || 0) + 1, T = WD.TEMPER[next];
  if (!s.items.sword) return Gm.say(WD.TEMPER_TALK.noSword, { wait: false, lock: true });
  if (!T) return Gm.say(WD.TEMPER_TALK.done, { wait: false, lock: true });
  Gm.say(WD.TEMPER_TALK[next], { wait: false, lock: true });
  Gm.spawn(new HH.Pickup(112, 88, 'shell', { item: 'sword', timed: false, fixed: true, price: true, temper: next, shop: { price: T.price } }));
};
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  if (!pk.temper) return buy0.call(this, pk);
  const s = Gm.s, T = WD.TEMPER[pk.temper];
  if ((s.ore || 0) < T.ore) { if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say(WD.TEMPER_TALK.noOre, { wait: false, hold: 90 }); } pk.noFunds = 30; return; }
  if (s.shells < T.price) { if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('NOT ENOUGH SHELLS.', { wait: false, hold: 60 }); } pk.noFunds = 30; return; }
  s.shells -= T.price; s.ore -= T.ore; s.temper = pk.temper; pk.dead = true;
  Gm.shake = 6; HH.sfx && HH.sfx('clink');
  Gm.player.holdUp && Gm.player.holdUp('sword', 60);
  Gm.say('CLANG, CLANG... YOUR BLADE IS ' + T.name + '!' + (pk.temper < 3 ? ' BRING MORE ORE FOR THE NEXT STEP.' : ''), { wait: false, hold: 160 });
};
WD.tempered = () => (Gm.s && Gm.s.temper) || 0;

// ---------- bounties on the notice boards ----------
WD.poster = (id) => WD.awake(id) ? W(id).poster + WD.where(id) + '. BOUNTY ' + W(id).bounty + ' SHELLS.'
  : W(id).sleepPoster + WD.where(id) + '. IT WAKES WHEN THE OTHER FOUR FALL. BOUNTY ' + W(id).bounty + '.';
if (HH.towns && HH.towns.boardText) {
  const board0 = HH.towns.boardText;
  HH.towns.boardText = function () {
    const s = Gm.s;
    // a fallen warden's bounty is paid at the first board you read
    for (const id of Object.keys(WD.sites())) if (WD.down(id) && !s.flags['wdb:' + id]) {
      s.flags['wdb:' + id] = 1; s.flags['wdp:' + id] = 1;
      s.shells = Math.min(999, s.shells + W(id).bounty); HH.sfx && HH.sfx('fill');
      return 'BOUNTY PAID: ' + W(id).name + ' IS DOWN. ' + W(id).bounty + ' SHELLS ARE YOURS.';
    }
    // living wardens' posters, one per reading, then an errand notice, and round again
    const live = WD.living();
    const i = Gm.boardW || 0;
    if (i < live.length) {
      Gm.boardW = i + 1;
      const id = live[i];
      if (!s.flags['wdp:' + id]) { s.flags['wdp:' + id] = 1; if (HH.lore) HH.lore.record('e', W(id).enemy); }
      return WD.poster(id);
    }
    Gm.boardW = 0;
    return board0.call(this);
  };
}

})(globalThis.HH = globalThis.HH || {});
