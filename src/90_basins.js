// Rain basins (E5b, see 67_basins.js for where they are): an old stone basin fills in its region's
// storm and drains a while after (the level runs on play time, like the weather, so a save brings it
// back as it was).
//  - chest: while the basin is full a sunken chest floats up to the near rim; face it from below to open
//    it (s.got 'bs:<id>'). Once opened it floats up empty.
//  - vine: while the trough is full a vine climbs the rock beside it, and the hero can climb it to the
//    ledge (a small cache there, s.got 'bs:<id>'). The vine holds while the hero is on it or the ledge.
//  - Face any full basin with an empty bottle to fill it with clean water (even in the swamp).
// Collision reads basin tiles through room.get (solid; the dry vine is rock); drawing shows the ground
// (room.hidden) with the basin drawn over it in every mode (Ultra replays the same drawing).
(function (HH) {
'use strict';
const Gm = HH.game, W = HH.world, G = HH.gfx, WX = HH.weather, IT = HH.items;
if (!WX) return;
const BS = HH.basins = {};
const HS = () => HH.herostatus;

// ---------- the water level ----------
BS.FILL_AT = 120; BS.FILL = 420; BS.DRAIN = 1800; BS.FULL = 0.75;
BS.level = function (biome) {
  const B = WX.BIOME[biome];
  if (!B || !B.rain || !Gm.s) return 0;
  const t = WX.phase(biome); // (the Rain and Calm tunes move it, H1)
  const k = t < WX.STORM ? (t - BS.FILL_AT) / BS.FILL : 1 - (t - WX.STORM) / BS.DRAIN;
  return Math.max(0, Math.min(1, k));
};
BS.of = (room) => (room && room.kind === 'ow' && room.screen && room.screen.info && room.screen.info.basin) || null;
BS.levelIn = (room) => BS.level(room.screen.biome);
BS.full = (room) => BS.levelIn(room) >= BS.FULL;
BS.got = (b) => !!(Gm.s && Gm.s.got['bs:' + b.id]);
// the vine is up while the trough is full, or while the hero is on it or the ledge
BS.vineUp = (room) => BS.full(room) || !!room.bsHold;

// ---------- the tiles collision sees ----------
BS.CH = { basin: '\u2030' };
W.TT[BS.CH.basin] = { k: 'basin', solid: 1, basin: 1 };
const inBasin = (b, tx, ty) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h;
const RP = W.Room.prototype, get1 = RP.get;
RP.get = function (tx, ty) {
  const ch = get1.call(this, tx, ty);
  if (ch === null || this.kind !== 'ow') return ch;
  const b = BS.of(this);
  if (!b) return ch;
  if (inBasin(b, tx, ty)) return BS.CH.basin;
  if (b.vine && tx === b.vine[0] && ty === b.vine[1] && !BS.vineUp(this)) return 'R';
  return ch;
};
// drawn: the ground under the basin (drawn over it), and the rock the vine climbs
const make0 = Gm.makeRoom;
Gm.makeRoom = function () {
  const r = make0.apply(this, arguments), b = BS.of(r);
  if (!b) return r;
  r.hidden = r.hidden || {};
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) r.hidden[y * 16 + x] = r.t[y * 16 + x];
  if (b.vine) r.hidden[b.vine[1] * 16 + b.vine[0]] = 'R';
  return r;
};
// no foe starts on the ledge or in the basin's way
const rt0 = Gm.randomTile;
Gm.randomTile = function (pred) {
  const b = BS.of(Gm.room);
  if (!b) return rt0.call(this, pred);
  const near = (tx, ty) => (b.ledge && tx >= b.ledge[0] && tx < b.ledge[0] + b.ledge[2] && ty >= b.ledge[1] && ty < b.ledge[1] + b.ledge[3] + 1)
    || (tx >= b.x - 1 && tx <= b.x + b.w && ty >= b.y - 1 && ty <= b.y + b.h);
  return rt0.call(this, (ch, tx, ty) => !near(tx, ty) && pred(ch, tx, ty));
};

// ---------- a bottle of rain water ----------
const hs = HS();
if (hs) {
  const wn0 = hs.waterNear;
  hs.waterNear = function (p) {
    const room = Gm.room, b = BS.of(room);
    if (b && !p.swimming && BS.full(room)) {
      const [dx, dy] = HH.DIRS[p.dir], tx = Math.floor((p.x + 8 + dx * 12) / 16), ty = Math.floor((p.y + 9 + dy * 12) / 16);
      if (inBasin(b, tx, ty)) return true;
    }
    return wn0.apply(this, arguments);
  };
}

// ---------- a screen with a basin ----------
BS.TELL = 'AN OLD STONE BASIN, BONE DRY. THE OLD BASINS FILL WHEN IT RAINS.';
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.apply(this, arguments);
  const b = BS.of(room);
  if (!b) return;
  room.bsHold = false;
  Gm.spawn(new BasinSprite(room, b));
  if (b.k === 'vine') {
    Gm.spawn(new VineSprite(room, b));
    if (!BS.got(b)) Gm.spawn(new HH.Pickup(b.cache[0] * 16, b.cache[1] * 16, 'item', { timed: false, fixed: true, item: BS.item(b), basinId: b.id }));
  }
  if (Gm.s && !Gm.s.flags.bsTold && !BS.full(room)) { Gm.s.flags.bsTold = 1; Gm.say(BS.TELL, { wait: false, hold: 180 }); }
};
BS.item = (b) => { const d = Gm.Q && Gm.Q.basins && Gm.Q.basins[b.id]; return (d && d.item) || 'shells50'; };
const special0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  if (!pk.basinId) { if (special0) special0(pk); return; }
  BS.take(pk.basinId, pk.item);
};
BS.take = function (id, item) {
  Gm.s.got['bs:' + id] = 1;
  const name = IT.give(item) || IT.name(item);
  Gm.player.holdUp(item, 50);
  HH.sfx && HH.sfx('item');
  if (item !== 'piece') Gm.say((item === 'purse' || item === 'shells50' ? 'A SUNKEN STASH: ' : 'YOU FOUND ') + (typeof name === 'string' ? name : IT.name(item)) + '!', { wait: false, hold: 120 });
};

