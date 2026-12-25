// Mounts (M3): riding horses, deer, elk, camels, yaks and water buffalo. Pet one with A, and while its hearts show A again climbs
// on. Riding is faster, tramples foes and is only on the overworld; enemy fire spooks the animal
// (half the hit, the hero thrown off, the animal back once the screen is clear), and far from its home
// regions it grows uneasy and at last trots off home. The drawing comes first: the animal in the pose for the
// way the hero faces (side on, from the front, from behind), the hero seated on its back, and the
// elk's antlers over the rider from the front. Classic and Blocky draw sprites here; Modern and Ultra
// draw the animal the same way and the hero's own rig raised into the saddle (95_hd.js).
// The art is in 27_mounts_art.js (Classic, Blocky) and 39_hd_critters.js (Modern, Ultra).
(function (HH) {
'use strict';
const MT = HH.mounts = HH.mounts || {};
const A = () => HH.mountArt;

// what the hero is riding: p.ride = { kind, pal, t (frames ridden), moving, bob }
MT.view = (p) => (p.dir === 'down' ? 'f' : p.dir === 'up' ? 'b' : 's');
MT.pose = function (p) {
  const r = p.ride, v = MT.view(p);
  if (r.rear) return 'r';
  if (v === 's') return r.moving ? ((r.t >> 3) & 1 ? 'gb' : 'ga') : 's0';
  return v + (r.moving ? (r.t >> 3) & 1 : 0);
};
// where everything goes: the animal's sprite (bottom centre on the hero's feet), the rider's sprite
// on its back and the elk's antlers over the rider from the front
MT.layout = function (p) {
  const r = p.ride, K = A().KINDS[r.kind], v = MT.view(p), pose = MT.pose(p), flip = p.dir === 'left';
  const name = A().spr(r.kind, pose, r.pal), s = HH.gfx.SPR[name], w = s ? s.w : 16, h = s ? s.h : 16;
  const x = p.x + 8 - w / 2, y = p.y + 16 - h;
  const seat = K.seat[v], bob = r.moving && v === 's' && pose === 'ga' ? -1 : r.moving && pose.endsWith('1') ? -1 : 0;
  const sx = flip ? w - seat[0] : seat[0];
  // seat's height above the hooves, from the standing sprite of that view (a gallop sits the same)
  const base = HH.gfx.SPR[A().spr(r.kind, v === 's' ? 's0' : v + '0', r.pal)], bh = base ? base.h : h;
  const seatY = p.y + 16 - bh + seat[1] + bob;
  return {
    name, pal: 'an_' + r.pal, x, y, w, h, flip, rear: pose === 'r',
    rider: pose === 'r' ? null : { name: A().RIDER[v], x: x + sx - 8, y: seatY - A().HIP, flip, dx: sx - w / 2, lift: 15.5 - (seatY - p.y) - 5.4 },
    over: r.kind === 'elk' && v === 'f' ? 'mt_elk_fa' : null,
    sweat: r.uneasy ? { x: x + (flip ? 2 : w - 8), y: y - 2 + ((r.t >> 4) & 1) } : null,
  };
};
// Classic and Blocky: animal, rider, antlers
MT.drawClassic = function (p, ctx, ox, oy, pal) {
  const L = MT.layout(p), G = HH.gfx;
  G.draw(ctx, L.name, L.x + ox, L.y + oy, L.pal, L.flip);
  if (L.rider && !(p.inv > 0 && (p.inv & 2))) G.draw(ctx, L.rider.name, L.rider.x + ox, L.rider.y + oy, pal, L.flip);
  if (L.over) G.draw(ctx, L.over, L.x + ox, L.y + oy, L.pal, L.flip);
  if (L.sweat) G.draw(ctx, 'mt_sweat', L.sweat.x + ox, L.sweat.y + oy, 'an_sweat');
};
const draw0 = HH.Player.prototype.draw;
HH.Player.prototype.draw = function (ctx, ox, oy) {
  if (this.ride && HH.mountArt) { MT.drawClassic(this, ctx, ox, oy, this.pal || 'hero'); return; }
  draw0.call(this, ctx, ox, oy);
};

// ---------- riding ----------
const Gm = HH.game, CR = () => HH.critters;
// speed (times walking), trample damage, home regions, seconds away from home before it leaves, and
// each one's knack: shrug (the first shot doesn't spook it), steady (never slowed when uneasy),
// noHeat (the desert's and the volcano's heat don't hurry its time away)
MT.WAYS = {
  horse: { speed: 1.8, trample: 1, home: ['meadow'], away: 60 },
  deer: { speed: 1.6, trample: 1, home: ['forest', 'meadow'], away: 40 },
  elk: { speed: 1.4, trample: 2, home: ['highland', 'summit'], away: 90, shrug: 1 },
  camel: { speed: 1.5, trample: 1, home: ['desert'], away: 120, noHeat: 1 },
  yak: { speed: 1.3, trample: 2, home: ['summit', 'highland'], away: 90, steady: 1 },
  buffalo: { speed: 1.3, trample: 2, home: ['swamp', 'lake'], away: 90, shrug: 1 },
};
// a few colours have homes of their own: the black horse belongs to the graveyard
MT.HOME_PAL = { blackhorse: ['graveyard'] };
MT.home = (r) => MT.HOME_PAL[r.pal] || MT.WAYS[r.kind].home;
MT.HARSH = { desert: 1, volcano: 1, graveyard: 1 }; // time away runs twice as fast here
MT.HEAT = { desert: 1, volcano: 1 };
MT.UNEASY = 2 / 3;
MT.TRAMPLE_CD = 30; // frames before the same foe can be trampled again

MT.canRide = function (c) {
  const p = Gm.player;
  return !!(c && MT.WAYS[c.kind] && Gm.area === 'ow' && p && !p.ride && p.state === 'walk' && !p.swimming && !p.carry && !(p.jumpT > 0) && !c.leaving && !(c.rearT > 0));
};
MT.mount = function (c) {
  const p = Gm.player, hb = p.hitbox();
  c.dead = true;
  // onto its back: the hero moves to where the animal stands, if there is room
  if (!HH.world.boxSolid(Gm.room, c.x + (hb.x - p.x), c.y + (hb.y - p.y), hb.w, hb.h, p)) { p.x = c.x; p.y = c.y; }
  if (p.dir === 'up' || p.dir === 'down') p.dir = c.flip ? 'left' : 'right';
  p.ride = { kind: c.kind, pal: c.cpal, t: 0, moving: false, away: 0, uneasy: false, shrugged: false };
  p.moving = false;
  HH.sfx && HH.sfx('jump');
  MT.rides = (MT.rides || 0) + 1;
};
// off the animal: 'off' (A), 'park' (a door, the raft, the water's edge: it waits there),
// 'spook' (it rears and bolts, back once the foes here are beaten), 'home' (it trots off for good)
MT.dismount = function (p, why, o) {
  const r = p.ride;
  if (!r) return null;
  p.ride = null; p.moving = false;
  o = o || {};
  const at = o.at || [p.x, p.y];
  const c = Gm.spawn(new (CR().Critter)(r.kind, r.pal, at[0], at[1]));
  c.flip = p.dir === 'left' || (p.dir !== 'right' && c.flip); c.rest = 90; c.tame = true;
  const room = Gm.room;
  if (why === 'park') {
    // it shows again when the hero comes back out onto this screen (86_critters.js)
    CR().parked = { sx: room.sx, sy: room.sy, kind: r.kind, pal: r.pal, x: at[0], y: at[1], flip: c.flip };
  } else if (why === 'spook') {
    const [sx, sy] = o.from || [p.x + 8, p.y + 16];
    const dx = c.x + 8 - sx, dy = c.y + 8 - sy;
    const edge = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
    c.rearT = 30; c.boltDir = edge; c.flip = edge[0] ? edge[0] < 0 : c.flip; c.tame = false;
    CR().waiting = { sx: room.sx, sy: room.sy, kind: r.kind, pal: r.pal, edge };
    HH.sfx && HH.sfx('whinny');
  } else if (why === 'home') {
    c.tame = false; c.leaving = [c.x < 120 ? -1 : 1, 0]; c.flip = c.leaving[0] < 0;
    HH.sfx && HH.sfx('whinny');
  } else HH.sfx && HH.sfx('place');
  MT.lastOff = why;
  return c;
};
// the big ones can't be trampled: bumping a warden (or any boss) spooks the animal instead
MT.big = (e) => !!(e && (e.isBoss || (e.def && (e.def.warden || e.def.boss || e.def.mini))));

// a riding frame: A climbs off (or talks to a person in reach), no sword or items, faster walking,
// trampling, the time away from home
MT.update = function (p) {
  const I = HH.input, r = p.ride;
  if (p.inv > 0) p.inv--;
  if (Gm.msgLock()) { p.moving = false; r.moving = false; return; }
  r.t++;
  if (I.pressed.A) {
    if (HH.towns && HH.towns.inTown() && HH.towns.folkInReach()) Gm.actA = HH.frame;
    else { MT.dismount(p, 'off'); return; }
  }
  const W = MT.WAYS[r.kind], d = I.move();
  p.walk(Gm.room, d.x, d.y, HH.PLAYER_SPEED * W.speed * (r.uneasy && !W.steady ? 0.75 : 1));
  r.moving = p.moving;
  if (r.moving && (r.t % 16) === 0) HH.sfx && HH.sfx('hoof');
  MT.trample(p);
  if (!p.ride) return;
  // away from home: uneasy at two thirds, gone at the end; at home the time winds back slowly
  const b = Gm.room && Gm.room.screen && Gm.room.screen.biome;
  if (MT.home(r).includes(b)) r.away = Math.max(0, r.away - 0.5); else r.away += MT.HARSH[b] && !(W.noHeat && MT.HEAT[b]) ? 2 : 1;
  r.uneasy = r.away > W.away * 60 * MT.UNEASY;
  if (r.away >= W.away * 60) MT.dismount(p, 'home');
};
// only an animal on the move tramples, and only what is ahead of it: standing still, or caught from
// behind, a foe's touch is a hit like any other (it spooks the animal)
MT.ahead = function (p, e) {
  if (!p.ride || !p.ride.moving) return false;
  const [dx, dy] = HH.DIRS[p.dir] || [0, 0];
  return (e.cx() - p.cx()) * dx + (e.cy() - (p.y + 8)) * dy > -2;
};
MT.trample = function (p) {
  const r = p.ride, W = MT.WAYS[r.kind], box = { x: p.x - 3, y: p.y - 3, w: 22, h: 22 };
  if (!r.moving) return;
  for (const e of Gm.ents) {
    if (!e.isEnemy || e.dead || e.spawnT > 0 || (e.hittable && !e.hittable()) || !HH.overlap(box, e.box()) || !MT.ahead(p, e)) continue;
    if (MT.big(e)) { MT.spook(p, e.cx(), e.cy(), e.dmg || 2); return; }
    if (e.trampleAt !== undefined && HH.frame - e.trampleAt < MT.TRAMPLE_CD) continue;
    e.trampleAt = HH.frame;
    e.hit(W.trample, Math.sign(e.x - p.x) || 1, Math.sign(e.y - p.y), 'trample', p);
    // a deer is the easiest spooked: a strong foe still standing after its trample scares it off
    if (r.kind === 'deer' && !e.dead && e.v >= 1) { MT.spook(p, e.cx(), e.cy(), e.dmg || 1); return; }
  }
};
// enemy fire (or a warden): the elk and the water buffalo shrug off the first; otherwise half the hit and thrown off
MT.spook = function (p, sx, sy, dmg) {
  const r = p.ride;
  if (MT.WAYS[r.kind].shrug && !r.shrugged) { r.shrugged = true; p.inv = 40; HH.sfx && HH.sfx('block'); return; }
  MT.dismount(p, 'spook', { from: [sx, sy] });
  hurt0.call(Gm, Math.max(1, Math.floor(dmg / 2)), sx, sy);
};
const hurt0 = Gm.hurtPlayer;
Gm.hurtPlayer = function (dmg, sx, sy, src) {
  const p = Gm.player;
  if (!p || !p.ride || p.inv > 0 || Gm.dying || Gm.scroll) return hurt0.apply(this, arguments);
  if (src && src.isEnemy && !MT.big(src) && MT.ahead(p, src)) return; // underfoot: the trample answers, the rider is safe
  MT.spook(p, sx, sy, dmg);
};

const P = HH.Player.prototype, up0 = P.update;
P.update = function () {
  if (this.ride && Gm.area !== 'ow') this.ride = null; // gone indoors or away some other way: it stays behind
  else if (this.ride && this.state !== 'walk') MT.dismount(this, 'off'); // holding up a find, a cut scene: off for it
  if (!this.ride) return up0.call(this);
  MT.update(this);
};
// the animal goes nowhere the hero would wade or climb: water and the ladder's river are walls
const pass0 = P.canPass;
P.canPass = function (ch, t, tx, ty) {
  if (this.ride && t && (t.water || t.ladder || t.pit || t.hole)) return false;
  return pass0.call(this, ch, t, tx, ty);
};
// doors, stairs, vault and ruin entrances: off at the threshold, the animal waits a step back
const trig0 = Gm.checkTriggers;
Gm.checkTriggers = function () {
  const p = Gm.player;
  if (p && p.ride && p.state === 'walk' && !Gm.transition) {
    const [tx, ty] = p.feetTile(), ch = Gm.room.get(tx, ty);
    if (ch !== null && HH.world.tt(ch).trig) {
      const [dx, dy] = HH.DIRS[p.dir];
      MT.dismount(p, 'park', { at: [p.x - dx * 12, p.y - dy * 12] });
    }
  }
  return trig0.apply(this, arguments);
};
const raft0 = Gm.checkRaft;
Gm.checkRaft = function () {
  const p = Gm.player, was = p && p.ride ? [p.x, p.y] : null;
  const ride = p && p.ride;
  if (ride) { p.ride = null; raft0.apply(this, arguments); p.ride = ride; if (p.state === 'raft') MT.dismount(p, 'park', { at: was }); return; }
  return raft0.apply(this, arguments);
};
})(globalThis.HH = globalThis.HH || {});
