// Towns in play: building interiors (inn, shop, smithy, homes), townsfolk who walk set paths and
// talk when you face them and press A (A never swings in town), the notice board and signpost, and the town song. The layouts and
// words are in 62_towns.js. The art is in 24_sprites_town.js (Classic) and 39_hd_town.js (Modern, Ultra).
(function (HH) {
'use strict';
const Gm = HH.game, QS = HH.quests;
const TW = HH.towns = {};

// ---------- the people ----------
// Classic sprites for each folk kind (Modern and Ultra paint them on the folk rig by e.folk).
TW.FOLK_CL = {
  innkeeper: ['folk_innkeeper', 'town_f_innkeeper'], smith: ['folk_smith', 'town_f_smith'], fisher: ['folk_fisher', 'town_f_fisher'],
  elder: ['folk_elder', 'town_f_elder'], child: ['folk_child', 'town_f_child'], sage: ['hermit', 'npc'], merchant: ['trader', 'npc2'], gambler: ['trader', 'purple'],
};
const person = (kind, x, y) => { const [spr, pal] = TW.FOLK_CL[kind] || TW.FOLK_CL.elder; const n = new HH.Npc(x, y, spr, pal); n.folk = kind; return n; };

// A townsperson walking a loop of tiles. They stop and turn to you when you come close.
class Walker extends HH.Npc {
  constructor(def, i) {
    const [spr, pal] = TW.FOLK_CL[def.k] || TW.FOLK_CL.elder;
    super(def.path[0][0] * 16, def.path[0][1] * 16, spr, pal);
    this.folk = def.k; this.path = def.path; this.lines = def.say; this.seg = 1; this.dir = 'down';
    this.wait = 40 + i * 37; this.line = 0; this.armed = true; this.moving = false; this.ferry = def.ferry || null; // a ferryman or driver (T1)
  }
  update() {
    this.t++;
    const p = Gm.player, dx = p.x - this.x, dy = p.y - this.y;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) {
      this.moving = false;
      this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      return;
    }
    if (this.wait > 0) { this.wait--; this.moving = false; return; }
    const [tx, ty] = this.path[this.seg], gx = tx * 16, gy = ty * 16, sp = 0.5;
    if (this.x !== gx) { const s = Math.sign(gx - this.x); this.x = Math.abs(gx - this.x) < sp ? gx : this.x + s * sp; this.dir = s < 0 ? 'left' : 'right'; }
    else if (this.y !== gy) { const s = Math.sign(gy - this.y); this.y = Math.abs(gy - this.y) < sp ? gy : this.y + s * sp; this.dir = s < 0 ? 'up' : 'down'; }
    this.moving = true;
    if (this.x === gx && this.y === gy) { this.seg = (this.seg + 1) % this.path.length; this.wait = 70 + ((this.t * 13) % 90); this.moving = false; }
  }
}
TW.Walker = Walker;

const townOf = (room) => room && room.kind === 'ow' && room.screen && room.screen.info && room.screen.info.town;
// A pressed in town this frame or the last (70_player.js sets it): taken by the first thing that answers
TW.aNow = () => Gm.actA !== undefined && Gm.actA >= HH.frame - 1;
TW.takeA = () => { const a = TW.aNow(); if (a) Gm.actA = -9; return a; };
// within the hero's reach: around them, a little further the way they face
TW.reach = function (box) {
  const p = Gm.player, hb = p.hitbox(), [dx, dy] = HH.DIRS[p.dir];
  return HH.overlap({ x: hb.x - 4 + dx * 8, y: hb.y - 4 + dy * 8, w: hb.w + 8, h: hb.h + 8 }, box);
};
// a townsperson the hero could talk to now (they come before a pet beside them: 70_player.js)
TW.folkInReach = () => Gm.area === 'ow' && Gm.ents.some(e => e instanceof Walker && TW.reach({ x: e.x + 2, y: e.y + 2, w: 12, h: 13 }));
TW.inTown = function () {
  if (Gm.area === 'ow') return !!townOf(Gm.room);
  return Gm.area === 'cave' && !!(Gm.cave && Gm.cave.def && Gm.cave.def.town);
};

// ---------- the overworld: art over the footprints (Classic), walkers ----------
const T = () => HH.townArt;
const PROP_CL = { well: ['t_well', 'trim'], board: ['t_board', 'board'], post: ['t_post', 'board'], fence: ['t_fence', 'trim'], barrel: ['t_barrel', 'trim'], crate: ['t_crate', 'trim'], palm: ['t_palm', 'palm'] };
const PROP_HD = { well: 'ht_well', board: 'ht_board', post: 'ht_post', fence: 'ht_fence', barrel: 'ht_barrel', crate: 'ht_crate', palm: 'ht_palm' };
TW.ROOF_CL = (style, roof) => 'r_' + (roof || (style === 'stone' ? 'slate' : style === 'adobe' ? 'clay' : 'red'));
// Everything a town screen or a room draws, in the order it stacks (by its bottom edge): buildings
// by their top left, props and furniture by the middle of their bottom edge.
TW.pieces = function (room) {
  const art = townOf(room);
  if (art) {
    const out = [];
    for (const b of art.b) out.push({ b, by: (b.y + 3) * 16 });
    for (const pr of art.p) {
      const TP = HH.travel && HH.travel.PROPS[pr.kind]; // a ferry or cart (T1): layers in Classic, wider
      if (TP) { out.push({ prop: pr.kind, cx: pr.x * 16 + (pr.w || 1) * 8, by: pr.y * 16 + 16, c: TP.cl[TP.cl.length - 1], layers: TP.cl, h: TP.hd, water: !!TP.water }); continue; }
      out.push({ prop: pr.kind, cx: pr.x * 16 + 8, by: pr.y * 16 + 16, c: PROP_CL[pr.kind], h: PROP_HD[pr.kind] });
    }
    return out.sort((a, c) => a.by - c.by);
  }
  return room && room.deco ? room.deco : [];
};
function drawClassic(room, ctx) {
  const art = townOf(room), G = HH.gfx;
  for (const it of TW.pieces(room)) {
    if (it.b) { const b = it.b; T().drawClassic(ctx, art.style, b.kind, b.x * 16, b.y * 16, TW.ROOF_CL(art.style, b.roof), b.awn ? 'awn_' + b.awn : null); continue; }
    if (!it.c) continue;
    for (const L of it.layers || [it.c]) {
      const c = G.sprite(L[0], 'town_' + L[1]);
      if (c) ctx.drawImage(c, Math.round(it.cx - c.width / 2), Math.round(it.by - c.height));
    }
  }
}
const make0 = Gm.makeRoom;
Gm.makeRoom = function (sx, sy) {
  const r = make0(sx, sy);
  if (r && townOf(r)) r.overlay = (ctx) => drawClassic(r, ctx);
  return r;
};
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0(room);
  const art = townOf(room);
  if (!art) return;
  const S = QS.TOWNS[art.id].screens[art.screen];
  (S.f || []).forEach((def, i) => Gm.spawn(new Walker({ k: def.k, path: def.path, ferry: def.ferry, say: def.say.map(l => QS.townLine(Gm.Q, l)) }, i)));
};