// ---------- the basin: water, the chest ----------
class BasinSprite extends HH.Ent {
  constructor(room, b) { super(b.x * 16, b.y * 16); this.room = room; this.b = b; this.itemKind = 'basin'; this.footY = (b.y + b.h) * 16 - 1; }
  hittable() { return false; }
  update() {
    this.t++;
    const room = this.room, b = this.b, p = Gm.player;
    if (Gm.room !== room) { this.dead = true; return; }
    const full = BS.full(room);
    if (full && Gm.s && !Gm.s.flags['bsFull:' + b.k] && !Gm.msg) { Gm.s.flags['bsFull:' + b.k] = 1; Gm.say(b.k === 'chest' ? 'THE RAIN HAS FILLED THE BASIN. A SUNKEN CHEST FLOATS UP!' : 'THE RAIN HAS FILLED THE TROUGH. A VINE CLIMBS THE ROCK!', { wait: false, hold: 170 }); }
    if (b.k === 'vine') {
      // the vine holds while the hero is on it or up on the ledge
      const tx = Math.floor((p.x + 8) / 16), ty = Math.floor((p.y + 12) / 16), [lx, ly, lw, lh] = b.ledge;
      room.bsHold = (room.bsHold || full) && tx >= lx && tx < lx + lw && ty >= ly && ty < ly + lh;
      return;
    }
    // the chest: open it by facing it from below while it floats at the rim
    if (!full || BS.got(b) || !p || p.dir !== 'up' || Gm.msg || p.state !== 'walk') return;
    const [cx, cy] = b.chest;
    if (Math.abs(p.x + 8 - (cx * 16 + 8)) <= 10 && p.y < (cy + 1) * 16 + 6 && p.y > cy * 16) {
      this.opened = this.t;
      BS.take(b.id, BS.item(b));
    }
  }
  draw(ctx, ox, oy) { BS.drawBasin(ctx, this.b, ox, oy, this.t, this.room); }
}
BS.BasinSprite = BasinSprite;
// ---------- the vine up the rock ----------
class VineSprite extends HH.Ent {
  constructor(room, b) { super(b.vine[0] * 16, b.vine[1] * 16); this.room = room; this.b = b; this.itemKind = 'vine'; this.footY = b.vine[1] * 16 + 8; }
  hittable() { return false; }
  update() { this.t++; if (Gm.room !== this.room) this.dead = true; }
  draw(ctx, ox, oy) { BS.drawVine(ctx, this.b, ox, oy, this.room); }
}
BS.VineSprite = VineSprite;

