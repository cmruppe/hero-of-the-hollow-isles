// Items: definitions (original names), icons, giving, and B-slot use.
(function (HH) {
'use strict';
const IT = HH.items = {};

// id -> definition. tiers: names per tier (save stores the tier number in s.items[id]).
// icon: [sprite, palette per tier]. b: usable from the B slot. kind: 'major' items gate progress.
IT.DEF = {
  sword:  { tiers: ['SHORE BLADE', 'IRONWOOD BLADE', 'STARSTEEL BLADE'], icon: ['sword', ['silver', 'teal', 'gold']] },
  boom:   { tiers: ['WINGSTONE', 'GALEWING'], icon: ['i_boom', ['brown', 'blue']], b: true },
  bombs:  { tiers: ['BLAST PODS'], icon: ['bomb', ['blue']], b: true },
  bow:    { tiers: ['REED BOW'], icon: ['i_bow', ['brown']], b: true },
  arrows: { tiers: ['REED ARROWS', 'GLASS ARROWS'], icon: ['i_arrow', ['brown', 'silver']] },
  candle: { tiers: ['EMBER LAMP', 'SUN LAMP'], icon: ['i_candle', ['blue', 'fire']], b: true },
  wand:   { tiers: ['TIDE WAND'], icon: ['i_wand', ['teal']], b: true },
  horn:   { tiers: ['GULL HORN'], icon: ['i_horn', ['gold']], b: true },
  bait:   { tiers: ['HONEYCOMB'], icon: ['i_bait', ['gold']], b: true },
  tonic:  { tiers: ['KELP TONIC', 'KELP TONIC'], icon: ['i_potion', ['teal', 'purple']], b: true },
  letter: { tiers: ['SEALED LETTER'], icon: ['i_letter', ['bone']] },
  raft:   { tiers: ['REED RAFT'], icon: ['i_raft', ['brown']] },
  ladder: { tiers: ['ROPE LADDER'], icon: ['i_ladder', ['brown']] },
  bracer: { tiers: ['BEAR BRACER'], icon: ['i_bracer', ['orange']] },
  mkey:   { tiers: ['WARDEN KEY'], icon: ['i_mkey', ['gold']] },
  shield: { tiers: ['DRIFTWOOD SHIELD', 'SHELLBACK SHIELD'], icon: ['i_shield', ['brown', 'teal']] },
  ring:   { tiers: ['SEA RING', 'DEEP RING'], icon: ['i_ring', ['blue', 'purple']] },
  map:    { tiers: ['CHART'], icon: ['i_map', ['bone']] },
  compass:{ tiers: ['LODESTONE'], icon: ['i_compass', ['silver']] },
};
// Shop and pickup goods that are not inventory items.
IT.GOODS = {
  bombs4:    { name: '4 BLAST PODS', icon: ['bomb', 'blue'] },
  arrows10:  { name: '10 ARROWS', icon: ['i_arrow', 'brown'] }, // arrows are ammunition
  bombup:    { name: 'BIGGER SATCHEL', icon: ['i_bombup', 'blue'] },
  satchel:   { name: 'POD SATCHEL', icon: ['i_satchel', 'brown'] },
  container: { name: 'HEARTSTONE', icon: ['container', 'heart'] },
  piece:     { name: 'HEART PIECE', icon: ['piece', 'heart'] },
  heart:     { name: 'HEART', icon: ['heart', 'heart'] },
  tonic1:    { name: 'KELP TONIC', icon: ['i_potion', 'teal'] },
  tonic2:    { name: 'DOUBLE TONIC', icon: ['i_tonic2', 'purple'] },
  shard:     { name: 'RELIC SHARD', icon: ['shard', 'gold'] },
  shell:     { name: 'SHELLS', icon: ['shell', 'shell'] },
};
// The B-slot items in inventory order (tonic slot shows the letter until a tonic is held).
// The third row holds the side-quest gear: Spring Feather, Grapple Claw and Dash Boots (see 86_gear.js).
IT.BSLOTS = ['boom', 'bombs', 'bow', 'candle', 'horn', 'bait', 'tonic', 'wand', 'feather', 'grapple', 'boots', ''];
// The pause menu's item grid, four across: where slot k sits (hy: the top of the play area). A fourth
// row (the bottles, 89_herostatus.js) packs the rows closer and starts a little higher.
IT.grid = function (hy) {
  const rows = IT.BSLOTS.length / 4, ch = rows > 3 ? 18 : rows > 2 ? 22 : 26, top = hy + (rows > 3 ? 14 : 18);
  return { rows, ch, top, fh: Math.min(20, ch + 2), xy: (k) => [124 + (k % 4) * 30, top + 6 + ((k / 4) | 0) * ch - (rows > 2 ? 2 : 0)] };
};
IT.PASSIVE = ['raft', 'ladder', 'bracer', 'mkey', 'shield', 'ring', 'arrows', 'letter', 'glove', 'fins', 'lantern'];

// Parse 'sword2' -> ['sword', 2]
IT.split = function (id) { const m = /^([a-z]+?)(\d)?$/.exec(id); return m ? [m[1], m[2] ? +m[2] : 0] : [id, 0]; };

IT.name = function (id) {
  if (IT.GOODS[id]) return IT.GOODS[id].name;
  const [base, t] = IT.split(id);
  const d = IT.DEF[base];
  if (!d) return id.toUpperCase();
  const s = HH.game.s;
  const tier = t || (s && s.items[base]) || 1;
  return d.tiers[Math.min(d.tiers.length, tier) - 1];
};

IT.drawIcon = function (ctx, id, x, y) {
  if (!id) return;
  if (IT.GOODS[id]) { const g = IT.GOODS[id].icon; HH.gfx.draw(ctx, g[0], x, y, g[1]); return; }
  let [base, t] = IT.split(id);
  const s = HH.game.s;
  if (base === 'tonic' && s && !s.potion && s.items.letter) base = 'letter';
  const d = IT.DEF[base];
  if (!d) return;
  if (!t) t = base === 'tonic' ? Math.max(1, (s && s.potion) || 1) : Math.max(1, (s && s.items[base]) || 1);
  const pals = d.icon[1];
  HH.gfx.draw(ctx, d.icon[0], x, y, pals[Math.min(pals.length, t) - 1]);
};

IT.has = function (base) { const s = HH.game.s; return !!(s && s.items[base]); };

// Whether the B slot item is available to select.
IT.owned = function (base) {
  const s = HH.game.s;
  if (!base) return false;
  if (base === 'tonic') return !!(s.potion || s.items.letter);
  if (base === 'bombs') return !!s.items.bombs;
  return !!s.items[base];
};

// Give an item or good. Returns the text shown when it is collected.
IT.give = function (id) {
  const G = HH.game, s = G.s;
  const [base, t] = IT.split(id);
  switch (id) {
    case 'bombs4': s.items.bombs = 1; s.bombs = Math.min(s.maxBombs, s.bombs + 4); break;
    case 'bombup': s.maxBombs = Math.min(16, s.maxBombs + 4); s.bombs = s.maxBombs; s.items.bombs = 1; break;
    case 'container': s.maxHp = Math.min(16 * 16, s.maxHp + 16); s.hp = Math.min(s.maxHp, s.hp + 16); break;
    case 'piece': {
      // four pieces make a heartstone
      s.pieces = (s.pieces || 0) + 1;
      if (s.pieces >= 4) { s.pieces -= 4; s.maxHp = Math.min(16 * 16, s.maxHp + 16); s.hp = s.maxHp; }
      else G.heal(16);
      const n = s.pieces;
      if (G.after) G.after(64, () => G.say(n ? 'A HEART PIECE. ' + ['', 'ONE', 'TWO', 'THREE'][n] + ' OF FOUR.' : 'FOUR PIECES! A WHOLE HEARTSTONE.', { wait: false, hold: 110 }));
      break;
    }
    case 'heart': G.heal(16); break;
    case 'tonic1': s.potion = Math.min(2, (s.potion || 0) + 1); break;
    case 'tonic2': s.potion = 2; break;
    case 'shard': s.shards = (s.shards || 0) + 1; break;
    case 'arrows10': IT.addArrows(10); break;
    default: {
      if (base === 'satchel') { s.items.bombs = 1; s.bombs = s.maxBombs; break; }
      if (!IT.DEF[base]) break;
      const tier = t || 1;
      s.items[base] = Math.max(s.items[base] || 0, tier);
      if (base === 'arrows' && !s.bSel && s.items.bow) s.bSel = 'bow';
      if (base === 'arrows') IT.addArrows(10);
    }
  }
  if (!s.bSel || !IT.owned(s.bSel)) { const first = IT.BSLOTS.find(IT.owned); s.bSel = first || null; }
  HH.sfx && HH.sfx('item');
  return IT.name(id);
};

// ---------- B-slot use ----------
IT.useB = function (p) {
  const G = HH.game, s = G.s;
  const id = s.bSel;
  if (!id || !IT.owned(id) || p.state !== 'walk') return;
  const fn = USE[id];
  if (fn) fn(p, G, s);
};
IT.useC = function () { };
// Arrows are counted like blast pods, and can be gathered before the bow is found
IT.maxArrows = () => HH.game.s.maxArrows || 30;
IT.addArrows = function (n) { const s = HH.game.s; s.arrows = Math.min(IT.maxArrows(), (s.arrows || 0) + n); };

const active = (kind) => HH.game.ents.filter(e => e.itemKind === kind && !e.dead).length;
const front = (p, d) => { const [dx, dy] = HH.DIRS[p.dir]; return [p.x + dx * (d || 16), p.y + dy * (d || 16)]; };
const pose = (p, t) => { p.state = 'busy'; p.timer = t || 8; p.useT = t || 8; };

const USE = {
  boom(p, G, s) {
    if (active('boom')) return;
    const I = HH.input;
    let [dx, dy] = HH.DIRS[p.dir];
    const d = I.dir();
    if (d.x && d.y) { dx = d.x; dy = d.y; }
    G.spawn(new Boomerang(p, dx, dy, s.items.boom));
    pose(p, 6);
  },
  bombs(p, G, s) {
    if (s.bombs <= 0 || active('bomb') >= 2) return;
    const [x, y] = front(p, 14);
    s.bombs--;
    G.spawn(new Bomb(x, y));
    HH.sfx && HH.sfx('place');
    pose(p, 6);
  },
  bow(p, G, s) {
    if (active('arrow')) return;
    if (!(s.arrows > 0)) { HH.sfx && HH.sfx('error'); return; }
    s.arrows--;
    const [dx, dy] = HH.DIRS[p.dir];
    const tier = s.items.arrows || 1;
    G.spawn(new HH.Projectile(p.x + dx * 10, p.y + dy * 10, dx * 4, dy * 4, {
      owner: 'player', hits: true, dmg: tier > 1 ? 4 : 2, spr: 'arrow', pal: tier > 1 ? 'silver' : 'brown', kind: 'arrow', itemKind: 'arrow', glass: tier > 1,
      onWall() { HH.spark(this.x, this.y); }, onEnd() { if (this.t < 60) HH.spark(this.x, this.y); },
    }));
    HH.sfx && HH.sfx('arrow');
    pose(p, 8);
  },
  candle(p, G, s) {
    if (active('flame')) return;
    if (s.items.candle < 2 && G.candleUsed) return;
    G.candleUsed = true;
    const [dx, dy] = HH.DIRS[p.dir];
    G.spawn(new Flame(p.x + dx * 12, p.y + dy * 12, dx, dy));
    HH.sfx && HH.sfx('fire');
    pose(p, 8);
  },
  wand(p, G, s) {
    if (active('magic')) return;
    const [dx, dy] = HH.DIRS[p.dir];
    G.spawn(new HH.Projectile(p.x + dx * 12, p.y + dy * 12, dx * 3.5, dy * 3.5, {
      owner: 'player', hits: true, dmg: 2, spr: 'magic', pal: 'magic', flash: 'teal', kind: 'magic', itemKind: 'magic',
      onEnd() { if (s.items.wandFire) G.spawn(new Flame(this.x, this.y, 0, 0)); },
    }));
    HH.sfx && HH.sfx('magic');
    pose(p, 10);
  },
  horn(p, G) {
    HH.sfx && HH.sfx('horn');
    pose(p, 30);
    if (G.playHorn) G.playHorn();
  },
  bait(p, G) {
    if (active('bait')) return;
    const [x, y] = front(p, 16);
    G.bait = G.spawn(new Bait(x, y));
    pose(p, 6);
    if (G.onBait) G.onBait(G.bait);
  },
  tonic(p, G, s) {
    if (!s.potion) { if (s.items.letter) G.say('THE LETTER IS SEALED WITH A GULL FEATHER. A HEALER WOULD KNOW IT.', { wait: true }); return; }
    s.potion--;
    G.healing = s.maxHp;
    HH.sfx && HH.sfx('heart');
    if (!s.potion && !s.items.letter) { s.bSel = IT.BSLOTS.find(IT.owned) || null; }
  },
};
IT.USE = USE;

// ---------- item entities ----------
class Boomerang extends HH.Ent {
  constructor(p, dx, dy, tier) {
    super(p.x + dx * 8, p.y + dy * 8);
    this.itemKind = 'boom'; this.tier = tier || 1;
    const sp = tier > 1 ? 3.5 : 3;
    const k = dx && dy ? 0.7071 : 1;
    this.vx = dx * sp * k; this.vy = dy * sp * k;
    this.range = tier > 1 ? 999 : 30; // frames out
    this.back = false; this.hitSet = new Set(); this.carry = [];
    this.drawAbove = true;
  }
  box() { return { x: this.x + 3, y: this.y + 3, w: 10, h: 10 }; }
  update() {
    const G = HH.game, p = G.player;
    this.t++;
    if ((this.t & 7) === 1) HH.sfx && HH.sfx('boom');
    if (!this.back) {
      this.x += this.vx; this.y += this.vy;
      const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16);
      const ch = G.room.get(tx, ty);
      const wall = ch !== null && HH.world.tt(ch).solid && !HH.world.tt(ch).water && !HH.world.tt(ch).pit;
      if (this.t > this.range || wall || this.x < -8 || this.y < -8 || this.x > 248 || this.y > 168) { this.back = true; if (wall) HH.spark(this.x, this.y); }
    } else {
      const sp = this.tier > 1 ? 3.5 : 3;
      const [vx, vy] = HH.aimAt(this.x, this.y, p.x, p.y, sp);
      this.x += vx; this.y += vy;
      if (Math.abs(this.x - p.x) < 6 && Math.abs(this.y - p.y) < 6) { this.dead = true; return; }
    }
    for (const e of G.ents) {
      if (e.isEnemy && !e.dead && !this.hitSet.has(e) && e.hittable() && HH.overlap(this.box(), e.box())) {
        this.hitSet.add(e);
        const r = e.hit(this.tier > 1 ? 2 : 1, Math.sign(this.vx), Math.sign(this.vy), 'boomerang', this);
        if (r !== 'ignore') this.back = true;
      } else if (e instanceof HH.Pickup && !e.dead && !e.price && !e.fixed && HH.overlap(this.box(), e.box())) {
        G.collect(e);
      }
    }
  }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, 'boom' + ((this.t >> 2) & 3), this.x + ox, this.y + oy, this.tier > 1 ? 'blue' : 'brown'); }
}
class Bomb extends HH.Ent {
  constructor(x, y) { super(x, y); this.itemKind = 'bomb'; this.fuse = 48; this.drawBelow = true; }
  update() {
    this.t++;
    if (this.t === this.fuse) {
      this.dead = true;
      HH.game.spawn(new Blast(this.x, this.y));
    }
  }
  draw(ctx, ox, oy) {
    const flash = this.t > 30 && (this.t & 2);
    HH.gfx.draw(ctx, 'bomb_lit', this.x + ox, this.y + oy, flash ? 'flash1' : 'blue');
  }
}
class Blast extends HH.Ent {
  constructor(x, y) {
    super(x, y); this.itemKind = 'blast'; this.drawAbove = true;
    HH.sfx && HH.sfx('bomb');
    HH.input.vibrate(40);
    const G = HH.game, cx = x + 8, cy = y + 8;
    // a warden is big: the blast reaches it within 14 of its body's edge, not its middle
    const near = (e) => { if (!e.def.warden) return Math.hypot(e.cx() - cx, e.cy() - cy) < 26; const b = e.box(); return Math.hypot(cx - HH.clamp(cx, b.x, b.x + b.w), cy - HH.clamp(cy, b.y, b.y + b.h)) < 14; };
    for (const e of G.ents) if (e.isEnemy && !e.dead && e.hittable() && near(e)) e.hit(4, Math.sign(e.cx() - cx), Math.sign(e.cy() - cy), 'bomb', this);
    if (G.bombAt) G.bombAt(cx, cy);
    G.shake = 12;
  }
  update() { this.t++; if (this.t >= 20) this.dead = true; }
  draw(ctx, ox, oy) {
    const f = (this.t >> 2) & 1;
    const pal = (this.t >> 1) & 1 ? 'fire' : 'flash1';
    for (const [dx, dy] of [[0, 0], [-10, -8], [10, -8], [-10, 8], [10, 8]]) if (this.t > 2 || !dx) HH.gfx.draw(ctx, 'blast' + f, this.x + dx + ox, this.y + dy + oy, pal);
  }
}
class Flame extends HH.Ent {
  constructor(x, y, dx, dy) { super(x, y); this.itemKind = 'flame'; this.dx = dx; this.dy = dy; this.hitSet = new Set(); this.burned = new Set(); }
  update() {
    const G = HH.game;
    this.t++;
    if (this.t <= 24 && (this.dx || this.dy)) {
      const nx = this.x + this.dx, ny = this.y + this.dy;
      const tx = Math.floor((nx + 8) / 16), ty = Math.floor((ny + 8) / 16);
      const ch = G.room.get(tx, ty);
      const tt = ch === null ? null : HH.world.tt(ch);
      if (tt && tt.burn) this.burn(tx, ty);
      if (tt && tt.solid && !tt.water) { this.dx = this.dy = 0; } else { this.x = nx; this.y = ny; }
    }
    const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16);
    this.burn(tx, ty);
    for (const e of G.ents) if (e.isEnemy && !e.dead && !this.hitSet.has(e) && e.hittable() && HH.overlap(this.box(), e.box())) { this.hitSet.add(e); e.hit(1, Math.sign(this.dx), Math.sign(this.dy), 'fire', this); }
    if (this.t > 80) this.dead = true;
  }
  burn(tx, ty) {
    const k = tx + ',' + ty;
    if (this.burned.has(k)) return;
    this.burned.add(k);
    if (HH.game.burnAt) HH.game.burnAt(tx, ty);
  }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, 'flame' + ((this.t >> 2) & 1), this.x + ox, this.y + oy, 'fire'); }
}
class Bait extends HH.Ent {
  constructor(x, y) { super(x, y); this.itemKind = 'bait'; this.drawBelow = true; }
  update() { this.t++; if (this.t > 600) this.dead = true; }
  draw(ctx, ox, oy) { if (this.t > 520 && (this.t & 4)) return; HH.gfx.draw(ctx, 'i_bait', this.x + ox, this.y + oy, 'gold'); }
}
IT.Boomerang = Boomerang; IT.Bomb = Bomb; IT.Blast = Blast; IT.Flame = Flame; IT.Bait = Bait;

// Hold an item over the head (cave gifts, treasure).
HH.Player.prototype.holdUp = function (id, frames) {
  this.state = 'hold'; this.timer = frames || 64; this.holdItem = id; this.kb = null;
};
const drawSword0 = HH.Player.prototype.drawSword;
HH.Player.prototype.drawSword = function (ctx, ox, oy) {
  drawSword0.call(this, ctx, ox, oy);
  if (this.state === 'hold' && this.holdItem) IT.drawIcon(ctx, this.holdItem, this.x + ox, this.y + oy - 14);
};

})(globalThis.HH = globalThis.HH || {});