// Walking into someone, or standing at the board or the signpost, shows what they say.
const say = (t) => Gm.say(t, { wait: false, hold: 170 });
TW.boardText = function () {
  const E = HH.errands;
  const open = E ? Object.keys(E.chains()).filter(ch => !E.finished(ch)) : [];
  if (!open.length) return QS.TOWN_TALK.board;
  const i = (Gm.boardN || 0) % open.length; // each reading shows the next notice
  Gm.boardN = i + 1;
  const ch = open[i], C = E.chains()[ch], n = E.next(ch);
  const what = n > 0 && C.steps[n - 1].note ? C.steps[n - 1].note : C.find;
  return HH.gfx.wrap('NOTICE ' + (i + 1) + ' OF ' + open.length + ': ' + C.title + '. ' + what, 40).slice(0, 3).join(' ');
};
function townTick() {
  const art = Gm.area === 'ow' && townOf(Gm.room);
  if (!art || Gm.transition || Gm.scroll || Gm.msgLock()) return;
  const p = Gm.player;
  if (p.state !== 'walk') return;
  // townsfolk answer A (and are ready again at once: armed going false is what offers a card duel, 89_cards_towns.js)
  for (const e of Gm.ents) if (e instanceof Walker) e.armed = true;
  if (!TW.aNow()) return;
  const ws = Gm.ents.filter(e => e instanceof Walker && TW.reach({ x: e.x + 2, y: e.y + 2, w: 12, h: 13 }));
  ws.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  const e = ws[0];
  if (e) { TW.takeA(); e.armed = false; if (e.ferry && HH.travel) HH.travel.talk(e.ferry); else say(e.lines[e.line++ % e.lines.length]); return; }
  // the board or the signpost on the tile in front of the hero's feet
  const [dx, dy] = HH.DIRS[p.dir], fx = Math.floor((p.x + 8 + dx * 12) / 16), fy = Math.floor((p.y + 12 + dy * 14) / 16);
  const pr = art.p.find(q => q.x === fx && q.y === fy && (q.kind === 'board' || q.kind === 'post'));
  if (pr) { TW.takeA(); say(pr.kind === 'board' ? TW.boardText() : QS.TOWNS[art.id].sign); }
}
const tick0 = Gm.areaTick;
Gm.areaTick = function () { if (tick0) tick0(); townTick(); };

