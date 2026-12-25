// Side-quest gear (original names and art): Spring Feather (hop), Grapple Claw, Dash Boots, Grip and
// Titan Gloves (lift and throw), Seal Fins (swim) and the Storm Lantern (lights dark vault rooms).
// None of it is ever needed to finish a quest: the solver checks that (see L.check in 64_logic.js).
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, W = HH.world, P = HH.Player.prototype;
const ex = () => !!Gm.s;
const has = (k, n) => ex() && (Gm.s.items[k] || 0) >= (n || 1);
// broken rock and smashed pots raise dust, not the bright puff a beaten foe leaves
const dust = (x, y) => { const e = HH.puff(x, y); if (e) e.soft = 1; return e; };

// ---------- items ----------
Object.assign(IT.DEF, {
  feather: { tiers: ['SPRING FEATHER'], icon: ['i_feather', ['teal']], b: true },
  grapple: { tiers: ['GRAPPLE CLAW'], icon: ['i_claw', ['silver']], b: true },
  boots:   { tiers: ['DASH BOOTS'], icon: ['i_boots', ['orange']], b: true },
  glove:   { tiers: ['GRIP GLOVES', 'TITAN GLOVES'], icon: ['i_glove', ['brown', 'purple']] },
  fins:    { tiers: ['SEAL FINS'], icon: ['i_fins', ['blue']] },
  lantern: { tiers: ['STORM LANTERN'], icon: ['i_lantern', ['gold']] },
});

// ---------- art ----------
const D = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
D('i_feather', (p) => { p.line(4, 14, 11, 2, 3); for (let i = 0; i < 6; i++) { p.line(5 + i, 12 - i * 2, 2 + i, 9 - i * 2, 2); p.line(6 + i, 12 - i * 2, 10 + i, 11 - i * 2, 2); } p.outline(1); p.px(11, 2, 3); });
D('i_claw', (p) => { p.rect(7, 6, 2, 9, 3); p.disc(8, 5, 2.5, 2); p.line(5, 6, 3, 1, 2); p.line(11, 6, 13, 1, 2); p.line(8, 4, 8, 0, 2); p.outline(1); p.px(8, 5, 3); });
D('i_boots', (p) => { p.rect(4, 2, 5, 9, 2); p.rect(4, 10, 9, 4, 2); p.rect(3, 14, 11, 1, 1); p.outline(1); p.rect(5, 4, 3, 1, 3); p.rect(9, 11, 3, 1, 3); p.line(1, 6, 3, 6, 3); p.line(0, 9, 3, 9, 3); });
D('i_glove', (p) => { p.rect(4, 7, 8, 7, 2); for (const x of [4, 6, 8, 10]) p.rect(x, 3, 2, 5, 2); p.rect(12, 8, 2, 4, 2); p.outline(1); p.rect(4, 12, 8, 1, 3); p.px(6, 9, 3); });
D('i_fins', (p) => { p.ell(5, 9, 3.5, 6, 2); p.ell(11, 9, 3.5, 6, 2); p.outline(1); p.line(5, 5, 5, 13, 3); p.line(11, 5, 11, 13, 3); });
D('i_lantern', (p) => { p.rect(5, 4, 6, 9, 2); p.rect(4, 13, 8, 2, 1); p.rect(6, 1, 4, 3, 1); p.outline(1); p.rect(6, 6, 4, 5, 3); p.px(8, 8, 1); });
D('claw_head', (p) => { p.rect(6, 6, 4, 4, 2); p.line(5, 7, 3, 2, 3); p.line(10, 7, 12, 2, 3); p.line(8, 6, 8, 1, 3); p.outline(1); });
D('chain', (p) => { p.disc(2, 2, 1.4, 2); p.outline(1); }, 5, 5);
D('pot_obj', (p) => { p.ell(8, 10, 6, 5, 2); p.rect(5, 3, 6, 3, 2); p.outline(1); p.rect(4, 9, 8, 1, 3); p.px(6, 4, 3); });
D('rock_obj', (p) => { p.ell(8, 9, 6.5, 5.5, 2); p.outline(1); p.px(6, 6, 3); p.px(7, 6, 3); p.px(10, 11, 1); });
D('bush_obj', (p) => { for (const [x, y] of [[5, 7], [11, 7], [8, 5], [6, 11], [10, 11]]) p.disc(x, y, 3.4, 2); p.outline(1); p.px(7, 6, 3); p.px(10, 9, 3); });
D('boulder_obj', (p) => { p.ell(8, 8, 7.5, 7, 2); p.outline(1); p.line(4, 6, 8, 4, 3); p.px(11, 11, 1); p.px(5, 11, 1); });
D('jshadow', (p) => { p.ell(8, 3, 6, 2, 1); }, 16, 6);
D('ripple', (p) => { p.rect(0, 2, 16, 6, 2); for (let x = 0; x < 16; x += 4) { p.px(x + 1, 2, 3); p.px(x + 2, 1, 3); } p.rect(2, 4, 12, 1, 3); }, 16, 8);

