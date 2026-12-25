// Dunecoil, the sand wyrm: the last warden, of the desert (original design; see PLAN_TOWNS_WARDENS.md).
// W3a: its art in every mode, its holes, ripples and cracks, and the sleeping lair's shed skin and
// sealed hollow. W3b: the fight (below the art). It is posed with these fields:
//  - e.state: 'under' (a ripple in the sand), 'crack' (the ground cracks in a ring), 'rise', 'up',
//    'dive', 'strand' (stranded on a glassed hole)
//  - e.hx, e.hy: the centre of the hole it is in; e.rise: 0 (in the hole) to 1 (reared up);
//    e.sway: px of sideways sway at the head; e.mouth: jaws open
//  - e.rx, e.ry: the ripple's centre while under; e.lx, e.ly: the head's lunge
//  - e.posed: a still (screenshots, tests): the AI only places it
// Its head is the hit box: e.x, e.y is the head's top-left (32x28).
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const G = HH.gfx, DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR;
const DC = HH.dunecoil = {};

// [outline, plates, horn (the horns, the ridge down the head, the mandibles and teeth, the spines), eyes]
G.PAL.dunewyrm = ['', 'r4', 'r3', 'o1', 'g1']; // russet plates, amber horn, dim milky eyes (it lives in the dark)
G.PAL.dunewyrm2 = ['', 'p4', 'p3', 'o1', 'g1']; // Quest 2: dusky violet
if (G.PAL.flash1 && !G.PAL.flash1[4]) G.PAL.flash1[4] = 'w'; // a struck wyrm's eyes flash too
G.PAL.dunesand = ['', 's4', 's2', 's1'];
G.PAL.dunehole = ['', 's5', 's3', 's2'];
G.PAL.duneglass = ['', 't3', 't1', 'w'];
G.PAL.dunecrack = ['', 's5', 's4', 's3'];
G.PAL.duneskin = ['', 's4', 's2', 's1'];