const SHAPE = (b) => (b.k === 'chest' ? 'pool' : 'trough');
BS.drawBasin = function (ctx, b, ox, oy, t, room) {
  const lv = BS.levelIn(room), full = lv >= BS.FULL, X = b.x * 16 + ox, Y = b.y * 16 + oy, sh = SHAPE(b);
  G.draw(ctx, 'bs_' + sh, X, Y, 'basin');
  // the chest down in the dry basin, or under the water, before the water
  const got = BS.got(b);
  if (b.k === 'chest' && !full) G.draw(ctx, got ? 'bs_chesto' : 'bs_chest', b.chest[0] * 16 + ox, b.chest[1] * 16 - 5 + oy, lv > 0.05 ? 'chestsunk' : 'chestdeep');
  // the water: rising from puddles to the brim (a sprite, so every mode layers it the same)
  if (lv > 0.02) {
    const a0 = ctx.globalAlpha === undefined ? 1 : ctx.globalAlpha;
    ctx.globalAlpha = a0 * Math.min(1, 0.3 + lv * 0.8);
    G.draw(ctx, 'bsw' + ((t >> 4) & 1) + '_' + sh, X, Y, lv > 0.5 ? 'bswater' : 'bswlow');
    ctx.globalAlpha = a0;
  }
  // full: the chest bobs in the middle
  if (b.k === 'chest' && full) G.draw(ctx, got ? 'bs_chesto' : 'bs_chest', b.chest[0] * 16 + ox, b.chest[1] * 16 - 7 + ((t >> 4) & 1) + oy, 'chest');
};
BS.drawVine = function (ctx, b, ox, oy, room) {
  const lv = BS.levelIn(room), grow = room.bsHold ? 1 : Math.max(0, Math.min(1, (lv - 0.45) / (BS.FULL - 0.45)));
  if (grow <= 0) return;
  const [vx, vy] = b.vine;
  G.draw(ctx, 'bs_runner', vx * 16 + ox, (vy + 1) * 16 + oy, 'vine');
  if (grow > 0.25) G.draw(ctx, grow >= 1 ? 'bs_vine' : grow > 0.6 ? 'bs_vine2' : 'bs_vine1', vx * 16 + ox, vy * 16 + oy, 'vine');
};