// ---------- passing over tiles ----------
P.JUMP = 24;
const canPass1 = P.canPass;
P.canPass = function (ch, t, tx, ty) {
  if (ex()) {
    if (this.state === 'pull') return true;                       // reeled across by the claw
    if (this.jumpT > 0 && t && (t.water || t.pit || t.hole)) return true; // hopping over a gap
    if (t && t.water && has('fins') && Gm.area === 'ow' && this.state !== 'raft') return true; // swimming
  }
  return canPass1.call(this, ch, t, tx, ty);
};
const feetCh = (p) => { const [tx, ty] = p.feetTile(); return Gm.room.get(tx, ty); };
const wet = (ch) => ch !== null && W.tt(ch).water;
const gap = (ch) => ch !== null && (W.tt(ch).water || W.tt(ch).pit || W.tt(ch).hole);

// ---------- the hero's gear states ----------
const upd1 = P.update;
P.update = function () {
  if (!ex()) return upd1.call(this);
  const I = HH.input, s = Gm.s;
  if (this.state === 'walk' && Gm.msgLock()) return upd1.call(this);
  if (this.kb && !this.jumpT) { this.carry = null; return upd1.call(this); }
  switch (this.state) {
    case 'lift': if (--this.timer <= 0) this.state = 'walk'; return;
    case 'dashc': return dashCharge(this, I);
    case 'dash': return dashRun(this, I);
    case 'claw': this.moving = false; if (!this.claw || this.claw.dead) this.state = 'walk'; return;
    case 'pull': return pull(this);
  }
  if (this.jumpT > 0) {
    if (this.inv > 0) this.inv--;
    this.jumpT--;
    const d = I.dir();
    this.walk(Gm.room, d.x, d.y, HH.PLAYER_SPEED);
    if (this.jumpT === 0) land(this);
    return;
  }
  if (this.state === 'walk' && this.carry) {
    if (this.inv > 0) this.inv--;
    if (I.pressed.A || I.pressed.B) { throwIt(this); return; }
    const d = I.dir();
    this.walk(Gm.room, d.x, d.y, this.carry.heavy ? 1.0 : 1.25);
    return;
  }
  if (this.state === 'walk' && I.pressed.A && !this.swimming && tryLift(this)) return;
  upd1.call(this);
  // swimming follows the water under the feet; safe ground is remembered for falls
  const sw = this.state === 'walk' && has('fins') && Gm.area === 'ow' && wet(feetCh(this));
  if (sw !== !!this.swimming) { this.swimming = sw; this.speedMul = sw ? 0.7 : null; if (sw) HH.sfx && HH.sfx('splash'); }
  if (this.state === 'walk' && !this.swimming && !gap(feetCh(this))) this.safe = { x: this.x, y: this.y };
};
P.useJump = function () {
  if (this.jumpT > 0 || this.swimming || this.carry) return;
  this.jumpT = P.JUMP;
  HH.sfx && HH.sfx('jump');
};
function land(p) {
  const ch = feetCh(p);
  if (!gap(ch)) return;
  if (wet(ch) && has('fins') && Gm.area === 'ow') { p.swimming = true; p.speedMul = 0.7; return; }
  // fell in: back to the last safe ground, a little hurt
  HH.puff(p.x, p.y);
  const back = p.safe || { x: 120, y: 120 };
  p.x = back.x; p.y = back.y;
  const s = Gm.s;
  s.hp = Math.max(0, s.hp - 8); p.inv = 60;
  HH.sfx && HH.sfx('hurt');
  if (s.hp <= 0) Gm.die();
}