// ---------- Classic art ----------
// the head, seen from above and in front, jaws toward the bottom: 0 closed, 1 open
for (const f of [0, 1]) P('dc_head' + f, (p) => {
  const open = f === 1;
  p.ell(16, 11, 13, 9.5, 2); // the carapace: a broad, blunt digging wedge
  p.ell(16, 17, 10.5, 6.5, 2);
  if (open) { p.ell(7.5, 22, 5, 4.5, 2); p.ell(24.5, 22, 5, 4.5, 2); p.ell(16, 22.5, 5.5, 4.2, 1); }
  else for (let y = 17; y <= 26; y++) { const h = Math.round(10 - (y - 17) * 1.05); if (h > 0) p.rect(16 - h, y, h * 2, 1, 2); } // one tapered digging wedge
  // two bone horns curving up from the back of the head, each the mirror of the other, clear of the edges
  for (const m of [(x) => x, (x) => 31 - x]) for (const [x, y] of [[2, 0], [2, 1], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5], [6, 5]]) p.px(m(x), y + 1, 3);
  p.outline(1);
  // three plate seams arcing across the carapace
  for (const [y0, k] of [[5, 3], [9, 4], [13, 3.5]]) for (let x = 6; x <= 26; x++) { const d = (x - 16) / 10; p.px(x, Math.round(y0 + d * d * k), 1); }
  for (let y = 3; y <= 15; y += 2) p.px(16, y, 3); // a bone ridge down the middle
  for (const [x, y] of [[9, 4], [23, 4], [7, 9], [25, 9]]) p.px(x, y, 3);
  for (const [x, y] of [[10, 15], [22, 15], [12, 17], [20, 17]]) { p.px(x, y, 4); p.px(x, y - 1, 1); } // four dim eyes, on the head plate above the jaws (they stay put when the mouth opens)
  if (open) { for (const x of [12, 15, 18]) p.px(x + 1, 19, 3); for (const x of [12, 16, 19]) p.px(x, 25, 3); p.line(4, 25, 6, 27, 3); p.line(28, 25, 26, 27, 3); }
  else { p.line(8, 19, 15, 26, 3); p.line(24, 19, 17, 26, 3); p.px(16, 27, 3); for (const y of [21, 23]) p.line(16 - (25 - y), y, 16 + (25 - y) - 1, y, 1); } // bone mandibles meet at the tip; plate seams across the snout
}, 32, 28);
// a body ring, seen a little from above: a wide band of plate with a bone spine and a spike each side
P('dc_seg', (p) => {
  p.ell(12, 7, 10.5, 5.5, 2); p.px(0, 7, 2); p.px(23, 7, 2); p.outline(1);
  for (let x = 4; x <= 20; x++) { const d = (x - 12) / 8; p.px(x, Math.round(5 + d * d * 2.5), 1); }
  p.px(12, 3, 3); p.px(11, 3, 3); p.px(13, 3, 3); p.px(0, 7, 3); p.px(23, 7, 3);
}, 24, 14);
// its hole: a crater rim of churned sand round a dark throat; glassed, a sheet of green glass
P('dc_hole', (p) => {
  p.ell(16, 8, 15, 7, 2); p.outline(1);
  p.ell(16, 8.5, 10.5, 4.5, 1);
  for (const [x, y] of [[4, 6], [28, 6], [9, 3], [23, 3], [16, 2]]) p.px(x, y, 3);
}, 32, 16);
P('dc_glass', (p) => {
  p.ell(16, 8, 15, 7, 2); p.outline(1);
  p.ell(16, 8.5, 10.5, 4.5, 1); p.ell(16, 8.5, 9.5, 3.8, 2);
  p.line(10, 8, 14, 6, 3); p.line(18, 11, 21, 9, 3); p.px(24, 7, 3); p.px(8, 10, 3);
}, 32, 16);
// the ripple of the wyrm moving under the sand: a mound with furrows behind, in two frames
for (const f of [0, 1]) P('dc_ripple' + f, (p) => {
  p.ell(12, 7, 9, 4, 2); p.outline(1);
  p.ell(12, 6, 6, 2, 3);
  const a = f ? 1 : 0;
  for (const [x, y] of [[2 + a, 10], [5 - a, 11], [19 + a, 11], [22 - a, 10]]) p.px(x, y, 3);
  p.px(9 + a * 4, 5, 2);
}, 24, 12);
// the ground cracking in a ring before it erupts: two frames, wider in the second
for (const f of [0, 1]) P('dc_crack' + f, (p) => {
  const r = f ? 1 : 0.8;
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 + (i & 1) * 0.2, c = Math.cos(a), s = Math.sin(a);
    const x0 = 16 + c * 8 * r, y0 = 8 + s * 3.5 * r, x1 = 16 + c * 14 * r, y1 = 8 + s * 6.5 * r;
    p.line(Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), 1);
    p.px(Math.round(x1), Math.round(y1), 2);
  }
  p.ell(16, 8, 4 * r, 2 * r, 2); p.px(16, 8, 1);
}, 32, 16);
// the sleeping lair: a vast shed skin lying in a curve, and the sealed hollow it sleeps under
P('dc_skin', (p) => {
  const pts = [];
  for (let i = 0; i < 9; i++) { const k = i / 8; pts.push([8 + k * 50, 16 + Math.sin(k * Math.PI * 1.6) * 8, 7 - k * 3.4]); }
  for (const [x, y, r] of pts) p.ell(x, y, r, r * 0.8, 2);
  p.outline(1);
  for (const [x, y, r] of pts) { p.ell(x, y, r * 0.55, r * 0.45, 3); p.px(Math.round(x), Math.round(y - r * 0.8), 1); }
  // the empty head husk, horns and all, at the thick end
  p.line(2, 10, 0, 6, 2); p.line(13, 10, 15, 6, 2); p.px(0, 5, 3); p.px(15, 5, 3);
}, 64, 32);
P('dc_hollow', (p) => {
  p.ell(24, 12, 23, 10, 2); p.outline(1);
  p.ell(24, 13, 17, 6.5, 3);
  // a crust of sand plates, split by dry seams
  for (const [a, b, c, d] of [[10, 12, 18, 10], [18, 10, 24, 14], [24, 14, 31, 11], [31, 11, 38, 13], [18, 10, 17, 17], [31, 11, 33, 17], [24, 14, 25, 19]]) p.line(a, b, c, d, 1);
  for (const [x, y] of [[13, 15], [28, 16], [36, 15], [21, 12]]) p.px(x, y, 2);
}, 48, 24);
// what is left once it falls: a bleached spine and ribs half in the sand. 32x16.
P('wdmark_dunecoil', (p) => {
  for (let i = 0; i < 6; i++) { const x = 4 + i * 5, y = 9 + Math.round(Math.sin(i * 1.1) * 2); p.line(x, y - 4, x + 1, y + 4, 2); p.disc(x + 0.5, y, 1.6, 2); }
  p.line(3, 9, 29, 9, 2);
  p.ell(29, 8, 3, 2.5, 2);
  p.outline(1);
  for (let i = 0; i < 6; i++) p.px(4 + i * 5, 9 + Math.round(Math.sin(i * 1.1) * 2), 3);
}, 32, 16);
// the sign on a neighbouring screen: a furrow ploughed through the sand, pointing toward the lair
P('wdsand', (p) => {
  for (const s of [-1, 1]) for (let y = 0; y < 16; y++) { const x = 8 + s * (4 + Math.round(Math.sin(y * 0.5) * 0.8)); p.px(x, y, 2); p.px(x + s, y, 3); }
  for (let y = 1; y < 16; y += 3) p.px(8 + ((y >> 1) & 1 ? 1 : -1), y, 1);
  for (const [x, y] of [[1, 3], [15, 7], [0, 12], [14, 14]]) p.px(x, y, 2);
}, 16, 16);