// ---------- art ----------
Object.assign(G.PAL, {
  basin: ['', 'g4', 'g2', 'g3'], chest: ['', 's5', 's3', 'y2'], chestdeep: ['', 'k', 's5', 's4'], chestsunk: ['', 'b4', 'b3', 'n3'],
  vine: ['', 'l4', 'l2', 'l1'], bswater: ['', 'b4', 'b3', 'b1'], bswlow: ['', 'b4', 'b4', 'b3'],
});
const P = (n, f) => G.defPaint(n, f, 16, 16);
// a basin: a stone rim all round, a cracked dry floor inside; the water inside its rim (two frames)
const SIZES = { pool: [48, 32], trough: [32, 16] };
for (const [sh, [w, h]] of Object.entries(SIZES)) {
  G.defPaint('bs_' + sh, (p) => {
    p.rect(0, 0, w, h, 2); p.rect(4, 4, w - 8, h - 8, 3);
    p.rect(0, 0, w, 1, 1); p.rect(0, h - 1, w, 1, 1); p.rect(0, 0, 1, h, 1); p.rect(w - 1, 0, 1, h, 1);
    p.rect(4, 4, w - 8, 1, 1); p.rect(4, 4, 1, h - 8, 1);
    for (let x = 6; x < w - 4; x += 11) { p.px(x, 2, 1); p.px(x + 4, h - 2, 1); }
    for (const [x, y] of [[9, 8], [10, 9], [11, 9], [w - 12, h - 7], [w - 11, h - 6], [w >> 1, 7], [(w >> 1) + 1, 8]]) if (x > 4 && y > 4 && x < w - 4 && y < h - 4) p.px(x, y, 1);
  }, w, h);
  for (const f of [0, 1]) G.defPaint('bsw' + f + '_' + sh, (p) => {
    p.rect(4, 4, w - 8, h - 8, 2); p.rect(4, 4, w - 8, 1, 1);
    for (let i = 0; i < (w * h) / 160; i++) { const x = 6 + ((i * 13 + f * 5) % (w - 14)), y = 6 + ((i * 7) % (h - 11)); p.rect(x, y, 3, 1, 3); }
  }, w, h);
}
// a small chest: banded lid, a brass lock; open, its lid up and nothing inside
P('bs_chest', (p) => {
  p.rect(2, 5, 12, 9, 1); p.rect(3, 6, 10, 7, 2); p.rect(3, 8, 10, 1, 1);
  p.rect(5, 6, 1, 7, 1); p.rect(10, 6, 1, 7, 1); p.rect(7, 8, 2, 3, 3); p.px(7, 10, 1);
});
P('bs_chesto', (p) => {
  p.rect(2, 2, 12, 4, 1); p.rect(3, 3, 10, 2, 2);
  p.rect(2, 7, 12, 7, 1); p.rect(3, 9, 10, 4, 2); p.rect(3, 7, 10, 2, 1); p.rect(5, 9, 1, 4, 1); p.rect(10, 9, 1, 4, 1);
});
// the vine up the rock: a stem with leaves, growing in three steps; its runner from the trough
const vine = (p, top) => {
  for (let y = 15; y >= top; y--) { const x = 7 + Math.round(Math.sin(y * 0.7) * 2); p.rect(x, y, 2, 1, 1); p.px(x, y, 2); }
  for (let y = 14; y >= top + 1; y -= 3) { const x = 7 + Math.round(Math.sin(y * 0.7) * 2), s = (y & 2) ? 1 : -1; p.rect(s > 0 ? x + 2 : x - 3, y - 1, 3, 2, 2); p.px(s > 0 ? x + 3 : x - 2, y - 1, 3); }
  for (const y of [3, 9]) if (y >= top) { p.line(2, y, 13, y + 1, 1); p.px(3, y, 2); p.px(12, y + 1, 2); }
};
P('bs_vine1', (p) => vine(p, 11));
P('bs_vine2', (p) => vine(p, 6));
P('bs_vine', (p) => vine(p, 0));
P('bs_runner', (p) => {
  p.line(15, 9, 11, 7, 1); p.line(11, 7, 8, 3, 1); p.line(8, 3, 8, 0, 1);
  p.line(15, 10, 11, 8, 2); p.px(12, 6, 2); p.px(13, 6, 3); p.px(9, 4, 2); p.px(10, 4, 3); p.px(7, 1, 2);
});
const ART = HH.blocky && HH.blocky.ART;
if (ART) {
  for (const [sh, [w, h]] of Object.entries(SIZES)) {
    const aw = w / 2, ah = h / 2, dry = [], wet = [[], []];
    for (let y = 0; y < ah; y++) {
      let s = '', s0 = '', s1 = '';
      for (let x = 0; x < aw; x++) {
        const edge = y === 0 || x === 0 || y === ah - 1 || x === aw - 1, rim = y <= 1 || x <= 1 || y >= ah - 2 || x >= aw - 2;
        s += edge ? '1' : rim ? '2' : ((x * 3 + y * 5) % 11 === 0 ? '1' : '3');
        s0 += rim ? '.' : ((x + y * 3) % 7 === 0 ? '2' : '1');
        s1 += rim ? '.' : ((x + y * 3 + 2) % 7 === 0 ? '2' : '1');
      }
      dry.push(s); wet[0].push(s0); wet[1].push(s1);
    }
    ART['bs_' + sh] = dry; HH.blocky.FIXED['bs_' + sh] = ['dgray', 'lgray']; HH.blocky.THIRD['bs_' + sh] = 'dbrown';
    for (const f of [0, 1]) { ART['bsw' + f + '_' + sh] = wet[f]; HH.blocky.FIXED['bsw' + f + '_' + sh] = ['blue', 'lblue']; }
  }
  ART.bs_chest = ['........', '........', '.111111.', '.122221.', '.111111.', '.123321.', '.122221.', '.111111.'];
  ART.bs_chesto = ['.111111.', '.122221.', '........', '.111111.', '.111111.', '.122221.', '.122221.', '.111111.'];
  ART.bs_vine1 = ['........', '........', '........', '........', '........', '..2.1...', '...11.2.', '...1....'];
  ART.bs_vine2 = ['........', '........', '..2.1...', '...11...', '....12..', '.2.1....', '...11.2.', '...1....'];
  ART.bs_vine = ['...12...', '.2.1....', '...11.2.', '1111111.', '..2.1...', '...11...', '.2.1.2..', '...11...'];
  ART.bs_runner = ['...1....', '...12...', '....1...', '....12..', '.....11.', '......11', '.......1', '........'];
}

// ---------- for tests and previews ----------
// frames of play time at which a region's basins are full (or dry)
const shiftOf = (biome) => (Gm.s && Gm.s.wx && Gm.s.wx.shift[biome]) || 0;
BS.fullAt = function (biome) { const B = WX.BIOME[biome]; return (WX.CYCLE * 4 + 900 - B.off - shiftOf(biome)) % WX.CYCLE; };
BS.dryAt = function (biome) { const B = WX.BIOME[biome]; return (WX.CYCLE * 4 + 4000 - B.off - shiftOf(biome)) % WX.CYCLE; };

})(globalThis.HH = globalThis.HH || {});