// ---------- Dash Boots: tap the item key to set your feet, aim, tap it again to run ----------
// While aiming ('dashc') the hero stands still and the directions only turn them. A second tap of
// the item key runs that way until something is in the way (cracked rock breaks) or a tap of the item
// key or the sword stops the run. The sword also calls off the aim.
const AIM = ['up', 'down', 'left', 'right'];
function dashCharge(p, I) {
  p.moving = false; p.timer++; p.anim += 1;
  const turn = AIM.find(d => I.pressed[d]) || AIM.find(d => I.held[d]);
  if (turn) p.dir = turn;
  if (I.pressed.A) { p.state = 'walk'; return; }
  if (I.pressed.B && p.timer > 1) { p.state = 'dash'; p.timer = 0; p.hitSet = new Set(); HH.sfx && HH.sfx('dash'); }
}
function dashRun(p, I) {
  if (I.pressed.B || I.pressed.A) { p.state = 'walk'; return; }
  p.timer++; p.anim += 2;
  const [dx, dy] = HH.DIRS[p.dir];
  const m = p.moveAxis(Gm.room, dx, dy, 3);
  if (p.timer % 6 === 0) Gm.spawn(new HH.Effect(p.x, p.y + 8, 'puff', 'white', 10, { pal2: 'gray' })).soft = 2; // Modern and Ultra draw their own dust
  const hb = p.hitbox();
  for (const e of Gm.ents) if (e.isEnemy && !e.dead && !p.hitSet.has(e) && e.hittable() && HH.overlap(hb, e.box())) { p.hitSet.add(e); e.hit(2, dx, dy, 'dash', p); }
  if (m >= 2.5) return;
  // something in the way: cracked rock breaks, anything else stops the run with a bump
  const f = p.feet(), tx = Math.floor((f.x + f.w / 2 + dx * 10) / 16), ty = Math.floor((f.y + f.h / 2 + dy * 10) / 16);
  const ch = Gm.room.get(tx, ty);
  if (ch !== null && W.tt(ch).dash) {
    Gm.setTile(tx, ty, Gm.area === 'ow' ? Gm.groundCh() : '_', true);
    dust(tx * 16, ty * 16); Gm.secret(); Gm.shake = 6;
    return;
  }
  if (p.x <= -3 || p.x >= 243 || p.y <= -3 || p.y >= 163) return; // running off the screen: let it scroll
  p.state = 'walk'; Gm.shake = 6;
  p.kb = { dx: -dx, dy: -dy, t: 3 };
  HH.sfx && HH.sfx('bump');
}
const scroll1 = Gm.beginScroll;
Gm.beginScroll = function () { const p = Gm.player; if (p && (p.state === 'dash' || p.state === 'dashc')) p.state = 'walk'; return scroll1.apply(this, arguments); };

// ---------- Grip / Titan Gloves: A in front of a pot, light rock or bush lifts it; A or B throws ----------
const LIFT = { p: ['pot_obj', 'brown', 1], o: ['rock_obj', 'gray', 1], b: ['bush_obj', 'green', 1], Q: ['boulder_obj', 'gray', 2] };
function tryLift(p) {
  if (!has('glove') || p.carry || p.jumpT > 0) return false;
  const [dx, dy] = HH.DIRS[p.dir], f = p.feet();
  const tx = Math.floor((f.x + f.w / 2 + dx * 10) / 16), ty = Math.floor((f.y + f.h / 2 + dy * 10) / 16);
  const ch = Gm.room.get(tx, ty), L = LIFT[ch];
  if (!L || (ch === 'b' && Gm.area !== 'ow') || Gm.s.items.glove < L[2]) return false;
  const d = Gm.area === 'ow' ? Gm.doorAt(tx, ty) : null;
  if (ch === 'b' && d && d.hidden === 'burn') { Gm.setTile(tx, ty, 'S', true); Gm.secret(); }
  else Gm.setTile(tx, ty, Gm.area === 'ow' ? Gm.groundCh() : '_', ch === 'Q');
  if (ch === 'Q') Gm.secret();
  p.carry = { spr: L[0], pal: L[1], heavy: L[2] > 1, pot: ch === 'p' };
  Gm.liftedTile = ty * 16 + tx;
  p.state = 'lift'; p.timer = 8;
  HH.sfx && HH.sfx('lift');
  return true;
}
class Thrown extends HH.Ent {
  constructor(p, c) {
    super(p.x, p.y);
    const [dx, dy] = HH.DIRS[p.dir];
    this.vx = dx * 3; this.vy = dy * 3; this.c = c; this.z = 12; this.drawAbove = true; this.itemKind = 'thrown';
  }
  update() {
    this.t++;
    this.x += this.vx; this.y += this.vy; this.z = Math.max(0, 12 - this.t * 0.45);
    const box = { x: this.x + 3, y: this.y + 3, w: 10, h: 10 };
    for (const e of Gm.ents) if (e.isEnemy && !e.dead && e.hittable() && HH.overlap(box, e.box())) { e.hit(this.c.heavy ? 4 : 2, Math.sign(this.vx), Math.sign(this.vy), 'throw', this); return this.smash(); }
    const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16), ch = Gm.room.get(tx, ty);
    if (ch === null || (W.tt(ch).solid && !W.tt(ch).water && !W.tt(ch).pit) || this.t >= 24) this.smash();
  }
  smash() {
    this.dead = true;
    dust(this.x, this.y); HH.sfx && HH.sfx('smash');
    if (HH.hd && HH.hd.isUltra && HH.hdfx) HH.hdfx.tileBurst(this.x + 8, this.y + 8, this.c.spr === 'bush_obj' ? 'bush' : this.c.pot ? 'pot' : 'rock', Gm.room.screen && Gm.room.screen.biome);
    if (this.c.pot) { const r = HH.grand(); if (r < 0.3) Gm.spawn(new HH.Pickup(Math.round(this.x), Math.round(this.y), 'shell')); else if (r < 0.45) Gm.spawn(new HH.Pickup(Math.round(this.x), Math.round(this.y), 'heart')); }
  }
  draw(ctx, ox, oy) {
    HH.gfx.draw(ctx, 'jshadow', this.x + ox, this.y + 12 + oy, 'dark');
    HH.gfx.draw(ctx, this.c.spr, this.x + ox, this.y - this.z + oy, this.c.pal);
  }
}
function throwIt(p) {
  Gm.spawn(new Thrown(p, p.carry));
  p.carry = null; p.state = 'busy'; p.timer = 8; p.throwAt = HH.frame;
  HH.sfx && HH.sfx('throw');
}