// ---------- Blocky art (at 2x2 pixels) ----------
if (HH.blocky && HH.blocky.ART) {
  const A = HH.blocky.ART;
  A.dc_head0 = ['.2............2.', '.22..111111..22.', '..111111211111..', '.11111111111111.', '.11111111211111.', '1111111111111111', '.11113112131111.', '.11111311311111.', '..1.11111111.1..', '..211111111112..', '...2111111112...', '....21111112....', '.....211112.....', '.......22.......'];
  A.dc_head1 = ['.2............2.', '.22..111111..22.', '..111111211111..', '.11111111111111.', '.11111111211111.', '1111111111111111', '.11113112131111.', '.11111311311111.', '.2..1......1..2.', '222..2.22.2..222', '222..........222', '.22..2.22.2..22.', '.2............2.', '................'];
  A.dc_seg = ['...111111...', '.1111111111.', '111111111111', '111111111111', '111222222111', '.1111111111.', '....1111....'];
  A.dc_hole = ['...1111111111...', '.11111111111111.', '111..........111', '11............11', '111..........111', '.11111111111111.', '...1111111111...', '................'];
  A.dc_glass = ['...1111111111...', '.11111111111111.', '1112222222222111', '1122.222222.2211', '1112222222222111', '.11111111111111.', '...1111111111...', '................'];
  A.dc_ripple0 = ['............', '....1111....', '..11111111..', '.1111111111.', '1.11111111.1', '............'];
  A.dc_ripple1 = ['............', '....1111....', '..11111111..', '.1111111111.', '.1.111111.1.', '............'];
  A.dc_crack0 = ['................', '...1...1...1....', '....1..1..1.....', '..11...11...11..', '....1..1..1.....', '...1...1...1....', '................', '................'];
  A.dc_crack1 = ['..1....1....1...', '...1...1...1....', '11...1...1...11.', '......111.......', '11...1...1...11.', '...1...1...1....', '..1....1....1...', '................'];
  A.dc_skin = ['................................', '.1....1.........................', '.111111.....1111................', '11111111..11111111.......111....',
    '1.1111.1.111.11.111....11111111.', '11111111.11.1111.11..111.11.1111', '.111111..1111111111.111111111.1.', '..1111....11111111..1111111.....',
    '...........1111.......1111......', '................................', '................................', '................................',
    '................................', '................................', '................................', '................................'];
  A.dc_hollow = ['......111111111111......', '...111111111111111111...', '.1111..............1111.', '111...1.....1....1...111', '11.....1...1.1..1.....11',
    '111.....111...11.....111', '.1111..............1111.', '...111111111111111111...', '......111111111111......', '........................', '........................', '........................'];
  A.wdmark_dunecoil = ['..1....1....1...', '..1.1..1.1..1.1.', '.11111111111111.', '1111111111111111', '.11111111111111.', '..1.1..1.1..1.1.', '..1....1....1...', '................'];
  if (HH.blocky.THIRD) HH.blocky.THIRD.dc_head0 = HH.blocky.THIRD.dc_head1 = 'black'; // the eyes (the horn is the partner colour, as on its rings)
  if (HH.blocky.FIXED) HH.blocky.FIXED.dc_glass = ['lblue', 'white']; // glass reads as glass, whatever the sand
  A.wdsand = ['.1....1.', '.1....1.', '11....11', '.1....1.', '.1....1.', '11....11', '.1....1.', '.1....1.'];
}