// ---------- inside the buildings ----------
// rows: a timber back wall (two tiles tall), plank floor, the way out at the bottom middle
const ROWS = ['JJJJJJJJJJJJJJJJ', 'JJJJJJJJJJJJJJJJ'].concat(Array(7).fill('Jjjjjjjjjjjjjjj'.slice(0, 15) + 'J'), ['JJJJJJJjjJJJJJJJ', 'JJJJJJJjjJJJJJJJ']);
// Furniture: [what, cx, by, solid tiles]. cx, by: the middle of its bottom edge. Wares and keepers are added in fill().
const F = {
  hearth: ['t_hearth', 'fieldstone', 'ht_hearth'], fire: ['t_hearthfire', 'forge', 'ht_fire'], counter: ['t_counter', 'trim', 'ht_counter'],
  bed: ['t_bed', 'r_blue', 'ht_bed'], table: ['t_table', 'trim', 'ht_table'], rug: ['t_rug', 'awn_red', 'ht_rug'], shelf: ['t_shelf', 'trim', 'ht_shelf'],
  anvil: ['t_anvil', 'fieldstone', 'ht_anvil'], barrel: ['t_barrel', 'trim', 'ht_barrel'], crate: ['t_crate', 'trim', 'ht_crate'],
};
TW.LAYOUTS = {
  inn: { keeper: [160, 30], f: [['rug', 120, 116], ['hearth', 40, 30], ['fire', 40, 28], ['counter', 168, 64, [[9, 3], [10, 3], [11, 3]]], ['crate', 136, 48, [[8, 2]]], ['barrel', 200, 48, [[12, 2]]],
    ['bed', 40, 76, [[2, 3], [2, 4]]], ['bed', 72, 76, [[4, 3], [4, 4]]], ['table', 64, 128, [[3, 7], [4, 7]]], ['barrel', 216, 112, [[13, 6]]]] },
  shop: { keeper: [112, 30], f: [['rug', 120, 140], ['shelf', 120, 28], ['counter', 120, 64, [[6, 3], [7, 3], [8, 3]]], ['crate', 88, 48, [[5, 2]]], ['barrel', 152, 48, [[9, 2]]],
    ['crate', 216, 64, [[13, 3]]], ['barrel', 216, 80, [[13, 4]]], ['hearth', 40, 30], ['fire', 40, 28]] },
  smithy: { keeper: [184, 56], f: [['hearth', 40, 30], ['fire', 40, 28], ['shelf', 120, 28], ['anvil', 160, 78, [[9, 4], [10, 4]]], ['barrel', 216, 48, [[13, 2]]], ['barrel', 216, 64, [[13, 3]]], ['crate', 200, 128, [[12, 7]]]] },
  house: { keeper: [112, 64], f: [['rug', 120, 112], ['hearth', 40, 30], ['fire', 40, 28], ['shelf', 136, 28], ['bed', 200, 76, [[12, 3], [12, 4]]], ['table', 64, 112, [[3, 6], [4, 6]]]] },
};
TW.room = function (kind) {
  const L = TW.LAYOUTS[kind], t = ROWS.join('').split('');
  const deco = [];
  for (const [what, cx, by, solid] of L.f) {
    for (const [x, y] of solid || []) t[y * 16 + x] = 'x';
    const [c, cp, h] = F[what];
    deco.push({ c: [c, cp], h, cx, by, below: what === 'rug', fire: what === 'fire' });
  }
  return { rows: t.join(''), deco };
};
// a building's def, made when its door is first used (like a cave's)
const caveDef0 = Gm.caveDef;
Gm.caveDef = function (ref) {
  if (typeof ref !== 'string' || ref.indexOf('town:') !== 0) return caveDef0(ref);
  const b = QS.townBuilding(ref);
  if (!b) return null;
  const T0 = QS.TOWNS[b.town];
  return { id: ref, town: b.town, kind: b.kind, type: b.kind === 'shop' ? 'shop' : b.kind, who: b.who, home: b.screen + ':' + b.i, name: T0.name };
};
const open0 = Gm.openCave;
Gm.openCave = function (def, ret) {
  if (!def.town) return open0(def, ret);
  const L = TW.room(def.kind);
  const room = new HH.world.Room(L.rows, HH.gfx.BIOMES.cave, { kind: 'house', cave: def, deco: L.deco, build: def.kind });
  room.edgeSolid = false;
  room.overlay = (ctx) => drawClassic(room, ctx);
  Gm.area = 'cave';
  Gm.cave = { def, ret };
  Gm.msg = null;
  const p = Gm.player;
  p.x = 120; p.y = 144; p.dir = 'up'; p.state = 'walk'; p.kb = null;
  Gm.enterRoom(room);
  if (HH.options.autosave && HH.saves) HH.saves.autosave();
  fill(def);
};
const ware = (cx, by, item, price, extra) => Gm.spawn(new HH.Pickup(cx - 8, by - 16, 'shell', Object.assign({ item, timed: false, fixed: true, price: true, shop: { price } }, extra || {})));
const lock = (t) => Gm.say(t, { wait: false, lock: true });
TW.stock = function (town) {
  const s = Gm.s, it = s.items;
  return QS.TOWNS[town].shop.filter(([id]) => id === 'arrows10' ? !!(it.arrows || it.bow) : id === 'bombs4' ? !!it.bombs : id === 'tonic1' ? !!it.letter && (s.potion || 0) < 2 : false);
};
TW.ROW2 = [40, 76, 172];
function fill(def) {
  const L = TW.LAYOUTS[def.kind], [kx, ky] = L.keeper;
  const keeper = Gm.spawn(person(def.who || 'elder', kx, ky));
  keeper.dir = 'down';
  const talk = QS.TOWN_TALK;
  if (def.kind === 'inn') {
    lock(talk.inn[def.town]);
    ware(168, 92, 'heart', 25, { rest: true });
  } else if (def.kind === 'shop') {
    const st = TW.stock(def.town);
    lock(st.length ? talk.shop[def.town] : talk.shopNone);
    const xs = { 1: [120], 2: [88, 152], 3: [72, 120, 168], 4: [60, 100, 140, 180], 5: [48, 84, 120, 156, 192], 6: [38, 74, 110, 146, 182, 218] }[Math.min(6, st.length)] || [];
    // more than six: the rest sit in a lower row, left of the rug and between it and the card pack
    st.forEach(([id, price], i) => i < 6 ? ware(xs[i], 104, id, price) : ware(TW.ROW2[i - 6], 136, id, price));
  } else if (def.kind === 'smithy') lock(talk.smithy);
  else {
    const lines = (QS.TOWNS[def.town].homes || {})[def.home] || ['WELCOME. MIND THE RUG; IT WAS MY MOTHER\'S.'];
    const l0 = lines[0], TN = HH.tunes;
    if (l0 && l0.tune && TN && !Gm.s.flags['tune:' + l0.tune]) Gm.say(l0.teach, { wait: true, done: () => { TN.learn(l0.tune); } }); // a tune teacher (H1)
    else lock(QS.townLine(Gm.Q, l0));
  }
}
// The inn's bed: pay, sleep, wake mended and saved.
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  if (!pk.rest) return buy0(pk);
  const s = Gm.s, price = pk.shop.price;
  if (s.shells < price) { if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('NOT ENOUGH SHELLS.', { wait: false, hold: 60 }); } pk.noFunds = 30; return; }
  s.shells -= price; pk.dead = true;
  const town = Gm.cave.def.town;
  Gm.player.state = 'busy'; Gm.player.timer = 60;
  Gm.fade(() => {
    s.hp = s.maxHp;
    s.flags['rest:' + town] = (s.flags['rest:' + town] || 0) + 1;
    HH.sfx && HH.sfx('fill');
  }, () => {
    const saved = HH.saves && HH.saves.saveCurrent() !== false && HH.saves.slot !== null;
    lock(saved ? QS.TOWN_TALK.rested : QS.TOWN_TALK.restedNoSave);
  });
};