// ---------- Grapple Claw: fires up to six tiles; posts pull you over, small foes are stunned ----------
class Claw extends HH.Ent {
  constructor(p) {
    super(p.x, p.y);
    const [dx, dy] = HH.DIRS[p.dir];
    this.dx = dx; this.dy = dy; this.p = p; this.dist = 0; this.phase = 'out'; this.itemKind = 'claw'; this.drawAbove = true; this.got = null;
  }
  head() { return this.post || { x: this.p.x + 8 + this.dx * (8 + this.dist), y: this.p.y + 8 + this.dy * (8 + this.dist) }; }
  update() {
    this.t++;
    const p = this.p;
    if (this.phase === 'out') {
      this.dist += 5;
      const h = this.head(), box = { x: h.x - 4, y: h.y - 4, w: 8, h: 8 };
      for (const e of Gm.ents) {
        if (e.isEnemy && !e.dead && e.hittable() && HH.overlap(box, e.box())) { if (!e.def.boss && e.maxHp <= 6) { e.stun = Math.max(e.stun || 0, 90); HH.sfx && HH.sfx('stun'); } else HH.spark(h.x - 8, h.y - 8); this.phase = 'back'; return; }
        if (e instanceof HH.Pickup && !e.dead && !e.price && !e.shop && HH.overlap(box, e.box())) { this.got = e; this.phase = 'back'; return; }
      }
      const tx = Math.floor(h.x / 16), ty = Math.floor(h.y / 16), ch = Gm.room.get(tx, ty), t = ch === null ? null : W.tt(ch);
      if (t && t.post) { // latch on: the hero is reeled to the tile before the post
        this.phase = 'hold'; p.state = 'pull'; this.post = { x: tx * 16 + 8, y: ty * 16 + 8 };
        p.pullTo = { x: (tx - this.dx) * 16, y: (ty - this.dy) * 16 };
        HH.sfx && HH.sfx('clink');
        return;
      }
      if (ch === null || (t.solid && !t.water && !t.pit && !t.hole)) { HH.spark(h.x - 8, h.y - 8); this.phase = 'back'; return; }
      if (this.dist >= 96) this.phase = 'back';
    } else if (this.phase === 'back') {
      this.dist -= 6;
      if (this.got) { const h = this.head(); this.got.x = h.x - 8; this.got.y = h.y - 8; }
      if (this.dist <= 0) { this.dead = true; if (p.state === 'claw') p.state = 'walk'; if (this.got && !this.got.dead) Gm.collect(this.got); }
    } else if (this.phase === 'hold') {
      if (p.state !== 'pull') this.dead = true;
      else this.dist = Math.hypot(this.post.x - p.x - 8, this.post.y - p.y - 8);
    }
  }
  draw(ctx, ox, oy) {
    const p = this.p, h = this.head(), x0 = p.x + 8, y0 = p.y + 8;
    const n = Math.floor(this.dist / 7);
    for (let i = 1; i < n; i++) { const k = i / n; HH.gfx.draw(ctx, 'chain', x0 + (h.x - x0) * k - 2 + ox, y0 + (h.y - y0) * k - 2 + oy, 'silver'); }
    const rot = this.dy < 0 ? 0 : this.dx > 0 ? 1 : this.dy > 0 ? 2 : 3;
    HH.gfx.draw(ctx, 'claw_head', h.x - 8 + ox, h.y - 8 + oy, 'silver', false, rot);
  }
}
function pull(p) {
  const t = p.pullTo, dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
  if (d <= 4) { p.x = t.x; p.y = t.y; p.state = 'walk'; if (p.claw) p.claw.dead = true; return; }
  p.x += dx / d * 4; p.y += dy / d * 4; p.anim++;
}