// ---------- the warden ----------
DEF.dunecoil = { name: 'Dunecoil', pal: ['dunewyrm', 'dunewyrm2'], hp: [24, 32], dmg: [16, 24], speed: [1, 1.3], ai: 'dunecoil', warden: 1, noKnock: 1, noDrop: 1 };
SPR.dunecoil = (e) => 'dc_head' + (e.mouth ? 1 : 0);
DC.SEGS = 4;
DC.REAR = 30; // how far above its hole the head rears at full height
// where the head and each ring sit: from the hole (i = 0) up to the head (i = SEGS)
DC.chain = function (e) {
  const out = [], n = DC.SEGS, k = e.rise === undefined ? 1 : e.rise;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    out.push([e.hx + ((e.sway || 0) + (e.lx || 0)) * f * f, e.hy - 4 - DC.REAR * k * f + (e.ly || 0) * f * f]);
  }
  return out;
};
DC.headAt = function (e) { const c = DC.chain(e), h = c[c.length - 1]; e.x = Math.round(h[0] - 16); e.y = Math.round(h[1] - 18); e.footY = (e.state === 'under' || e.state === 'crack' ? e.ry : e.hy) + 4; return h; };
const draw0 = HH.Enemy.prototype.draw;
HH.Enemy.prototype.draw = function (ctx, ox, oy) {
  if (this.type !== 'dunecoil' || this.dead || this.hidden) return draw0.call(this, ctx, ox, oy);
  const st = this.state, t = this.t || 0;
  if (st === 'under') { G.draw(ctx, 'dc_ripple' + ((t >> 3) & 1), Math.round(this.rx - 12) + ox, Math.round(this.ry - 6) + oy, 'dunesand'); return; }
  if (st === 'crack') { const j = (t >> 1) & 1; G.draw(ctx, 'dc_crack' + ((t >> 3) & 1), Math.round(this.rx - 16 + j) + ox, Math.round(this.ry - 8) + oy, 'dunecrack'); return; }
  const pal = (this.inv >> 1) & 1 ? 'flash1' : this.pal, c = DC.chain(this), P = G.PAL[pal];
  if (P && P.length === 4) P[4] = P[3]; // a tint (frozen, poisoned) has no eye colour: the eyes take its third
  // rings from the hole up, each a little in front of the one below it; the head on top
  for (let i = 0; i < c.length - 1 && !this.headOnly; i++) {
    if ((this.rise || 0) * DC.SEGS < i - 0.2) break;
    G.draw(ctx, 'dc_seg', Math.round(c[i][0] - 12) + ox, Math.round(c[i][1] - 7) + oy, pal);
  }
  const h = c[c.length - 1];
  if ((this.rise || 0) > 0.15) G.draw(ctx, 'dc_head' + (this.mouth ? 1 : 0), Math.round(h[0] - 16) + ox, Math.round(h[1] - 18) + oy, pal);
};
// a hole in the sand, open or glassed: it lies on the ground under everything
class Hole extends HH.Ent {
  constructor(x, y) { super(x - 16, y - 8); this.cx0 = x; this.cy0 = y; this.drawBelow = true; this.itemKind = 'dchole'; this.glass = false; }
  update() {
    this.t++;
    if (!this.glass && DC.wyrmOn(this) && DC.fireNear(this.cx0, this.cy0)) DC.glass(this);
  }
  draw(ctx, ox, oy) { G.draw(ctx, this.glass ? 'dc_glass' : 'dc_hole', Math.round(this.x) + ox, Math.round(this.y) + oy, this.glass ? 'duneglass' : 'dunehole'); }
  hdDraw(ox, oy, api, base) {
    base();
    if (this.glass && !api.mode) api.D('glow', this.cx0 + ox, this.cy0 + oy, { add: 1, sx: 1.2, sy: 0.6, r: 0.5, g: 1, b: 0.85, a: 0.25 + 0.08 * Math.sin(this.t * 0.1) });
  }
}
DC.Hole = Hole;
// is its wyrm up out of this hole?
DC.wyrmOn = (h) => HH.game.ents.some(e => e.type === 'dunecoil' && !e.dead && e.hole === h && (e.state === 'up' || e.state === 'rise'));