// ---------- music: the town song in town and indoors ----------
if (HH.audio && HH.audio.want) {
  const want0 = HH.audio.want;
  HH.audio.want = function () { const w = want0(); return (w === 'ow' || w === 'cave') && TW.inTown() ? 'town' : w; };
}

// ---------- Modern and Ultra ----------
// Called by the HD renderer while it gathers a room's drawables: buildings, props and furniture,
// each sorted by its bottom edge among the trees, people and the hero.
TW.hdPrep = function (room, ultra) {
  const HT = HH.hdtown;
  if (!HT) return;
  HT.paintProps();
  const art = townOf(room);
  if (art) for (const b of art.b) HT.want(art.style, b.kind, b.roof || (art.style === 'adobe' ? 'clay' : 'red'), b.awn, ultra);
};
TW.hdItems = function (room, ox, oy, add, api) {
  const HT = HH.hdtown, art = townOf(room);
  if (!HT || (!art && !room.deco)) return;
  const { D, P } = api, ultra = !!(HH.hd && HH.hd.isUltra);
  for (const it of TW.pieces(room)) {
    if (it.b) {
      const b = it.b, key = HT.want(art.style, b.kind, b.roof || (art.style === 'adobe' ? 'clay' : 'red'), b.awn, ultra);
      add(it.by + 2, () => D(key, b.x * 16 + ox, b.y * 16 + oy), null, false);
      continue;
    }
    const S = P.S[it.h];
    if (!S) continue;
    const X = it.cx - S.w / 2 + S.ax + ox, Y = it.by - S.h + S.ay + oy;
    if (it.fire) {
      add(it.by + 4, () => { // in front of its hearth
        const w = Math.sin(api.t * 11) * 0.06 + Math.sin(api.t * 7.3) * 0.05;
        D(it.h, X, Y, { sx: 1 + w, sy: 1 - w * 1.5 });
        D('glow', X, Y - 6, { add: 1, sx: 0.9, sy: 0.9, r: 1, g: 0.6, b: 0.25, a: 0.5 + w * 2 });
      }, null, false);
    } else add(it.below ? -1000 : it.by, () => D(it.h, X, Y), null, !it.below && !!art);
  }
};
})(globalThis.HH = globalThis.HH || {});