// ---------- B-slot uses ----------
IT.USE.feather = (p) => p.useJump();
IT.USE.grapple = (p) => {
  if (Gm.ents.some(e => e.itemKind === 'claw' && !e.dead)) return;
  p.claw = Gm.spawn(new Claw(p)); p.state = 'claw';
  HH.sfx && HH.sfx('claw');
};
IT.USE.boots = (p) => { p.state = 'dashc'; p.timer = 0; };
const candle1 = IT.USE.candle;
IT.USE.candle = (p, G, s) => { candle1(p, G, s); if (G.vault && ex()) (G.vault.lit = G.vault.lit || {})[HH.dungeon.key(G.room)] = 1; };

// ---------- drawing the hero: hop arc, swimming, carried things ----------
const draw1 = P.draw;
P.draw = function (ctx, ox, oy) {
  if (this.jumpT > 0) {
    const k = (P.JUMP - this.jumpT) / P.JUMP, h = Math.sin(k * Math.PI) * 10;
    HH.gfx.draw(ctx, 'jshadow', this.x + ox, this.y + 12 + oy, 'dark');
    this.y -= h; draw1.call(this, ctx, ox, oy); this.y += h;
    return;
  }
  draw1.call(this, ctx, ox, oy);
  if (this.swimming) HH.gfx.draw(ctx, 'ripple', this.x + ox, this.y + 9 + oy, 'blue');
  if (this.carry) HH.gfx.draw(ctx, this.carry.spr, this.x + ox, this.y - 11 + oy, this.carry.pal);
};

// ---------- dark vault rooms (Expanded): dim unless the lantern is carried or a flame was lit here ----------
Gm.isDark = function (room) {
  room = room || Gm.room;
  if (!ex() || !room || room.kind !== 'dungeon' || !room.rdef || room.rdef.boss || !Gm.vault) return false;
  const def = Gm.vault.def;
  if (def.ruin) return false; // ruins lie open to the sky
  if (room.rx === def.entry[0] && room.ry === def.entry[1]) return false;
  return room.n >= 3 && (room.rx * 7 + room.ry * 3 + room.n) % 3 === 0;
};
Gm.isLit = function (room) { room = room || Gm.room; return has('lantern') || !!(Gm.vault && Gm.vault.lit && Gm.vault.lit[HH.dungeon.key(room)]); };
let darkCv = null;
const overlay1 = Gm.drawOverlay;
Gm.drawOverlay = function (ctx, hy) {
  if (overlay1) overlay1.call(this, ctx, hy);
  if (Gm.scroll || !Gm.isDark() || Gm.isLit() || (HH.hd && HH.hd.drawn)) return; // Modern and Ultra darken the lit scene instead
  const p = Gm.player, cx = p.x + 8, cy = p.y + 8 + hy;
  const lamps = Gm.ents.filter(e => e.lightR && !e.dead && !e.hidden && !(e.spawnT > 0));
  if (!lamps.length) {
    const gr = ctx.createRadialGradient(cx, cy, 18, cx, cy, 58);
    gr.addColorStop(0, 'rgba(2,2,8,0)'); gr.addColorStop(1, 'rgba(2,2,8,0.94)');
    ctx.save(); ctx.fillStyle = gr; ctx.fillRect(0, hy, 256, 176); ctx.restore();
    return;
  }
  // a foe that gives light (the Lampwing): darkness with a hole round the hero and one round each light
  const cv = darkCv || (darkCv = HH.gfx.makeCanvas(256, 176)), g = cv.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 256, 176);
  g.fillStyle = 'rgba(2,2,8,0.94)'; g.fillRect(0, 0, 256, 176);
  g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r0, r1) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r1, y - r1, r1 * 2, r1 * 2); };
  hole(cx, cy - hy, 18, 58);
  for (const e of lamps) { const r = e.lightR * (0.94 + 0.06 * Math.sin(e.t * 0.3)); hole(e.cx(), e.cy(), r * 0.3, r); }
  g.globalCompositeOperation = 'source-over';
  ctx.drawImage(cv, 0, hy);
};

HH.gear = { Claw, Thrown, tryLift, land };

})(globalThis.HH = globalThis.HH || {});