// ---------- the fight (W3b, see PLAN_TOWNS_WARDENS.md) ----------
// Below, a ripple hunts the hero (faster in a sandstorm), stops under them, and the ground cracks
// in a ring; it erupts there, hurting whoever is on the ring, and leaves a hole. Up, the head sways
// about 3 s, spits sand and lunges at a hero close by, then dives back down its hole. The head is
// what can be hit, and only while it is up. Plain blows do 1, whatever the weapon, and it recoils
// for DC.PLAIN_INV after one. The combos:
//  - Shatter: frost freezes it where it is, for DC.FROZEN_T (plain blows don't break this ice);
//    a shock hit then breaks it for DC.SHATTER, and it reels and dives (one shatter a surfacing).
//  - Firestorm: fire while it is in a poison cloud, or just out of one, sets it burning: 1 every
//    DC.BURN_EVERY frames for DC.BURN_T, above ground or below.
//  - Glassing: fire on its hole while it is up turns the hole to glass. It can't dive: stranded and
//    thrashing, plain blows do 2, for DC.STRAND_T; then it bores a new way down beside the glass.
// Below half health it hunts twice in a row: every other surfacing is short. Quest 2: faster, and a
// decoy ripple hunts beside it (DC.Decoy).
const Gm = () => HH.game, pl = () => HH.game.player;
DC.HUNT = [1.0, 1.25]; // ripple speed (Quest 1, Quest 2); x1.6 in a sandstorm, x1.25 below half
DC.CRACK_T = [44, 34];
DC.RISE_T = 16;
DC.UP_T = [180, 150]; // about 3 s up
DC.SHORT_T = 60;
DC.ERUPT_R = 22;
DC.SHATTER = 8;
DC.FROZEN_T = 200;
DC.BURN_T = 300; DC.BURN_EVERY = 20;
DC.GAS_MEMORY = 45;
DC.STRAND_T = 240;
DC.MAX_HOLES = 4;
DC.SPIT = 8;
DC.PLAIN_INV = 40; // it recoils long after a plain blow, so mashing the sword barely scratches it
DC.FIRE_R = 18;
const half = (e) => e.hp <= e.maxHp / 2;
const go = (e, state, t) => { e.state = state; e.timer = Math.round(t); e.st = 0; };
// a spot of open sand for a hole, with room for the head to rear
DC.spot = function (x, y) {
  const room = Gm().room, ok = (px, py) => { for (const [a, b] of [[px, py], [px - 10, py], [px + 10, py]]) { const ch = room.get(Math.floor(a / 16), Math.floor(b / 16)); if (ch === null || HH.world.tt(ch).solid) return false; } return true; };
  const cl = (a, b) => [HH.clamp(Math.round(a), 28, 228), HH.clamp(Math.round(b), 64, 148)];
  [x, y] = cl(x, y);
  if (ok(x, y)) return [x, y];
  for (let r = 8; r <= 96; r += 8) for (let a = 0; a < 8; a++) {
    const [nx, ny] = cl(x + Math.cos(a * Math.PI / 4) * r, y + Math.sin(a * Math.PI / 4) * r);
    if (ok(nx, ny)) return [nx, ny];
  }
  return [128, 100];
};
DC.storm = () => !!(HH.weather && HH.weather.storm && HH.weather.storm('desert'));
DC.speed = (e) => DC.HUNT[e.v ? 1 : 0] * (DC.storm() ? 1.6 : 1) * (half(e) ? 1.25 : 1);
DC.up = (e) => e.state === 'rise' || e.state === 'up' || e.state === 'strand' || e.state === 'dive';
function erupt(e) {
  const x = e.rx, y = e.ry, g = Gm();
  const old = g.ents.filter(h => h instanceof Hole && !h.dead && !h.glass);
  if (old.length >= DC.MAX_HOLES) old[0].dead = true;
  e.hole = g.spawn(new Hole(x, y)); e.hx = x; e.hy = y;
  g.shake = 10; HH.sfx && HH.sfx('bomb'); HH.input && HH.input.vibrate && HH.input.vibrate(60);
  for (let i = 0; i < 5; i++) HH.puff(x - 8 + Math.cos(i * 1.26) * 14, y - 8 + Math.sin(i * 1.26) * 8);
  const p = pl(), b = p.hitbox();
  if (g.s.hp > 0 && !(p.airborne && p.airborne()) && Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) < DC.ERUPT_R) g.hurtPlayer(e.dmg, x, y, e);
  e.sway = 0; e.lx = e.ly = 0; e.mouth = 1;
  go(e, 'rise', DC.RISE_T);
}
function dive(e) {
  if (e.hole && e.hole.glass) { strand(e); return; }
  e.mouth = 0; e.lx = e.ly = 0; go(e, 'dive', DC.RISE_T);
}
function strand(e) { e.lx = e.ly = 0; go(e, 'strand', DC.STRAND_T); Gm().shake = 6; HH.sfx && HH.sfx('stun'); }
function hunt(e) { e.rx = e.hx; e.ry = e.hy; e.rise = 0; e.lx = e.ly = 0; e.sway = 0; e.mouth = 0; go(e, 'under', 300); HH.sfx && HH.sfx('rumble'); DC.sendDecoy(e); }
// a hit on the head: its own rules (no knockback, no boomerang stun, a warden's half-length statuses)
function hitWyrm(dmg, dx, dy, src, srcEnt) {
  const e = this, EL = HH.elements;
  if (!e.hittable() || e.inv > 0 || !DC.up(e) || e.rise < 0.5) return 'ignore';
  const el = srcEnt && srcEnt.owner === 'player' ? srcEnt.el || null : null, st = e.elSt;
  if (el && EL) EL.learn('dunecoil', el);
  let n = 1, combo = null;
  if (el === 'shock' && st && st.el === 'frost') { combo = 'shatter'; n = DC.SHATTER; e.elSt = null; }
  else if (el === 'fire' && e.gasT > 0) { combo = 'firestorm'; e.burnT = DC.BURN_T; }
  else if (e.state === 'strand') n = 2;
  e.hp -= n; e.inv = combo ? 16 : DC.PLAIN_INV; e.lastCombo = combo;
  const g = Gm();
  if (combo === 'shatter') {
    g.shake = 12; HH.sfx && HH.sfx('freeze');
    if (e.state === 'up') { e.timer = Math.min(e.timer, 20); e.lx = e.ly = 0; e.lunge = false; e.mouth = 1; } // it reels, and dives
    for (let i = 0; i < 8; i++) g.spawn(new HH.Effect(e.x + 4 + (i % 4) * 7, e.y + 2 + (i >> 2) * 12, 'spark', 'el_frost', 16, { vy: -0.5 - (i & 1) * 0.4 }));
  } else HH.sfx && HH.sfx(combo === 'firestorm' ? 'burn' : 'hit');
  if (e.hp <= 0) { e.hp = 0; e.die(); return 'hit'; }
  // the element takes hold (frost holds it longer than a warden's usual)
  if (el && EL && !combo) {
    const a = EL.affOf('dunecoil', el, e);
    if (a !== 'I') EL.inflict(e, el, a);
    if (el === 'frost' && e.elSt) e.elSt.t = DC.FROZEN_T;
  }
  return 'hit';
}
HH.AI.dunecoil = {
  fight: true,
  init(e) {
    e.w = 32; e.h = 28; e.spawnT = 0;
    e.box = function () { return { x: this.x + 4, y: this.y + 4, w: 24, h: 22 }; };
    e.cx = function () { return this.x + 16; }; e.cy = function () { return this.y + 14; };
    e.hit = hitWyrm;
    e.lx = e.lx || 0; e.ly = e.ly || 0; e.burnT = 0; e.gasT = 0; e.rounds = 0;
    if (e.hx === undefined) { e.hx = e.x + 16; e.hy = e.y + 44; }
    e.rise = e.rise === undefined ? 1 : e.rise; e.sway = e.sway || 0; e.mouth = e.mouth || 0;
    if (e.posed && !e.state) e.state = 'up';
    if (!e.state) { // a fight: it starts below, in the middle of its lair, and lets the hero step in
      e.hx = e.rx = 128; e.hy = e.ry = 96;
      hunt(e); e.wait = 60;
    }
    // the Field Notes portrait: the head alone, filling the box
    e.posePortrait = (q) => { e.headOnly = true; e.state = 'up'; e.rise = 1; e.sway = 0; e.mouth = 0; e.lx = e.ly = 0; e.hx = q.x + q.w / 2; e.hy = q.y + q.h / 2 + 4 + DC.REAR + 4; DC.headAt(e); };
    DC.headAt(e);
  },
  update(e) {
    if (e.posed) { DC.headAt(e); return; } // a still for screenshots
    const p = pl(), g = Gm();
    e.st = (e.st || 0) + 1;
    if (e.timer > 0) e.timer--;
    switch (e.state) {
      case 'under': {
        if (e.wait > 0) { e.wait--; break; }
        const dx = p.x + 8 - e.rx, dy = p.y + 12 - e.ry, d = Math.hypot(dx, dy) || 1, sp = DC.speed(e);
        e.rx += dx / d * Math.min(sp, d); e.ry += dy / d * Math.min(sp, d);
        if (e.st % 20 === 0) HH.sfx && HH.sfx('rumble');
        if (d < 4 || e.timer <= 0) { [e.rx, e.ry] = DC.spot(e.rx, e.ry); go(e, 'crack', DC.CRACK_T[e.v ? 1 : 0]); g.shake = 4; }
        break;
      }
      case 'crack':
        if (e.st % 8 === 0) { g.shake = 3; HH.sfx && HH.sfx('rumble'); }
        if (e.timer <= 0) erupt(e);
        break;
      case 'rise':
        e.rise = Math.min(1, e.st / DC.RISE_T);
        if (e.timer <= 0) { e.rise = 1; e.mouth = 0; e.rounds++; go(e, 'up', half(e) && e.rounds % 2 === 1 ? DC.SHORT_T : DC.UP_T[e.v ? 1 : 0]); }
        break;
      case 'up': {
        e.sway = Math.sin(e.st * 0.06) * 8;
        // spit sand at the hero: three grains, fanned
        if (e.st === 34) e.mouth = 1;
        if (e.st === 42) {
          const [vx, vy] = HH.aimAt(e.x + 16, e.y + 22, p.x + 8, p.y + 8, 2);
          for (const k of [-0.25, 0, 0.25]) { const c = Math.cos(k), s = Math.sin(k); g.spawn(new HH.Projectile(e.x + 8, e.y + 14, vx * c - vy * s, vx * s + vy * c, { dmg: DC.SPIT * (e.v ? 2 : 1), spr: 'pebble', pal: 'brown', block: 1, walls: false, life: 90 })); }
          HH.sfx && HH.sfx('shut');
        }
        if (e.st === 54) e.mouth = 0;
        // a lunge at a hero who comes close
        if (e.st === 90) { e.lunge = Math.hypot(p.x + 8 - e.hx, p.y + 8 - (e.hy - 20)) < 64; if (e.lunge) { e.mouth = 1; HH.sfx && HH.sfx('shut'); } }
        if (e.lunge && e.st > 90 && e.st <= 120) {
          const k = Math.sin((e.st - 90) / 30 * Math.PI);
          e.lx = HH.clamp(p.x + 8 - e.hx, -28, 28) * k; e.ly = HH.clamp(p.y + 8 - (e.hy - 30), -12, 34) * k;
          if (e.st === 120) { e.lx = e.ly = 0; e.mouth = 0; e.lunge = false; }
        }
        if (e.timer <= 0) dive(e);
        break;
      }
      case 'dive':
        e.rise = Math.max(0, 1 - e.st / DC.RISE_T);
        if (e.timer <= 0) { const again = half(e) && e.rounds % 2 === 1; hunt(e); e.wait = again ? 0 : e.v ? 30 : 50; }
        break;
      case 'strand':
        e.sway = Math.sin(e.st * 0.35) * 10; e.mouth = (e.st >> 3) & 1;
        if (e.st % 12 === 0) HH.puff(e.hx - 8 + HH.grand.int(21) - 10, e.hy - 8);
        if (e.timer <= 0) {
          // it bores a new way down beside the glass
          const [nx, ny] = DC.spot(e.hx + (e.hx < 128 ? 24 : -24), e.hy);
          e.hole = g.spawn(new Hole(nx, ny)); e.hx = nx; e.hy = ny; e.sway = 0; e.mouth = 0;
          go(e, 'dive', DC.RISE_T); HH.sfx && HH.sfx('rumble'); g.shake = 6;
        }
        break;
    }
    // no harm by touch while below or rising out of the sand; it can't be hit until it is up
    e.harmless = !(e.state === 'up' || e.state === 'strand');
    DC.headAt(e);
  },
  onDie(e) {
    const g = Gm();
    for (let i = 0; i < 6; i++) HH.puff(e.hx - 16 + (i % 3) * 12, e.hy - 30 + (i >> 1) * 10);
    for (const h of g.ents) if (h instanceof Hole || h instanceof Decoy) h.dead = true;
    g.shake = 16;
    if (g.onWardenDown) g.onWardenDown(e);
  },
};
// around its AI, every frame: a poison cloud near the head is remembered (for the firestorm), and a
// firestorm burns on, above ground or below
const enUpd0 = HH.Enemy.prototype.update;
HH.Enemy.prototype.update = function () {
  if (this.type !== 'dunecoil' || this.dead || this.posed) return enUpd0.call(this);
  if (this.gasT > 0) this.gasT--;
  const PD = HH.pods;
  if (PD && DC.up(this)) {
    const b = this.box();
    for (const gz of Gm().ents) if (gz instanceof PD.Gas && !gz.dead && Math.hypot(gz.cx0 - HH.clamp(gz.cx0, b.x, b.x + b.w), gz.cy0 - HH.clamp(gz.cy0, b.y, b.y + b.h)) < PD.GAS_R) this.gasT = DC.GAS_MEMORY;
  }
  if (this.burnT > 0) {
    this.burnT--;
    if (this.burnT % DC.BURN_EVERY === 0) { this.hp -= 1; this.elFlash = 6; HH.sfx && HH.sfx('hit'); if (this.hp <= 0) { this.hp = 0; this.die(); return; } }
    // flames lick up its body (or out of the sand above it, below)
    if (this.burnT % 3 === 0) {
      let x, y;
      if (DC.up(this)) { const c = DC.chain(this), k = HH.grand.int(c.length); x = c[k][0] - 4 + HH.grand.int(17) - 8; y = c[k][1] - (k === c.length - 1 ? 14 : 8) + HH.grand.int(7); }
      else { x = this.rx - 4 + HH.grand.int(13) - 6; y = this.ry - 10; }
      Gm().spawn(new HH.Effect(x, y, 'stflame' + HH.grand.int(2), 'el_fire', 18, { vy: -0.6, drawAbove: true }));
    }
  }
  enUpd0.call(this);
};
// Quest 2 (W3c): a second ripple hunts beside the real one, from the far side of the screen. It
// cracks the ground when the real one does, wherever it has got to, and caves in harmlessly when the
// wyrm erupts: the hero has to tell them apart, or dodge both.
DC.DECOY_SP = 0.9; // of the wyrm's own speed
DC.DECOY_OFF = 30; // it aims this far to one side of the hero
class Decoy extends HH.Ent {
  constructor(w, x, y) {
    super(x, y); this.w = w; this.rx = x; this.ry = y; this.state = 'under'; this.drawBelow = true; this.itemKind = 'dcdecoy';
    this.a = (HH.grand.int(8)) * Math.PI / 4;
  }
  update() {
    this.t++;
    if (this.posed) return; // a still
    const w = this.w, p = pl();
    if (w.dead) { this.dead = true; return; }
    if (this.state === 'under') {
      if (w.state === 'under') {
        if (w.wait > 0) return;
        const tx = p.x + 8 + Math.cos(this.a) * DC.DECOY_OFF, ty = p.y + 12 + Math.sin(this.a) * DC.DECOY_OFF * 0.6;
        const dx = tx - this.rx, dy = ty - this.ry, d = Math.hypot(dx, dy) || 1, sp = DC.speed(w) * DC.DECOY_SP;
        this.rx += dx / d * Math.min(sp, d); this.ry += dy / d * Math.min(sp, d);
      } else if (w.state === 'crack') { [this.rx, this.ry] = DC.spot(this.rx, this.ry); this.state = 'crack'; }
      else this.cave();
    } else if (w.state !== 'crack') this.cave();
  }
  // it caves in: a puff of sand, no bite, no hole
  cave() { this.dead = true; HH.puff(this.rx - 8, this.ry - 10); HH.sfx && HH.sfx('shut'); }
  draw(ctx, ox, oy) {
    const t = this.t;
    if (this.state === 'under') G.draw(ctx, 'dc_ripple' + ((t >> 3) & 1), Math.round(this.rx - 12) + ox, Math.round(this.ry - 6) + oy, 'dunesand');
    else G.draw(ctx, 'dc_crack' + ((t >> 3) & 1), Math.round(this.rx - 16 + ((t >> 1) & 1)) + ox, Math.round(this.ry - 8) + oy, 'dunecrack');
  }
}
DC.Decoy = Decoy;
// a hunt in Quest 2 sends the decoy out too, from the far side of the screen
DC.sendDecoy = function (e) {
  if (!e.v || (e.decoy && !e.decoy.dead)) return;
  const mx = e.rx <= 128 ? Math.max(256 - e.rx, 184) : Math.min(256 - e.rx, 72); // well away from the real one
  const [x, y] = DC.spot(mx, HH.clamp(208 - e.ry, 64, 148));
  e.decoy = Gm().spawn(new Decoy(e, x, y));
};
// fire on its hole while it is up: glass
DC.fireNear = function (x, y) {
  const PD = HH.pods, IT = HH.items;
  for (const f of Gm().ents) {
    if (f.dead) continue;
    const fx = f.x + 8, fy = f.y + 8;
    if ((f.itemKind === 'arrow' && f.el === 'fire') || f.itemKind === 'flame' || (IT && f instanceof IT.Boomerang && f.el === 'fire')) { if (Math.hypot(fx - x, fy - y) < DC.FIRE_R) return f; }
    else if (f.itemKind === 'blast' && f.el === 'fire' && f.t < 3) { if (Math.hypot(fx - x, fy - y) < (f.big ? 40 : 30)) return f; }
    else if (PD && f instanceof PD.Ground) { if (Math.hypot(f.cx0 - x, f.cy0 - y) < PD.GROUND_R) return f; }
  }
  return null;
};
DC.glass = function (h) {
  if (h.glass) return;
  h.glass = true; HH.sfx && HH.sfx('freeze'); Gm().shake = 4;
  for (let i = 0; i < 4; i++) Gm().spawn(new HH.Effect(h.cx0 - 14 + i * 7, h.cy0 - 10, 'spark', 'duneglass', 12, { vy: -0.4 }));
  const w = Gm().ents.find(e => e.type === 'dunecoil' && !e.dead && e.hole === h);
  if (w && (w.state === 'up' || w.state === 'rise')) strand(w);
};

})(globalThis.HH = globalThis.HH || {});
