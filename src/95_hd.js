// Modern renderer, part 3: the scene. A WebGL canvas under the 2D canvas draws the play area of
// every screen: painted terrain (overworld, caves, vaults), y-sorted trees and grass, the rigged hero,
// rigged Spitcrabs, and every other entity, projectile and effect through draw capture: their own
// draw code runs as usual, but its sprite draws are recorded and replayed as auto-painted, lit
// sprites. Indoors a light map adds torches, fires, crystals and the hero's glow.
// Purely visual: game state, collision and timing are untouched.
(function (HH) {
'use strict';
const HD = HH.hd = { ok: null, active: false, off: {} }; // off: {shadow, refl, fx, tufts} switches Ultra features off for profiling
const GL = HH.hdgl, P = HH.hdpaint, A = HH.hdauto;
const Gm = () => HH.game;

HD.wanted = function () {
  const g = HH.options && HH.options.gfx;
  if (g === 'classic' || g === 'blocky' || !HH.hasDOM) return false;
  if (HD.ok === null && HH.gfx.screen) HD.setup();
  return HD.ok !== false;
};
HD.ultra = () => (HH.options && HH.options.gfx) === 'ultra';

// ---------- setup ----------
HD.setup = function () {
  if (HD.ok !== null) return HD.ok;
  HD.ok = false;
  if (!HH.hasDOM) return false;
  try {
    const cv = document.createElement('canvas');
    cv.id = 'hd';
    cv.style.cssText = 'position:absolute;z-index:2;image-rendering:auto;pointer-events:none;display:none';
    const scr = document.getElementById('screen');
    scr.parentNode.insertBefore(cv, scr);
    if (!GL.init(cv)) { cv.remove(); return false; }
    P.init();
    HD.canvas = cv;
    syncAtlas();
    HD.ok = true;
    HD.place();
  } catch (e) {
    console.warn('modern renderer unavailable:', e);
    HD.ok = false;
  }
  return HD.ok;
};
function syncAtlas() {
  for (const pg of P.pages) {
    if (!pg.tex && !pg.dirty) pg.tex = GL.alloc(pg.canvas.width, pg.canvas.height); // empty, filled by the pending rectangles
    if (!pg.tex) { pg.tex = GL.texture(pg.canvas); pg.dirty = false; pg.pending.length = 0; }
    else if (pg.dirty) { GL.flush(); GL.texture(pg.canvas, {}, pg.tex); pg.dirty = false; pg.pending.length = 0; }
    else if (pg.pending.length) { for (const u of pg.pending) GL.sub(pg.tex, u.x, u.y, u.img); pg.pending.length = 0; }
  }
  GL.atlasTex = P.pages[0].tex;
}

HD.place = function () {
  if (!HD.canvas) return;
  const st = HH.gfx.screen.style, L = HH.layout, s = L.scale;
  const left = parseFloat(st.left) || 0, top = parseFloat(st.top) || 0;
  const w = 256 * s, h = 176 * s;
  const cs = HD.canvas.style;
  cs.left = left + 'px'; cs.top = (top + L.hudH * s) + 'px'; cs.width = w + 'px'; cs.height = h + 'px';
  const dpr = window.devicePixelRatio || 1;
  let bw = Math.round(w * dpr), bh = Math.round(h * dpr);
  const cap = 1024; // the painted ground is 1024 px wide; more pixels add cost, not detail
  if (bw > cap) { bh = Math.round(bh * cap / bw); bw = cap; }
  GL.resize(Math.max(64, bw), Math.max(44, bh));
};
const layout0 = HH.gfx.layout;
HH.gfx.layout = function () { layout0.apply(this, arguments); HD.place(); };

HD.show = function (on) {
  if (!HD.canvas || HD.active === on) return;
  HD.active = on;
  HD.canvas.style.display = on ? 'block' : 'none';
};

// ---------- painted rooms (cache) ----------
const cache = new Map();   // room key -> { sig, tex, mask, data, biome, water }
const CACHE_MAX = 6;
function roomKey(r) {
  if (r.kind === 'ow') return 'ow' + r.sx + ',' + r.sy;
  if (r.kind === 'dungeon') return 'd' + r.n + ':' + r.rx + ',' + r.ry;
  if (r.kind === 'cellar') return 'c' + r.n + ':' + r.cellar;
  if (r.kind === 'house') return 'house:' + r.build;
  return r.kind || 'room';
}
function sigOf(room) {
  let s = room.t.join('') + '|' + (room.crys || '') + (HD.ultra() ? '|U' : '');
  if (room.hidden) for (const k in room.hidden) s += '|' + k + room.hidden[k];
  return s;
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// Painting a room is a generator: it yields between slices, so neighbouring rooms can be painted in
// the background a few milliseconds per frame (see jobs below). bake() runs it to the end at once.
// A room's picture should be opaque everywhere. Edge on the Xbox One sometimes leaves a corner of
// it empty (a triangle that showed black); such a picture is painted again on the other kind of
// canvas, which is kept from then on if it comes out whole, and any hole left is filled in.
HD.holeLog = { found: 0, repainted: 0, filled: 0 };
function holey(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
  for (let y = 1; y < h; y += 4) for (let x = 1; x < w; x += 4) if (d[(y * w + x) * 4 + 3] < 250) return true;
  return false;
}
function fillHoles(cv) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, d = g.getImageData(0, 0, w, h).data;
  let r = 0, gg = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 64) if (d[i + 3] > 250) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over';
  g.fillStyle = n ? `rgb(${(r / n) | 0},${(gg / n) | 0},${(b / n) | 0})` : '#202028'; g.fillRect(0, 0, w, h); g.restore();
}
function* bakeGen(room, key, sig) {
  const view = { get(x, y) { const i = y * 16 + x; return room.hidden && room.hidden[i] ? room.hidden[i] : room.raw ? room.raw(x, y) : room.get(x, y); }, pal: room.pal };
  let data, biome = null;
  const ultra = HD.ultra();
  function* paint() {
    if (room.kind === 'ow') {
      biome = (room.screen && room.screen.biome) || 'meadow';
      P.flora(biome);
      yield;
      P.ultra = ultra;
      const gen = P.groundGen(view, biome, (room.sx * 7919 + room.sy * 131 + 17) >>> 0);
      let r;
      while (!(r = gen.next()).done) { yield; P.ultra = ultra; }
      const d = r.value;
      d.water = P.water(biome);
      return d;
    } else if (room.kind === 'cave') return P.cave(view, room, hashStr(key));
    else if (room.kind === 'house' && P.house) return P.house(view, room, hashStr(key));
    return room.pal && room.pal.wall ? P.dungeon(view, room, hashStr(key)) : P.cave(view, room, hashStr(key));
  }
  data = yield* paint();
  if (holey(data.canvas)) {
    HD.holeLog.found++;
    P.gpuCanvas = !P.gpuCanvas;
    const g2 = paint(); let r; while (!(r = g2.next()).done); P.ultra = ultra;
    if (!holey(r.value.canvas)) { data = r.value; HD.holeLog.repainted++; HD.holeLog.mode = P.gpuCanvas ? 'gpu' : 'memory'; }
    else { P.gpuCanvas = !P.gpuCanvas; fillHoles(data.canvas); HD.holeLog.filled++; }
  }
  yield;
  const norm = ultra && data.ambient ? normalMap(data.canvas) : null;
  if (norm) yield;
  let e = cache.get(key);
  if (e) { GL.flush(); GL.texture(data.canvas, {}, e.tex); GL.texture(data.mask, {}, e.mask); }
  else {
    e = { tex: GL.texture(data.canvas), mask: GL.texture(data.mask) };
    cache.set(key, e);
    while (cache.size > CACHE_MAX) {
      const [k0, old] = cache.entries().next().value;
      if (k0 === key) break;
      GL.gl.deleteTexture(old.tex); GL.gl.deleteTexture(old.mask); cache.delete(k0);
    }
  }
  if (e.norm) { GL.gl.deleteTexture(e.norm); e.norm = null; }
  e.norm = norm;
  if (HD.panelOn) { HD.paints.set(key, data.canvas); if (HD.paints.size > 6) HD.paints.delete(HD.paints.keys().next().value); } // ?gpuinfo: the painted picture, to look at without the GPU
  data.canvas = null; // the texture holds it now
  e.sig = sig; e.data = data; e.biome = biome; e.water = data.water;
  e.hasWater = false; for (const v of data.mask.data) if (v > 20) { e.hasWater = true; break; }
  if (HH.towns) HH.towns.hdPrep(room, ultra); // paints this room's buildings into the atlas
  syncAtlas();
  GL.tex = null;
  return e;
}
function bake(room, key, sig) { const g = bakeGen(room, key, sig); let r; while (!(r = g.next()).done); return r.value; }
// Background jobs: generators advanced for a few milliseconds at the start of each frame.
const jobs = [];
function runJobs(budget) {
  const t0 = performance.now();
  while (jobs.length && performance.now() - t0 < budget) {
    const j = jobs[0];
    let r;
    try { r = j.gen.next(); } catch (err) { console.warn('background paint failed:', err); jobs.shift(); continue; }
    if (r.done) jobs.shift();
  }
}
function ground(room) {
  const key = roomKey(room), sig = sigOf(room);
  const e = cache.get(key);
  if (e && e.sig === sig) { cache.delete(key); cache.set(key, e); return e; }
  // needed now: drop any half-done background paint of this room and paint it at once
  for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].key === key) jobs.splice(i, 1);
  // a bush cut, a wall bombed: Ultra throws leaves and rubble from the tiles that changed
  // (not the tiles the water switch changes: room.quiet, 83_water.js)
  if (e && e.tiles && HD.isUltra && HH.hdfx && room === Gm().room) {
    for (let i = 0; i < 176; i++) if (e.tiles[i] !== room.t[i] && !(Gm().liftedTile === i && e.tiles[i] !== "b") && !(room.quiet && room.quiet.has(i))) HH.hdfx.tileBurst((i % 16) * 16 + 8, ((i / 16) | 0) * 16 + 8, HH.world.tt(e.tiles[i]).k, e.biome);
  }
  const n = bake(room, key, sig);
  n.tiles = room.t.slice();
  return n;
}
// Normal map for relief lighting, from the painted floor's brightness (stones high, mortar low).
function normalMap(cv) {
  const W = 512, H = 352, t = document.createElement('canvas');
  t.width = W; t.height = H;
  const g = t.getContext('2d', { willReadFrequently: true });
  g.drawImage(cv, 0, 0, W, H);
  const src = g.getImageData(0, 0, W, H), d = src.data, h = new Float32Array(W * H);
  for (let i = 0, j = 0; i < h.length; i++, j += 4) h[i] = (d[j] * 0.3 + d[j + 1] * 0.55 + d[j + 2] * 0.15) / 255;
  const out = g.createImageData(W, H), o = out.data, k = 3.2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xm = x > 0 ? x - 1 : x, xp = x < W - 1 ? x + 1 : x, ym = y > 0 ? y - 1 : y, yp = y < H - 1 ? y + 1 : y;
    const dx = (h[y * W + xp] - h[y * W + xm]) * k, dy = (h[yp * W + x] - h[ym * W + x]) * k;
    const l = Math.sqrt(dx * dx + dy * dy + 1), j = (y * W + x) * 4;
    o[j] = (-dx / l * 0.5 + 0.5) * 255; o[j + 1] = (dy / l * 0.5 + 0.5) * 255; o[j + 2] = (1 / l * 0.5 + 0.5) * 255; o[j + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return GL.texture(t, { straight: true });
}
// pre-paint neighbouring screens in the background, a slice per frame, so scrolling never stalls
function prebake() {
  const G = Gm(), r = G.room;
  if (G.scroll || G.transition || jobs.some(j => j.key)) return;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let n = null;
    if (r.kind === 'ow') { if (!G.ow.get(G.sx + dx, G.sy + dy)) continue; n = { mk: () => G.makeRoom(G.sx + dx, G.sy + dy), key: 'ow' + (G.sx + dx) + ',' + (G.sy + dy) }; }
    else if (r.kind === 'dungeon' && HH.dungeon) {
      const def = G.Q.vaults && G.Q.vaults[r.n];
      if (!def || !def.rooms[(r.rx + dx) + ',' + (r.ry + dy)]) continue;
      n = { mk: () => HH.dungeon.makeRoom(r.n, r.rx + dx, r.ry + dy), key: 'd' + r.n + ':' + (r.rx + dx) + ',' + (r.ry + dy) };
    } else return;
    if (cache.has(n.key)) continue;
    const nr = n.mk();
    if (nr) jobs.push({ key: n.key, gen: (function* () { const sig = sigOf(nr), e = yield* bakeGen(nr, n.key, sig); e.tiles = nr.t.slice(); })() });
    return;
  }
}

// ---------- drawing helpers ----------
const D = (name, x, y, o) => { const s = P.S[name]; if (s) GL.draw(s, x, y, o); };
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const tint = (hex, k) => { const c = P.hex(hex); k = k || 1; return { r: c[0] / 255 * k, g: c[1] / 255 * k, b: c[2] / 255 * k }; };
function shadow(x, y, w, a) { if (GL.mode) return; D('shadow', x + 1.5, y + 0.8, { sx: w / 32 * 1.3, sy: w / 32 * 1.1, a: a === undefined ? 0.85 : a }); }
let lights = [];
function light(x, y, r, c, k) { if (!GL.mode) lights.push({ x, y, r, c, k: k === undefined ? 1 : k }); }

// auto-painted atlas entry for a classic sprite
const FLASHPAL = { flash1: 1, flash2: 1 };
function autoEntry(name, pal, flipX, rot) {
  const key = 'A:' + name + '|' + pal + '|' + (flipX ? 1 : 0) + '|' + (rot || 0);
  let s = P.S[key];
  if (s) return s;
  if (s === null) return null;
  const a = A.sprite(name, pal, flipX, rot);
  if (!a) { P.S[key] = null; return null; }
  s = P.addImage(key, a.img, a.w, a.h, 0, 0);
  syncAtlas();
  return s;
}
const LIGHTS = [
  [/^(flame|fireball)/, [1, 0.6, 0.25], 46], [/^wisp/, [0.6, 0.9, 1], 34], [/^magic/, [0.75, 0.55, 1], 34],
  [/^(blast|beam)/, [1, 0.95, 0.8], 40], [/^spark/, [1, 0.95, 0.7], 26], [/^bomb_lit/, [1, 0.6, 0.3], 18], [/^shard/, [1, 0.9, 0.5], 30],
];
function lightFor(name) { for (const [re, c, r] of LIGHTS) if (re.test(name)) return [c, r]; return null; }

// Run an entity's own draw code, capture its sprite draws, replay them as painted sprites.
const deferred = [];   // 2D draws (text, odd rectangles) replayed on the 2D canvas afterwards
function capture(fn) {
  const G = HH.gfx; G.capture = [];
  let cap;
  try { fn(); } finally { cap = G.capture; G.capture = null; }
  return cap;
}
function replay(cap, opts) {
  opts = opts || {};
  let x0 = 1e9, x1 = -1e9, y1 = -1e9;
  const sprites = [];
  for (const r of cap) {
    if (r.k === 'd') {
      let pal = r.pal, flash = 0;
      if (FLASHPAL[pal] || (pal === 'white' && opts.basePal && opts.basePal !== 'white')) { flash = 0.85; pal = opts.basePal || pal; }
      const s = autoEntry(r.name, pal, r.flipX, r.rot);
      if (!s) continue;
      sprites.push([s, r, flash]);
      x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x + s.w); y1 = Math.max(y1, r.y + s.h);
    } else if (r.k === 'r' && r.h <= 2 && (r.col === 'g3' || r.col === 'g4' || r.col === 'k')) {
      shadow(r.x + r.w / 2, r.y + 1, r.w * 1.6, 0.7);
    } else if (!GL.mode) deferred.push(r);
  }
  if (opts.shadow && sprites.length) shadow((x0 + x1) / 2, y1 - 1.5, Math.min(40, (x1 - x0) * 0.85), 0.8);
  for (const [s, r, flash] of sprites) {
    GL.draw(s, r.x, r.y, { a: r.a === undefined ? 1 : r.a, flash: flash || opts.flash || 0 });
    const L = opts.lights !== false && lightFor(r.name);
    if (L) { light(r.x + s.w / 2, r.y + s.h / 2, L[1], L[0], 0.9); if (HD.isUltra && !GL.mode && HH.hdfx) HH.hdfx.trail(r.x + s.w / 2, r.y + s.h / 2, L[0]); }
  }
}
function drawGeneric(e, ox, oy) {
  const grounded = (e.isEnemy || e instanceof HH.Pickup || (HH.Npc && e instanceof HH.Npc)) && !e.hidden && !(e.spawnT > 0);
  const cap = memo(e, () => capture(() => e.draw(HH.gfx.ctx, ox, oy)));
  replay(cap, { shadow: grounded && !(e.def && e.def.ai === 'bat'), basePal: e.pal });
}

// ---------- hero rig ----------
// Expanded gear poses ride on the same rig: a hop lifts the body over a shrinking shadow, swimming
// sinks it into a tinted water ring, carried things sit overhead, the boots lean into a run and
// the claw arm points along the chain.
const HERO_STATES = { walk: 1, attack: 1, charge: 1, spin: 1, busy: 1, hold: 1, raft: 1, dashc: 1, dash: 1, claw: 1, pull: 1, lift: 1 };
function heroDrawable(p) { return !!HERO_STATES[p.state]; }
const ROT = { up: -Math.PI / 2, right: 0, down: Math.PI / 2, left: Math.PI };
const DV = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
function waterTint() {
  const r = Gm().room, b = r && r.kind === 'ow' ? ((r.screen && r.screen.biome) || 'meadow') : 'meadow', w = P.water(b);
  return { r: w.deep[0] * 0.55 + w.shallow[0] * 0.45, g: w.deep[1] * 0.55 + w.shallow[1] * 0.45, b: w.deep[2] * 0.55 + w.shallow[2] * 0.45 };
}
const CARRY_HD = { pot_obj: 'hd_pot', rock_obj: 'hd_rock', boulder_obj: 'hd_boulder', bush_obj: 'hd_bush' };
function carrySprite(c) {
  if (c.spr === 'bush_obj') { const r = Gm().room, b = r && r.kind === 'ow' && r.screen && r.screen.biome; if (b && P.S['bush_' + b + '0']) return ['bush_' + b + '0', 7]; }
  return [CARRY_HD[c.spr] || 'hd_rock', 0];
}
HD.drawHeroForTest = (...a) => drawHero(...a); // the mirror tests record the parts it draws
function drawHero(p, px, py, ox, oy) {
  if (HH.floors && HH.floors.hidden && HH.floors.hidden(p)) return; // falling down a hole (83_floors.js)
  const k = 1.0;
  const JUMP = HH.Player.prototype.JUMP || 24;
  const jz = p.jumpT > 0 ? Math.sin((1 - p.jumpT / JUMP) * Math.PI) * 10 : 0;
  const swim = !!p.swimming && !jz;
  const ride = p.ride && p.rideL ? p.rideL : null; // seated on a horse, deer or elk (86_mounts.js): raised into the saddle
  const gy = py + 15.5 + oy;
  const rx = px + 8 + ox, ry = gy - jz + (swim ? 5 : 0) - (ride ? ride.lift : 0);
  const hold = p.state === 'hold';
  const dir = hold ? 'down' : p.dir, view = dir === 'down' ? 'f' : dir === 'up' ? 'b' : 's';
  const m = dir === 'left' ? -1 : 1, dv = DV[dir];
  const dashing = p.state === 'dash', charging = p.state === 'dashc', pulled = p.state === 'pull';
  const reach = p.state === 'claw' || pulled;
  const lifting = p.state === 'lift', liftK = lifting ? clamp(1 - p.timer / 8, 0, 1) : 1;
  const carry = p.carry || null;
  const throwing = p.throwAt !== undefined && HH.frame - p.throwAt < 10;
  const moving = !ride && ((p.moving && (p.state === 'walk' || p.state === 'raft')) || dashing || charging);
  const ph = moving ? p.anim * 0.32 : 0;
  const bob = swim ? Math.sin(HD.t * 4) * 0.7 : p.state === 'raft' ? Math.sin(HD.t * 3) * 0.6 : moving ? -Math.abs(Math.sin(ph)) * (dashing ? 1.3 : 0.9) : Math.sin(HD.t * 2.2) * 0.25;
  const atk = p.state === 'attack' || p.state === 'spin';
  const alpha = p.inv > 0 && (p.inv & 4) && !hold ? 0.45 : 1;
  const flash = p.inv > 40 && (p.inv & 2) ? 0.6 : 0;
  // the upper body leans into a run
  const lean = dashing ? 1.8 : charging ? 0.9 : pulled ? 1.2 : 0;
  const ux = dv[0] * lean, uy = dv[1] * lean * 0.5;
  const put = (name, lx, ly, rot, o) => {
    o = o || {};
    D(name, rx + lx * k * m + (o.u ? ux : 0), ry + ly * k + (o.u ? uy : 0), { rot: (rot || 0) * m, sx: k * m * (o.sx || 1), sy: k * (o.sy || 1), a: alpha * (o.a || 1), flash, r: o.r, g: o.g, b: o.b });
  };
  // what the hero wears shows on the rig: overlays follow the leg, arm or hat they sit on
  const it = (Gm().s && Gm().s.items) || {};
  const part = (name, lx, ly, rot, o) => {
    put(name, lx, ly, rot, o);
    if (name === 'h_leg') { if (it.boots) put('h_leg_dash', lx, ly, rot, o); }
    else if (name === 'h_arm') {
      if (it.bracer) put('h_arm_bracer', lx, ly, rot, o);
      if (it.glove) put('h_arm_glove' + Math.min(2, it.glove), lx, ly, rot, o);
      if (it.ring && o && o.ring) put('h_arm_ring' + Math.min(2, it.ring), lx, ly, rot, o); // on the left hand
    } else if ((name === 'h_hat_f' || name === 'h_hat_s') && it.feather) put(name + '_feather', lx, ly, rot, o);
  };
  // ---- the hero in 3D: where each part is, and so what covers what ----
  // Every part attached to the body has a point in the hero's own frame: a toward the hero's right,
  // b along the facing (forward), h up. Facing a direction turns that frame about the vertical (z)
  // axis: forward f = DV[dir] and right r = (-f.y, f.x), so the right is west facing south, east
  // facing north, south (the near side) facing east and north (the far side) facing west. A point
  // sits at a*r + b*f on the ground: its screen x is that world x (put() mirrors lx by m, so
  // lx = x * m) and its depth toward the viewer is that world y. Turning to face the opposite way
  // negates f and r, so every depth changes sign and the order inverts: what was in front goes behind.
  // Drawing is far to near (the painter's rule). The body core (legs, torso, the water line when
  // swimming) sits at depth 0. A part goes behind the core or in front of it by its depth where it
  // meets the body (dB: an arm meets the body at the shoulder), and among parts on the same side by
  // its own depth (d: an arm's midpoint, between shoulder and hand). The head and hat come after
  // every part in front of the chest, since they sit above it.
  const f = DV[dir], r = [-f[1], f[0]];
  const wy = (a, b) => a * r[1] + b * f[1];
  const LX = (a, b) => (a * r[0] + b * f[0]) * m;
  const YK = 0.15; // a step toward the viewer shows this much lower on screen
  const U = { u: 1 };
  const Q = [];
  const add = (key, dB, d, rank, fn) => Q.push({ key, g: dB < 0 ? 0 : 2, d, rank, i: Q.length, fn });
  const core = (key, rank, fn) => Q.push({ key, g: 1, d: 0, rank, i: Q.length, fn });
  // The shield is raised in front whenever it blocks (standing or walking: see Player.blocks) and
  // swings to the side for a sword stroke, an item, a dash, a jump and the other busy poses. Put away
  // entirely while swimming, on the raft, lifting, carrying or holding up a find.
  const shieldT = Math.min(2, it.shield || 0);
  const shieldOff = !shieldT || swim || hold || carry || lifting || p.state === 'raft' || ride; // riding: both hands on the animal
  const raise = p.state === 'walk' && !jz ? 1 : 0;
  if (p.hdShield === undefined) p.hdShield = raise;
  { // eases over a few game frames, however many were drawn
    const n = Math.min(30, Math.max(0, HH.frame - (p.hdShieldF === undefined ? HH.frame : p.hdShieldF))); p.hdShieldF = HH.frame;
    p.hdShield = raise + (p.hdShield - raise) * Math.pow(0.6, n); if (Math.abs(raise - p.hdShield) < 0.02) p.hdShield = raise;
  }
  const su = p.hdShield, L = (a, b) => b + (a - b) * su;
  // One place in the hero's frame for every facing, [a, b, h]: raised, it is held forward of the
  // right shoulder; stowed, it pivots out to the hero's right and back toward the hip. Its face points
  // forward when raised and out to the right when stowed: the face shows when that points at the
  // viewer, the back when it points away, and the edge when it points sideways.
  const SHIELD_UP = [4.1, 2.7, -8.0], SHIELD_DOWN = [5.7, -2.5, -7.5];
  const lookOf = (n) => n[1] > 0.5 ? 'f' : n[1] < -0.5 ? 'back' : 's';
  const shieldLoc = () => {
    const a = L(SHIELD_UP[0], SHIELD_DOWN[0]), b = L(SHIELD_UP[1], SHIELD_DOWN[1]), d = wy(a, b);
    return { lx: LX(a, b), ly: L(SHIELD_UP[2], SHIELD_DOWN[2]) + d * YK + bob, d, n: su >= 0.5 ? f : r };
  };
  // where the shield is now (rig units), for the right hand to hold it; null when put away
  const shieldAt = () => { if (shieldOff) return null; const s = shieldLoc(); return [s.lx, s.ly]; };
  // the right hand grips the strap, just behind the face
  const gripD = () => { const s = shieldLoc(); return s.d - 0.6 * s.n[1]; };
  // the turn that points an arm from its shoulder at (lx, ly) to the point t (the arm hangs down at 0)
  const toward = (lx, ly, t) => -Math.atan2(t[0] - lx, t[1] - ly);
  if (!shieldOff) {
    const s = shieldLoc(), lu = lookOf(f), ld = lookOf(r), look = su >= 0.5 ? lu : ld;
    // the turn: the face narrows toward edge-on, then the other look takes over
    const narrow = lu !== ld ? 0.3 + 0.7 * Math.abs(su - 0.5) * 2 : 1;
    add('shield', s.d, s.d, 40, () => put('h_shield' + shieldT + '_' + look, s.lx, s.ly, view === 's' ? (1 - su) * -0.35 : 0, { sx: narrow, u: 1 }));
  }
  if (it.lantern && !swim) { // on the left hip, a little back
    const la = -3.6, lb = -1.6, ld = wy(la, lb);
    add('lantern', ld, ld, 35, () => put('h_lantern', LX(la, lb), -7.1 + ld * YK + bob, Math.sin(HD.t * 3) * 0.12, U));
  }
  if (p.state !== 'raft' && !swim && !ride) shadow(rx, gy - 0.5, 15 * (1 - jz / 22), 0.9 * (1 - jz / 24));
  // speed lines behind a running dash
  if (dashing && !GL.mode) for (let i = 0; i < 4; i++) {
    const q = (HD.t * 7 + i * 0.27) % 1, side = (i - 1.5) * 3.2;
    D('streak', rx - dv[0] * (8 + q * 14) + dv[1] * side, ry - 7 - dv[1] * (8 + q * 14) + dv[0] * side * 0.6, { rot: ROT[dir], sx: 0.7, sy: 0.6, add: 1, a: 0.32 * (1 - q), r: 1, g: 0.97, b: 0.88 });
  }
  if (charging && !GL.mode) for (let i = 0; i < 2; i++) {
    const q = (HD.t * 5 + i * 0.5) % 1;
    D('dust', rx - dv[0] * (3 + q * 7) + (i ? 3 : -3), gy - 1 - q * 3, { a: 0.6 * (1 - q), sx: 0.5 + q * 0.6, sy: 0.5 + q * 0.6 });
  }
  const nx = rx + (view === 's' ? -1.2 * m : 0) * k + ux, ny = ry + (-10.4 + bob) * k + uy;
  const back = jz ? [0, 1] : { down: [0, -1], up: [0, 1], right: [-1, 0], left: [1, 0] }[dir];
  const len = moving || jz ? (dashing ? 2.1 : 1.5) : 0.9, flut = moving ? (dashing ? 14 : 9) : 3;
  // the scarf trails back from the neck (b < 0) on the centre line: behind the body facing south, in
  // front facing north; from the side it is level with the body, so it goes just behind it
  const scarfD = wy(0, -3);
  add('scarf', scarfD || -0.01, scarfD, 5, () => {
    for (let i = 6; i >= 1; i--) {
      const q = i / 6, w = Math.sin(HD.t * flut - i * 0.9) * (0.25 + q * 0.9);
      const x = nx + back[0] * i * len * k + (back[1] ? w : 0);
      const y = ny + back[1] * i * len * k * 0.7 + i * 0.55 * k + (back[0] ? w * 0.6 : 0);
      D('h_scarf', x, y, { sx: k * m * (1.05 - q * 0.45), sy: k * (0.95 - q * 0.4), rot: w * 0.3 * m, a: alpha, flash }); // m: mirrored facing west
    }
    D('h_scarf', nx, ny + 0.4, { sx: k * m * 1.35, sy: k * 0.9, a: alpha, flash });
  });
  core('legs', 10, () => {
    if (swim) return;
    if (ride) { // astride: from the side the near leg hangs down the flank; from the front or behind both reach round
      if (view === 's') part('h_leg', 0.9, -5.4, -0.45, { sy: 0.9 });
      else { part('h_leg', -3.2, -5.6, 0.75, { sy: 0.85 }); part('h_leg', 3.2, -5.6, -0.75, { sy: 0.85 }); }
      return;
    }
    if (jz) { // tucked for the hop
      const t = Math.min(1, jz / 5);
      part('h_leg', -1.6, -5.4 - 1.6 * t, 0.35 * t, { sy: 1 - 0.25 * t });
      part('h_leg', 1.6, -5.4 - 1.6 * t, -0.35 * t, { sy: 1 - 0.25 * t });
      return;
    }
    const wk = moving && (p.state === 'walk' || dashing || charging);
    const amp = dashing ? 1.5 : charging ? 1.2 : 1;
    if (view === 's') {
      const sw = wk ? Math.sin(ph) * 0.6 * amp : 0;
      part('h_leg', -0.6, -5.4, sw, { r: 0.8, g: 0.8, b: 0.85 }); // the far leg, shaded
      part('h_leg', 0.6, -5.4, -sw);
    } else {
      const l1 = wk ? Math.max(0, Math.sin(ph)) * 1.4 * amp : 0, l2 = wk ? Math.max(0, -Math.sin(ph)) * 1.4 * amp : 0;
      part('h_leg', -2, -5.4 - l1, 0, { sy: 1 - l1 * 0.12 });
      part('h_leg', 2, -5.4 - l2, 0, { sy: 1 - l2 * 0.12 });
    }
  });
  core('torso', 20, () => part('h_torso_' + view, 0, -4.4 + bob, 0, U));
  if (swim && !GL.mode) core('water', 25, () => {
    // the lake closes over the hips: a tinted disc and two widening rings
    const wt = waterTint();
    D('hd_water', rx, gy - 2.4, { r: wt.r, g: wt.g, b: wt.b, a: 0.93, sx: 1 + Math.sin(HD.t * 3) * 0.04 });
    for (let i = 0; i < 2; i++) { const q = (HD.t * 0.9 + i * 0.5) % 1; D('hd_ring', rx, gy - 2.4, { sx: 0.75 + q * 0.7, sy: 0.75 + q * 0.7, add: 1, a: 0.42 * (1 - q), r: 0.85, g: 0.95, b: 1 }); }
    D('hd_ring', rx, gy - 2.6, { sx: 0.62, sy: 0.62, add: 1, a: 0.35, r: 1, g: 1, b: 1 });
  });
  const runArms = moving && (p.state === 'walk' || dashing || charging);
  const armSw = runArms ? Math.sin(ph) * (dashing ? 0.95 : 0.55) : Math.sin(HD.t * 2.2) * 0.04;
  const swordArm = atk ? (p.state === 'spin' ? ROT[dir] - Math.PI / 2 : swingRad(p) - Math.PI / 2) : null;
  const point = ROT[dir] - Math.PI / 2; // an arm aimed along the facing
  const overhead = hold || (carry && !(lifting && liftK < 0.5));
  // Arms: the shoulders are W either side of the centre (a = -W left, +W right). A hand's depth is
  // its shoulder's plus where it reaches: along the blade (the sword hand), along the facing (an
  // aimed hand), to the shield's strap (the right hand), or straight down (a hanging hand).
  const W = 2.5, armLen = 4;
  const shD = (left) => wy(left ? -W : W, 0);
  const handD = (left, kind) => kind === 'sword' ? shD(left) + armLen * Math.sin(swordArm + Math.PI / 2)
    : kind === 'aim' ? shD(left) + armLen * f[1] : kind === 'grip' ? gripD() : shD(left);
  const arm = (lx, ly, rot, o, left, kind) => {
    const s = shD(left), d = (s + handD(left, kind)) / 2;
    add(left ? 'armL' : 'armR', s, d, 30, () => part('h_arm', lx, ly, rot, Object.assign({ ring: left }, o)));
  };
  // which of the two front-or-back arms (at lx -4.4 and +4.4) is the left: screen right facing south
  const leftAt = (lx) => view === 'f' ? lx > 0 : lx < 0;
  if (!overhead) {
    const aim = reach || throwing || (lifting && liftK < 0.5) ? (lifting ? point * 0.6 : point) : null;
    const nearLeft = dir === 'left'; // from the side the near arm is the left one facing west
    if (swim) { // breast stroke at the surface
      const st = Math.sin(HD.t * 5);
      if (view === 's') arm(0.8, -9.6 + bob, (point + st * 0.7) * m, U, nearLeft, 'hang');
      else { arm(-4.6, -9.6 + bob, 1.1 + st * 0.5, U, leftAt(-4.6), 'hang'); arm(4.6, -9.6 + bob, -1.1 - st * 0.5, U, leftAt(4.6), 'hang'); }
    } else if (jz) { // arms out for balance
      if (view === 's') arm(0.6, -10.4 + bob, (point - 0.6) * m, U, nearLeft, 'hang');
      else { arm(-4.4, -10.4 + bob, 1.0, U, leftAt(-4.4), 'hang'); arm(4.4, -10.4 + bob, -1.0, U, leftAt(4.4), 'hang'); }
    } else if (view === 's') {
      // left-handed: the sword is in the far hand facing east and the near hand facing west; the
      // other (right) hand holds the shield wherever it is
      const farSword = dir === 'right', sp = shieldAt();
      arm(-0.5, -10.6 + bob, atk && farSword ? (swordArm * m) : aim !== null ? (aim - 0.2) * m : !farSword && sp ? toward(-0.5, -10.6 + bob, sp) : -armSw,
        { r: 0.78, g: 0.78, b: 0.82, u: 1 }, farSword, atk && farSword ? 'sword' : aim !== null ? 'aim' : !farSword && sp ? 'grip' : 'hang');
      arm(0.6, -10.4 + bob, atk && !farSword ? (swordArm * m) : aim !== null ? aim * m : farSword && sp ? toward(0.6, -10.4 + bob, sp) : armSw,
        U, !farSword, atk && !farSword ? 'sword' : aim !== null ? 'aim' : farSword && sp ? 'grip' : 'hang');
    } else {
      const sgn = view === 'f' ? 1 : -1;
      if (aim !== null) {
        arm(-4.4, -10.4 + bob, sgn < 0 ? aim : 0.25, U, leftAt(-4.4), sgn < 0 ? 'aim' : 'hang');
        arm(4.4, -10.4 + bob, sgn > 0 ? aim : -0.25, U, leftAt(4.4), sgn > 0 ? 'aim' : 'hang');
      } else {
        // the left hand (screen right facing south, screen left facing north) swings the sword; the
        // right hand holds the shield
        const sp = shieldAt();
        arm(-4.4, -10.4 + bob, atk && sgn < 0 ? (swordArm * m) : sgn > 0 && sp ? toward(-4.4, -10.4 + bob, sp) : armSw * 0.5 + 0.12,
          U, leftAt(-4.4), atk && sgn < 0 ? 'sword' : sgn > 0 && sp ? 'grip' : 'hang');
        arm(4.4, -10.4 + bob, atk && sgn > 0 ? (swordArm * m) : sgn < 0 && sp ? toward(4.4, -10.4 + bob, sp) : -armSw * 0.5 - 0.12,
          U, leftAt(4.4), atk && sgn > 0 ? 'sword' : sgn < 0 && sp ? 'grip' : 'hang');
      }
    }
  }
  if (view === 'b' || dir === 'right') drawSwordFor(p, ox, oy, 'behind');
  Q.sort((x, y) => x.g - y.g || x.d - y.d || x.rank - y.rank || x.i - y.i);
  HD.heroOrder = Q.map(e => ({ key: e.key, g: e.g, d: e.d }));
  for (const e of Q) e.fn();
  part('h_head_' + view, 0, -10.6 + bob, moving ? Math.sin(ph) * 0.03 : 0, U);
  part(view === 's' ? 'h_hat_s' : 'h_hat_f', view === 's' ? -0.4 : 0, -17.2 + bob, view === 's' ? -0.06 : 0, U);
  if (overhead) {
    // stretched up past the hat brim, so the hands show gripping what they hold
    if (view === 's' && !hold) { part('h_arm', -0.8, -11 + bob, (Math.PI + 0.2) * m, { u: 1, sy: 1.3, ring: dir === 'right' }); part('h_arm', 1, -10.8 + bob, (Math.PI - 0.12) * m, { u: 1, sy: 1.3, ring: dir === 'left' }); }
    else { part('h_arm', -4.2, -10.6 + bob, Math.PI - 0.25, hold ? { u: 1, ring: leftAt(-4.2) } : { u: 1, sy: 1.2, ring: leftAt(-4.2) }); part('h_arm', 4.2, -10.6 + bob, Math.PI + 0.25, hold ? { u: 1, ring: leftAt(4.2) } : { u: 1, sy: 1.2, ring: leftAt(4.2) }); }
  }
  if (carry) {
    // a lift swings the thing from the ground in front up over the head
    const [spr, dy0] = carrySprite(carry);
    const e = liftK * liftK * (3 - 2 * liftK);
    const fx = rx + dv[0] * 9, fy = gy - 4 + dv[1] * 6;
    const hx = rx + ux, hy = ry - 25 + bob + uy;
    const cx = fx + (hx - fx) * e, cy = fy + (hy - fy) * e - Math.sin(e * Math.PI) * 4;
    const sc = carry.heavy ? 1 : 0.9;
    D(spr, cx, cy + dy0 * sc, { sx: sc, sy: sc, a: alpha, flash });
  }
  // the Storm Lantern swings at the belt in a dark room
  const G = Gm();
  if (G.isDark && G.s && G.s.items.lantern && !GL.mode && G.isDark()) {
    const lx = rx + (view === 's' ? -3 * m : 4.6) + ux, ly = ry - 5 + bob + Math.sin(HD.t * 4) * 0.4;
    D('hd_lantern', lx, ly, { rot: Math.sin(HD.t * 3 + (moving ? ph : 0)) * 0.2, a: alpha });
    D('glow', lx, ly + 4, { add: 1, sx: 0.35, sy: 0.35, a: 0.7, r: 1, g: 0.8, b: 0.45 });
  }
  if (hold && p.holdItem && HH.items) {
    const cap = memo('hold', () => capture(() => HH.items.drawIcon(HH.gfx.ctx, p.holdItem, px + ox, py + oy - 15)));
    D('glow', rx, ry - 26, { add: 1, a: 0.55, sx: 0.9, sy: 0.9, r: 1, g: 0.95, b: 0.75 });
    replay(cap, {});
  }
}
// thrown pots, rocks, bushes and boulders: a spin, a falling arc and a shadow that grows as they drop
function drawThrown(e, ox, oy) {
  const [spr, dy0] = carrySprite(e.c);
  const x = e.x + 8 + ox, gy = e.y + 14 + oy;
  shadow(x, gy, 13 * (1 - e.z / 30), 0.7);
  const spin = spr.startsWith('bush') ? 0 : e.t * 0.22 * (e.vx < 0 || e.vy < 0 ? -1 : 1);
  const sc = e.c.heavy ? 1 : 0.9;
  D(spr, x, e.y + 8 + oy - e.z + dy0 * sc, { rot: spin, sx: sc, sy: sc });
}
// Grapple Claw: chain links from the hand to a steel claw; a glint where it bites
function drawClawHD(e, ox, oy) {
  const p = e.p, h = e.head(), [dx, dy] = [e.dx, e.dy];
  const x0 = p.x + 8 + dx * 5 + ox, y0 = p.y + 9 + dy * 4 + oy, x1 = h.x + ox, y1 = h.y + oy;
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(len / 3.2), a = Math.atan2(y1 - y0, x1 - x0);
  for (let i = 1; i < n; i++) {
    const q = i / n;
    D('hd_link', x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, { rot: a, sx: i & 1 ? 1 : 0.95, sy: i & 1 ? 1 : 0.45 });
  }
  shadow(x1, y1 + 7, 7, 0.45);
  D('hd_claw', x1, y1, { rot: ROT[e.dx > 0 ? 'right' : e.dx < 0 ? 'left' : e.dy > 0 ? 'down' : 'up'] + Math.PI / 2 });
  if (e.phase === 'hold') { const q = (e.t & 15) / 15; D('star', x1, y1 - 2, { add: 1, a: 1 - q, sx: 0.7 + q * 0.6, sy: 0.7 + q * 0.6 }); light(x1, y1, 18, [0.9, 0.95, 1], 0.6); }
}
function paintGear() {
  const { orb, ell, rrect, vgrad } = P.h;
  P.add('hd_pot', 14, 14, 7, 7, (g) => {
    orb(g, 7, 8.4, 6.1, 5.4, '#b8693a', { hi: 0.35, lo: 0.4 });
    g.fillStyle = vgrad(g, 1.4, 4.4, '#d88c5c', '#8a4826'); rrect(g, 3.6, 1.4, 6.8, 3.2, 1.3); g.fill();
    ell(g, 7, 2, 3, 0.95, '#3e1e10');
    g.strokeStyle = 'rgba(250,220,170,0.5)'; g.lineWidth = 0.55; g.beginPath(); g.ellipse(7, 8.8, 5.3, 1.5, 0, 0.15, Math.PI - 0.15); g.stroke();
    g.strokeStyle = 'rgba(80,36,16,0.55)'; g.lineWidth = 0.35; g.beginPath(); g.ellipse(7, 10.6, 4.8, 1.3, 0, 0.2, Math.PI - 0.2); g.stroke();
  });
  P.add('hd_rock', 14, 12, 7, 6, (g) => {
    orb(g, 7, 6.6, 6.3, 5, '#9d978c', { hi: 0.42, lo: 0.45 });
    g.strokeStyle = 'rgba(55,50,45,0.6)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(4.2, 4.2); g.lineTo(6.2, 6.6); g.lineTo(5.6, 9.2); g.stroke();
    ell(g, 5, 3.7, 1.7, 0.9, 'rgba(255,255,255,0.3)');
  });
  P.add('hd_boulder', 20, 18, 10, 9, (g) => {
    orb(g, 10, 9.6, 9.2, 8, '#8c8679', { hi: 0.4, lo: 0.5 });
    g.strokeStyle = 'rgba(45,40,36,0.65)'; g.lineWidth = 0.5;
    g.beginPath(); g.moveTo(5, 5); g.lineTo(8.5, 8); g.lineTo(7.5, 12.5); g.stroke();
    g.beginPath(); g.moveTo(13, 4.4); g.lineTo(12, 8.2); g.lineTo(15.6, 10.6); g.stroke();
    ell(g, 6.6, 4, 2.6, 1.3, 'rgba(255,255,255,0.28)');
    for (const [x, y, r] of [[12.5, 2.6, 1.6], [15, 3.8, 1.2], [10.8, 2.4, 1]]) orb(g, x, y, r, r * 0.7, '#5f8a3a', { hi: 0.3 });
  });
  P.add('hd_bush', 16, 14, 8, 7, (g) => {
    for (const [x, y, r] of [[4.5, 8, 3.8], [11.5, 8, 3.8], [8, 5, 4.2], [6, 10.6, 3.4], [10, 10.6, 3.4]]) orb(g, x, y, r, r * 0.9, '#4f9a3c', { hi: 0.35, lo: 0.35 });
  });
  // claw: points up, anchor at the collar
  P.add('hd_claw', 12, 13, 6, 10, (g) => {
    const steel = (x0, x1) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#6f7a8c'); gr.addColorStop(0.5, '#f2f5fa'); gr.addColorStop(1, '#7c8798'); return gr; };
    g.lineCap = 'round'; g.lineWidth = 1.3;
    g.strokeStyle = steel(0, 6); g.beginPath(); g.moveTo(5.2, 8.6); g.quadraticCurveTo(0.6, 6.4, 1.4, 2.4); g.quadraticCurveTo(1.8, 1.2, 3.2, 1.6); g.stroke();
    g.strokeStyle = steel(6, 12); g.beginPath(); g.moveTo(6.8, 8.6); g.quadraticCurveTo(11.4, 6.4, 10.6, 2.4); g.quadraticCurveTo(10.2, 1.2, 8.8, 1.6); g.stroke();
    g.strokeStyle = steel(5, 7); g.beginPath(); g.moveTo(6, 8.4); g.lineTo(6, 2.2); g.stroke();
    orb(g, 6, 10.2, 2.4, 2.1, '#8f99a8', { hi: 0.55, lo: 0.4 });
    orb(g, 6, 10.2, 0.9, 0.8, '#3b4250');
  });
  P.add('hd_link', 4, 3, 2, 1.5, (g) => {
    g.strokeStyle = '#c4ccd8'; g.lineWidth = 0.75; g.beginPath(); g.ellipse(2, 1.5, 1.5, 0.95, 0, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(50,56,70,0.7)'; g.lineWidth = 0.3; g.beginPath(); g.ellipse(2, 1.75, 1.5, 0.95, 0, 0.2, Math.PI - 0.2); g.stroke();
  });
  P.add('hd_water', 22, 9, 11, 4.5, (g) => {
    g.save(); g.translate(11, 4.5); g.scale(1, 0.4);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 11); gr.addColorStop(0, 'rgba(255,255,255,0.97)'); gr.addColorStop(0.72, 'rgba(235,240,245,0.9)'); gr.addColorStop(1, 'rgba(220,230,240,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.restore();
  });
  P.add('hd_ring', 22, 9, 11, 4.5, (g) => { g.strokeStyle = '#ffffff'; g.lineWidth = 0.55; g.beginPath(); g.ellipse(11, 4.5, 9.8, 3.6, 0, 0, TAU); g.stroke(); });
  P.add('hd_lantern', 6, 9, 3, 0.6, (g) => {
    g.strokeStyle = '#3a2a1c'; g.lineWidth = 0.4; g.beginPath(); g.arc(3, 1.6, 1.2, Math.PI, 0); g.stroke();
    g.fillStyle = vgrad(g, 1.6, 3.2, '#d9a640', '#7a5420'); rrect(g, 1, 1.8, 4, 1.4, 0.4); g.fill();
    const gr = g.createRadialGradient(3, 5.2, 0.2, 3, 5.2, 2.4); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.6, '#ffc24a'); gr.addColorStop(1, '#d07a1c');
    g.fillStyle = gr; rrect(g, 1.2, 3.2, 3.6, 4, 0.8); g.fill();
    g.fillStyle = '#7a5420'; g.fillRect(1, 7.1, 4, 1.1);
  });
  syncAtlas();
}
function swingRad(p) { return (p.state === 'attack' ? p.swingAngle() : 0) * Math.PI / 180; }

// sword blade, trail and glint
const TRAIL = [[0.85, 0.92, 1.0], [0.6, 1.0, 0.92], [1.0, 0.86, 0.45]];
function drawSwordFor(p, ox, oy, phase) {
  if (p.state !== 'attack' || p.timer >= 12) return;
  // behind the body when the far hand holds it: the left hand is the far one facing north and east
  if ((p.dir === 'up' || p.dir === 'right') !== (phase === 'behind')) return;
  const cx = p.x + 8 + ox, cy = p.y + 9 + oy;
  const a = swingRad(p), tier = (Gm().s.items.sword || 1) - 1;
  const ext = p.timer < 2 || p.timer > 9 ? 0.75 : 1;
  const gx = cx + Math.cos(a) * 5, gy = cy + Math.sin(a) * 5;
  const tc = TRAIL[tier] || TRAIL[0];
  D('blade', gx, gy, { rot: a + Math.PI / 2, sx: 0.8, sy: 0.82 * ext, r: tier === 2 ? 1.05 : 1, g: 1, b: tier === 1 ? 1.05 : 1 });
  // the Cragwell smith's work: a brighter edge once honed or keen, then a faint glow once tempered
  const tmp = Gm().s.temper || 0;
  if (tmp >= 1) D('blade', gx, gy, { rot: a + Math.PI / 2, sx: 0.8, sy: 0.82 * ext, add: 1, a: 0.18 + tmp * 0.08 });
  if (tmp >= 3) D('glow', cx + Math.cos(a) * 12 * ext, cy + Math.sin(a) * 12 * ext, { add: 1, sx: 0.45, sy: 0.45, r: 0.75, g: 0.9, b: 1, a: 0.3 });
  if (p.timer >= 2 && p.timer <= 6) {
    const tip = 19 * ext;
    D('glow', cx + Math.cos(a) * tip, cy + Math.sin(a) * tip, { add: 1, sx: 0.28, sy: 0.28, r: tc[0], g: tc[1], b: tc[2], a: 0.9 });
  }
}
function drawTrail(p, ox, oy) {
  if (p.state !== 'attack' || p.timer < 1 || p.timer > 7) return;
  const cur = p.swingAngle(), [a0, a1] = p.swingArc(), sg = Math.sign(a1 - a0);
  const fade = p.timer > 4 ? (8 - p.timer) / 4 : 1;
  const tier = (Gm().s.items.sword || 1) - 1, tc = TRAIL[tier] || TRAIL[0];
  const cx = p.x + 8 + ox, cy = p.y + 9 + oy;
  for (let a = a0; (cur - a) * sg >= 0; a += 9 * sg) {
    const t = Math.abs(a - a0) / 90, r = a * Math.PI / 180;
    for (const rad of [11, 14.5, 18]) {
      const w = rad === 14.5 ? 1 : 0.55;
      D('streak', cx + Math.cos(r) * rad, cy + Math.sin(r) * rad, { rot: r + Math.PI / 2, sx: 0.5, sy: 0.9 * w + t * 0.5, add: 1, r: tc[0], g: tc[1], b: tc[2], a: (0.08 + t * 0.26) * fade * w });
    }
  }
}
// the Tide Whirl: a ring of light spreads from the hero as the blade comes round
function drawSpin(p, ox, oy) {
  const a = ROT[p.dir], cx = p.x + 8 + ox, cy = p.y + 9 + oy;
  const k = Math.min(1, p.timer / 16);
  D('fx_ring', cx, cy + 3, { add: 1, sx: 1.2 + k * 2.6, sy: 1.2 + k * 2.6, r: 0.6, g: 1, b: 0.95, a: 0.7 * (1 - k) });
  D('glow', cx, cy, { add: 1, sx: 1.4, sy: 1.4, r: 0.5, g: 0.9, b: 0.85, a: 0.35 * (1 - k) });
  D('blade', cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, { rot: a + Math.PI / 2, sx: 0.8, sy: 0.85, r: 1.05, g: 0.95, b: 0.7 });
  for (let i = 0; i < 10; i++) { const q = a - i * 0.3; D('streak', cx + Math.cos(q) * 15, cy + Math.sin(q) * 15, { rot: q + Math.PI / 2, sx: 0.6, sy: 1.1, add: 1, r: 1, g: 0.9, b: 0.5, a: 0.3 * (1 - i / 10) }); }
}

// ---------- Spitcrab rig ----------
const CDIR = { up: -Math.PI / 2, right: 0, down: Math.PI / 2, left: Math.PI };
function drawCrab(e, ox, oy) {
  const bx = e.x + 8 + ox, by = e.y + 11 + oy;
  if (e.spawnT > 0) { drawSpawn(e, ox, oy); return; }
  const v = e.v ? 1 : 0;
  const stun = e.stun > 0;
  const flash = e.inv > 0 && ((e.inv >> 1) & 1) ? 0.85 : 0;
  const t = e.t;
  const wob = stun ? Math.sin(t * 0.5) * 0.12 : 0;
  const hop = !stun && !e.kb ? -Math.abs(Math.sin(t * 0.35)) * 0.8 : 0;
  const a = CDIR[e.dir] || 0, fx = Math.cos(a), fy = Math.sin(a), lx = -fy, ly = fx;
  shadow(bx, by + 1, 17, 0.9);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const f = (i - 1) * 2.6, sc = stun ? 0 : Math.sin(t * 0.5 + i * 2 + (side > 0 ? 1.5 : 0)) * 0.35;
    const px = bx + lx * side * 5 + fx * f, py = by + hop + ly * side * 5 + fy * f;
    const ang = Math.atan2(ly * side, lx * side) - Math.PI / 2 + (i - 1) * 0.35 * side + sc;
    D('c_leg' + v, px, py, { rot: ang, sx: 0.9, sy: 0.85, flash });
  }
  const snap = stun ? 0 : (Math.sin(t * 0.22) > 0.6 ? 0.25 : 0);
  for (const side of [-1, 1]) {
    const px = bx + fx * 5.5 + lx * side * 5.2, py = by + hop - 1.5 + fy * 5.5 + ly * side * 5.2;
    D('c_claw' + v, px, py, { rot: a + side * (0.35 + snap) + wob, sx: 0.9, sy: 0.9 * side, flash });
  }
  D('c_shell' + v, bx, by + hop - 2.5, { rot: wob, flash });
  for (const side of [-1, 1]) D('c_eye', bx + fx * 3.5 + lx * side * 2.2, by + hop - 4 + fy * 3, { rot: wob + side * 0.12, flash });
  if (stun) stars(bx, by - 13, t);
}
function stars(x, y, t) { for (let i = 0; i < 3; i++) { const q = t * 0.12 + i * TAU / 3; D('star', x + Math.cos(q) * 6, y + Math.sin(q) * 2, { add: 1, a: 0.9 }); } }
function drawSpawn(e, ox, oy) {
  const bx = e.x + 8 + ox, by = e.y + 11 + oy, k = 1 - e.spawnT / 32;
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + e.spawnT * 0.1; D('dust', bx + Math.cos(a) * (3 + k * 6), by - 2 + Math.sin(a) * (2 + k * 4), { a: 0.9 - k * 0.6, sx: 1 + k * 0.6, sy: 1 + k * 0.6 }); }
}
// any other enemy: painted sprite, dust when spawning, stars when stunned
function drawEnemy(e, ox, oy) {
  if (e.spawnT > 0) { drawSpawn(e, ox, oy); return; }
  drawGeneric(e, ox, oy);
  if (e.stun > 0 && !e.hidden) stars(e.x + 8 + ox, e.y - 3 + oy, e.t);
}

// ---------- effects ----------
function drawEffect(e, ox, oy) {
  if (e.soft === 2) return; // the rig and Ultra's particles kick up their own dash dust
  const k = e.t / (e.dur || 16);
  const x = e.x + 8 + ox, y = e.y + 8 + oy;
  if (e.spr === 'puff') {
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.4; D('dust', x + Math.cos(a) * k * 10, y + Math.sin(a) * k * 7 - k * 4, { a: (1 - k) * 0.95, sx: 1 + k * 1.4, sy: 1 + k * 1.4 }); }
    if (!e.soft) D('glow', x, y, { add: 1, a: (1 - k) * 0.3, sx: 0.55, sy: 0.55 });
  } else {
    D('glow', x, y, { add: 1, a: (1 - k) * 0.6, sx: 0.4, sy: 0.4, r: 1, g: 0.95, b: 0.7 });
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; D('star', x + Math.cos(a) * k * 8, y + Math.sin(a) * k * 8, { add: 1, a: 1 - k }); }
    light(x, y, 26, [1, 0.95, 0.7], 1 - k);
  }
}
function drawPebble(e, ox, oy) {
  const x = e.x + 8 + ox, y = e.y + 8 + oy;
  shadow(x, y + 5, 6, 0.7);
  D('pebble', x, y - 1, { rot: e.t * 0.3 });
}
function drawBeam(e, ox, oy) {
  const x = e.x + 8 + ox, y = e.y + 8 + oy, a = Math.atan2(e.vy, e.vx);
  const tier = (Gm().s.items.sword || 1) - 1, tc = TRAIL[tier] || TRAIL[0];
  const pulse = 0.8 + 0.2 * Math.sin(e.t * 0.9);
  D('glow', x, y, { add: 1, sx: 0.45, sy: 0.45, r: tc[0], g: tc[1], b: tc[2], a: 0.4 * pulse });
  D('streak', x - Math.cos(a) * 6, y - Math.sin(a) * 6, { rot: a, sx: 1.0, sy: 0.8, add: 1, r: tc[0], g: tc[1], b: tc[2], a: 0.35 });
  D('blade', x, y, { rot: a + Math.PI / 2, sx: 0.8, sy: 0.8, flash: 0.35 * pulse });
  light(x, y, 34, tc, 0.8);
}
function drawProjectile(e, ox, oy) {
  const cap = memo(e, () => capture(() => e.draw(HH.gfx.ctx, ox, oy)));
  // a soft ground shadow keeps thrown things readable
  shadow(e.x + 8 + ox, e.y + 13 + oy, 7, 0.45);
  replay(cap, {});
}
const PICK_HD = { shell: 'p_shell', shell5: 'p_shell5', heart: 'p_heart' };
function drawPickup(e, ox, oy) {
  if (e.timed && e.t > 380 && (e.t & 4)) return;
  const x = e.x + 8 + ox, y = e.y + 14 + oy, bob = Math.sin(e.t * 0.12) * 1.2 - 2;
  shadow(x, y, 9 - bob, 0.7);
  D('glow', x, y - 5 + bob, { add: 1, sx: 0.45, sy: 0.45, a: 0.18 + 0.1 * Math.sin(e.t * 0.2), r: 1, g: 0.9, b: 0.6 });
  D(PICK_HD[e.kind], x, y + bob, { sx: 1.1, sy: 1.1 });
  if ((e.t & 63) < 10) D('star', x + 2.5, y - 6 + bob, { add: 1, a: 1 - (e.t & 63) / 10, sx: 0.8, sy: 0.8 });
}
// items, keys, shards and wares: painted icon, a slow bob and a glint
function drawItem(e, ox, oy) {
  if (e.timed && e.t > 380 && (e.t & 4)) return;
  const fixed = e.shop || e.fixed || e.price;
  const bob = fixed ? 0 : Math.sin(e.t * 0.12) * 1;
  const cap = memo(e, () => capture(() => e.draw(HH.gfx.ctx, ox, oy + bob - 1)));
  shadow(e.x + 8 + ox, e.y + 15 + oy, 11, 0.7);
  replay(cap, {});
  if ((e.t & 95) < 12) D('star', e.x + 12 + ox, e.y + 3 + oy + bob, { add: 1, a: 1 - (e.t & 95) / 12, sx: 0.8, sy: 0.8 });
  if (e.kind === 'shard' || e.kind === 'container') { D('glow', e.x + 8 + ox, e.y + 8 + oy, { add: 1, a: 0.3, sx: 0.8, sy: 0.8, r: 1, g: 0.85, b: 0.5 }); light(e.x + 8 + ox, e.y + 8 + oy, 40, [1, 0.85, 0.5], 0.8); }
}
// an entity may add its own Modern/Ultra touch around its usual drawing (an element's glow)
function hdKind(e) {
  const f = hdKind0(e);
  return e.hdDraw ? (e, ox, oy) => e.hdDraw(ox, oy, HD.api, () => f(e, ox, oy)) : f;
}
function hdKind0(e) {
  if (e instanceof HH.Pickup) return PICK_HD[e.kind] && !e.item && !e.price && !e.shop && !e.gamble && !e.hint ? drawPickup : drawItem;
  if (e instanceof HH.Enemy) {
    if (e.type === 'crab' && !e.hidden) return drawCrab;
    const M = HD.isUltra && HH.hdmodels && HH.hdmodels.draw[e.type];
    // a model not painted yet shows as a bubble that hatches once it is
    if (M && !e.hidden) return (e, ox, oy) => {
      const HM = HH.hdmodels, ready = HM.ready(e.type, e.pal);
      if (e.spawnT > 0 || !ready) {
        if (!ready) { HM.bubble(e, ox, oy, HD.api); e._hdBub = 1; } else drawSpawn(e, ox, oy);
        return;
      }
      M(e, ox, oy, HD.api);
      if (e._hdBub) HM.pop(e, ox, oy, HD.api);
      if (e.stun > 0) stars(e.x + 8 + ox, e.y - 3 + oy, e.t);
    };
    return drawEnemy;
  }
  if (e instanceof HH.Projectile) return e.spr === 'pebble' && e.owner === 'enemy' ? drawPebble : e.isBeam ? drawBeam : drawProjectile;
  if (e instanceof HH.Effect) return e.spr === 'puff' || e.spr === 'spark' ? drawEffect : drawGeneric;
  // townsfolk: painted people on their own rig (39_hd_folk.js), not scaled-up sprites
  if (HH.Npc && e instanceof HH.Npc && HH.hdfolk && HH.hdfolk.kindFor(e)) return (e, ox, oy) => { if (!HH.hdfolk.draw(e, ox, oy, HD.api)) drawGeneric(e, ox, oy); };
  if (e.itemKind === 'claw') return drawClawHD;
  if (e.itemKind === 'thrown') return drawThrown;
  return drawGeneric;
}

// the hero riding (86_mounts.js): the animal as painted, the hero's rig in the saddle, then the elk's
// antlers over the rider when seen from the front
function drawRidden(p, hero, ox, oy) {
  const L = HH.mounts.layout(Object.assign(Object.create(p), { x: hero.x, y: hero.y }));
  const g = HH.gfx.ctx;
  replay(capture(() => HH.gfx.draw(g, L.name, L.x + ox, L.y + oy, L.pal, L.flip)), { shadow: true, basePal: L.pal });
  if (L.rider) {
    p.rideL = L.rider;
    try { if (heroDrawable(p)) drawHero(p, hero.x + L.rider.dx, hero.y, ox, oy); } finally { p.rideL = null; }
  }
  if (L.over) replay(capture(() => HH.gfx.draw(g, L.over, L.x + ox, L.y + oy, L.pal, L.flip)), { basePal: L.pal });
  if (L.sweat) replay(capture(() => HH.gfx.draw(g, 'mt_sweat', L.sweat.x + ox, L.sweat.y + oy, 'an_sweat')), {});
}

// ---------- room drawing ----------
const motes = [];
for (let i = 0; i < 18; i++) motes.push({ x: (i * 97) % 256, y: (i * 53) % 176, p: i * 1.7 });
// Gather one room's drawables: its painted ground, room lights, things lying on the ground and the
// y-sorted list of trees, grass, entities and the hero. Each list item can be drawn as itself, as a
// cast shadow or as a reflection (Ultra), so it carries its ground line gy.
function collect(room, ox, oy, withEnts, hero) {
  const g = ground(room);
  const d = g.data, b = g.biome, U = HD.isUltra;
  const job = { g, d, b, room, ox, oy, pre: [], items: [] };
  const G = Gm(), p = G.player;
  const hx = hero ? hero.x + 8 : -999, hy = hero ? hero.y + 12 : -999;
  // a tree turns see-through over the hero, and over any foe it would hide (the foe's middle and feet)
  const seen = hero ? [[hx, hy]] : [];
  if (withEnts === true) for (const e of G.ents) if (e.isEnemy && !e.dead && !e.hidden) seen.push([e.x + (e.w || 16) / 2, e.y + (e.h || 16) - 4]);
  for (const l of d.lights || []) {
    const fl = l.flick ? 0.9 + 0.1 * Math.sin(HD.t * 13 + l.x) * Math.sin(HD.t * 7.3 + l.y) : 1;
    light(l.x + ox, l.y + oy, l.r * fl, l.c, l.k * fl);
  }
  if ((d.convs || []).length) job.pre.push(() => {
    for (const c of d.convs) {
      const ph = (HD.t * 1.25) % 1, a = Math.atan2(c.d[1], c.d[0]) + Math.PI / 2;
      for (let i = 0; i < 2; i++) { const o = (ph + i * 0.5) * 16 - 8; D('chev', c.x + ox + c.d[0] * o, c.y + oy + c.d[1] * o, { rot: a, a: 0.75 * Math.sin((ph + i * 0.5) * Math.PI) }); }
    }
  });
  if (b) job.pre.push(() => {
    const k = U ? 0.55 : 1;
    for (const t of d.trees) shadow(t.x + ox + (U ? 0 : 2), t.y + oy - 1, (U ? 22 : 30) * t.s, 0.7 * k);
    for (const t of d.bushes) shadow(t.x + ox + (U ? 0 : 1), t.y + oy - 1, U ? 14 : 18, 0.65 * k);
  });
  const L = job.items;
  const add = (y, f, o, cast, gy) => L.push({ y, gy: (gy === undefined ? y : gy) + oy, f, o, cast });
  if (b) {
    if (!(HD.off && HD.off.tufts)) for (const t of d.tufts) add(t.y, drawTuft, t, false);
    for (const t of d.trees) add(t.y, drawTree, t, true);
    for (const t of d.bushes) add(t.y, drawBush, t, true);
  }
  for (const f of d.flames || []) add(f.y + 2, drawFlame, f, false, f.y + 4);
  if (HH.towns) HH.towns.hdItems(room, ox, oy, add, HD.api); // town buildings, props and furniture
  if (withEnts) {
    // ladders, rafts and vault/cave extras lie on the ground under everyone (only in the current room;
    // a room scrolling in passes the foes already placed in it)
    const own = withEnts === true;
    const ex = own ? capture(() => { if (G.drawRoomExtras) G.drawRoomExtras(HH.gfx.ctx, 0); }) : [];
    if (ex.length) job.pre.push(() => replay(ex, {}));
    for (const e of own ? G.ents : withEnts) {
      if (e.dead && !(e instanceof HH.Effect)) continue;
      const f = hdKind(e);
      const foot = e.footY !== undefined ? e.footY : e.def && e.def.warden ? e.y + e.h - 2 : e.y + 14; // a warden's feet are lower than a 16px foe's
      const y = e.drawBelow ? -1000 : e.drawAbove ? 1000 + e.y : foot;
      const fa = own && HH.fog ? HH.fog.hdAlpha(e) : null; // a foe in the fog fades, and casts no shadow (90_fog.js)
      if (fa !== null && fa <= 0.02) continue;
      const cast = fa === null && !e.drawBelow && !e.hidden && !(e instanceof HH.Effect) && !(e.spawnT > 0);
      add(y, fa === null ? () => f(e, ox, oy) : () => { GL.alphaMul = fa; try { f(e, ox, oy); } finally { GL.alphaMul = 1; } }, null, cast, foot);
    }
  }
  if (hero && p.ride && HH.mounts) add(hero.y + 15.5, () => drawRidden(p, hero, ox, oy), null, true);
  else if (hero) add(hero.y + 15.5, () => heroDrawable(p) ? drawHero(p, hero.x, hero.y, ox, oy) : drawHeroFallback(p, ox, oy), null, !p.swimming);
  L.sort((a, c) => a.y - c.y);
  const tuftCol = b ? tint(P.bio(b).g2, 1.05) : null;
  function drawTuft(t) {
    let grow = 1;
    if (t.cut) { const k = (HD.t - t.cut) / 6; if (k < 0 || k > 1.6) t.cut = 0; else if (k < 1) return; else grow = k - 0.6; }
    const dx = t.x - hx, dy = t.y - hy;
    let lean = 0;
    if (dx * dx + dy * dy < 120) lean = clamp(dx, -8, 8) * 0.09;
    D('tuftg' + t.v, t.x + ox, t.y + oy, { sway: 1.1, rot: lean, sx: t.s, sy: t.s * grow * (lean ? 0.85 : 1), r: tuftCol.r, g: tuftCol.g, b: tuftCol.b });
  }
  function drawTree(t) {
    D('trunk_' + b, t.x + ox, t.y + oy, { sx: t.s, sy: t.s });
    const near = !GL.mode && seen.some(([x, y]) => Math.abs(x - t.x) < 15 && y < t.y && y > t.y - 34);
    D('tree_' + b + t.v, t.x + ox, t.y + oy - 5, { sx: t.s, sy: t.s, sway: 0.55, a: near ? 0.5 : 1 });
  }
  function drawBush(t) { D('bush_' + b + t.v, t.x + ox, t.y + oy, { sx: t.s, sy: t.s, sway: 0.35 }); }
  function drawFlame(f) {
    const x = f.x + ox, y = f.y + oy, s = f.s;
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(HD.t * (9 + i * 3) + f.x * 0.3 + i) * 0.12;
      D('flame', x + w * 3, y, { sx: s * (1 - i * 0.25) * (1 + w), sy: s * (1 - i * 0.2) * (1 - w * 0.6), rot: w * 0.8, add: i > 0 ? 1 : 0, a: i ? 0.6 : 1 });
    }
    D('glow', x, y - 4 * s, { add: 1, sx: 0.7 * s, sy: 0.7 * s, r: 1, g: 0.6, b: 0.25, a: 0.45 });
  }
  return job;
}
const SKY = { volcano: [0.75, 0.45, 0.35], graveyard: [0.5, 0.55, 0.62], swamp: [0.5, 0.6, 0.55], summit: [0.8, 0.88, 0.95], desert: [0.75, 0.85, 0.95] };
function drawJobs(jobs, heroLight) {
  const U = HD.isUltra;
  const OFF = HD.off || {};
  const water = U && !OFF.refl && jobs.some(j => j.g.hasWater);
  if (water) {
    GL.reflBegin();
    for (const j of jobs) for (const it of j.items) if (it.cast !== false || it.f.name === 'drawFlame') { GL.mode = { k: 'rf', gy: it.gy, t: [0.78, 0.86, 0.98], a: 0.95 }; it.f(it.o); }
    GL.reflEnd();
  }
  for (const j of jobs) {
    const room = j.room, near = [];
    const norm = OFF.bump ? null : j.g.norm;
    if (U && norm) {
      for (const l of lights) if (l.x > j.ox - 40 && l.x < j.ox + 296 && l.y > j.oy - 40 && l.y < j.oy + 216) near.push(l);
      if (heroLight) near.push(heroLight);
      near.sort((a, c) => c.k * c.r - a.k * a.r);
    }
    GL.terrainQuad(j.g.tex, j.g.mask, j.ox, j.oy, [(room.sx || room.rx || 0) * 256, (room.sy || room.ry || 0) * 176], j.g.water, room.kind === 'ow',
      U ? { ultra: 1, refl: water, sky: SKY[j.b] || [0.62, 0.8, 0.95], norm, lights: near.length ? near : null } : null);
  }
  for (const j of jobs) for (const f of j.pre) f();
  if (U && HH.hdfx) HH.hdfx.place(jobs.map(j => [j.room, [j.ox, j.oy]]));
  if (U && HH.hdfx && !OFF.fx) HH.hdfx.drawGround(D);
  if (U && jobs.some(j => j.b) && !OFF.shadow) {
    GL.shadowBegin();
    for (const j of jobs) for (const it of j.items) if (it.cast) { GL.mode = { k: 'sh', gy: it.gy, sx: 0.62, sy: 0.36, a: 0.62 }; it.f(it.o); }
    GL.shadowEnd([0.52, 0.58, 0.74]);
  }
  for (const j of jobs) for (const it of j.items) it.f(it.o);
}
function drawHeroFallback(p, ox, oy) {
  const cap = memo(p, () => capture(() => { p.draw(HH.gfx.ctx, ox, oy); p.drawSword(HH.gfx.ctx, ox, oy); }));
  replay(cap, { shadow: !p.swimming, basePal: p.pal || 'hero' });
}

// ---------- frame ----------
HD.use = function () {
  const G = Gm();
  return G && G.room && HD.wanted();
};
const capMemo = new Map();
function memo(key, fn) { let c = capMemo.get(key); if (!c) { c = fn(); capMemo.set(key, c); } return c; }
HD.frame = function () {
  const G = Gm(), ctx = HH.gfx.ctx, hyy = HH.hudH, p = G.player, s = G.scroll;
  // animation time follows the game's frames, not the wall clock, so GAME SPEED slows every
  // moving thing on screen alike (down to a couple of frames a second, for checking the drawing)
  const now = HH.frame / 60;
  HD.dt = HD.tAbs !== undefined ? Math.min(0.05, Math.max(0, now - HD.tAbs)) : 1 / 60;
  HD.tAbs = now;
  HD.t = now % 3600;
  HD.drawn = true;
  HD.isUltra = HD.ultra();
  HD.show(true);
  lights = []; deferred.length = 0; capMemo.clear(); GL.mode = null;
  let shx = 0;
  if (G.shake > 0) { G.shake--; shx = G.shake & 2 ? 1 : -1; }
  if (!HD.gearPainted) { HD.gearPainted = true; paintGear(); }
  syncAtlas();
  const FX = HD.isUltra && HH.hdfx;
  // paint every Ultra model and particle sprite up front, outside the render passes, in one upload
  if (HD.isUltra) {
    if (!HD.prepped) { HD.prepped = true; if (HH.hdfx) HH.hdfx.prepare(HD.api); if (HH.hdmodels) jobs.push({ gen: HH.hdmodels.prepareGen(HD.api) }); }
    if (HH.hdmodels) {
      // entering a vault paints its whole cast at once, while the screen is dark, so no room inside shows a bubble
      if (G.vault !== HD.lastVault) { HD.lastVault = G.vault; if (G.vault) { HH.hdmodels.preloadVault(G.vault.def); HH.hdmodels.drain(HD.api); } }
      HH.hdmodels.ensure(G.ents, HD.api);
    }
  }
  runJobs(4);
  syncAtlas();
  if (FX) FX.frame(G, HD); else HH.hdfx && HH.hdfx.neutral(GL);
  GL.begin(HD.t);
  let amb = null, hl = null, cam = [0, 0];
  const pa = ctx.globalAlpha;
  const roomAt = (r) => [(r.sx || r.rx || 0) * 256, (r.sy || r.ry || 0) * 176];
  if (s) {
    const k = s.t / s.dur;
    const px = Math.round(k * (s.dx ? 256 : 0)) * s.dx, py = Math.round(k * (s.dy ? 176 : 0)) * s.dy;
    const hero = { x: s.ox + (s.nx - s.ox) * k, y: s.oy + (s.ny - s.oy) * k };
    const jobs = [collect(s.from, -px, -py, false, null), collect(s.to, -px + s.dx * 256, -py + s.dy * 176, s.to.preEnts || false, null)];
    const r0 = roomAt(s.from); cam = [r0[0] + px, r0[1] + py];
    if (heroDrawable(p)) jobs[1].items.push({ y: 1e6, gy: hero.y + 15.5, f: () => drawHero(p, hero.x, hero.y, 0, 0), cast: true });
    const a0 = jobs[0].d.ambient, a1 = jobs[1].d.ambient;
    amb = a1 || a0;
    if (amb && !(jobs[0].d.day || jobs[1].d.day)) hl = { x: hero.x + 8, y: hero.y + 8, r: 64, c: [1, 0.92, 0.8], k: 0.55 };
    drawJobs(jobs, hl);
    if (FX) FX.drawAir(D, light);
  } else {
    const job = collect(G.room, shx, 0, true, p);
    cam = roomAt(G.room);
    amb = job.d.ambient;
    if (amb && !job.d.day) hl = { x: p.x + 8 + shx, y: p.y + 8, r: 64, c: [1, 0.92, 0.8], k: 0.55 };
    if (G.isDark && G.isDark()) {
      const fl = 0.92 + 0.08 * Math.sin(HD.t * 11) * Math.sin(HD.t * 6.7);
      if (!G.isLit()) { amb = [0.04, 0.04, 0.08]; hl = { x: p.x + 8 + shx, y: p.y + 8, r: 40, c: [0.85, 0.85, 1], k: 0.95 }; }
      else if (G.s.items.lantern) { amb = [0.16, 0.15, 0.2]; hl = { x: p.x + 8 + shx, y: p.y + 6, r: 92 * fl, c: [1, 0.82, 0.55], k: 1.05 * fl }; }
      // a foe that gives light (the Lampwing)
      for (const e of G.ents) if (e.lightR && !e.dead && !e.hidden && !(e.spawnT > 0)) lights.push({ x: e.cx() + shx, y: e.cy(), r: e.lightR * (0.94 + 0.06 * Math.sin(e.t * 0.3)), c: [1, 0.74, 0.42], k: 1.15 });
    }
    drawJobs([job], hl);
    drawTrail(p, shx, 0);
    drawSwordFor(p, shx, 0, 'front');
    if (p.state === 'spin') drawSpin(p, shx, 0);
    else if (p.state === 'charge' && p.timer >= 8) { // the blade gathers light while the whirl charges; brighter once ready
      const full = p.timer >= 40, k = Math.min(1, p.timer / 40), pul = full ? 0.75 + 0.25 * Math.sin(HD.t * 18) : k;
      const [ddx, ddy] = HH.DIRS[p.dir];
      D('glow', p.x + 8 + ddx * 12 + shx, p.y + 9 + ddy * 12, { add: 1, sx: 0.6 + pul * 0.6, sy: 0.6 + pul * 0.6, r: 0.6, g: 1, b: 0.9, a: 0.8 * pul });
    }
    if (FX) FX.drawAir(D, light);
    if (G.dying > 40) {
      D('white', 0, 0, { sx: 64, sy: 44, r: 0.35, g: 0.05, b: 0.1, a: Math.min(0.8, (G.dying - 40) / 60) });
      drawHero(p, p.x, p.y, shx, 0);
    }
    prebake();
  }
  if (hl) lights.push(hl);
  ctx.globalAlpha = pa;
  // floating motes: pollen outdoors, dust indoors (Ultra has its own weather)
  const out = !amb;
  if (!FX) for (const m of motes) {
    // in world space, so they travel with the ground when the screen scrolls
    const x = (((m.x + HD.t * (out ? 6 : 2) + Math.sin(HD.t * 0.7 + m.p) * 8 - cam[0]) % 256) + 256) % 256, y = (((m.y + Math.sin(HD.t * 0.5 + m.p) * 6 - cam[1]) % 176) + 176) % 176;
    D('glow', x, y, { add: 1, sx: 0.08, sy: 0.08, a: (out ? 0.35 : 0.15) + 0.2 * Math.sin(HD.t * 2 + m.p), r: 1, g: 0.95, b: 0.75 });
  }
  const pq = drawPortrait();
  if (amb) {
    GL.lightBegin(amb[0], amb[1], amb[2]);
    for (const l of lights) D('glow', l.x, l.y, { add: 1, sx: l.r / 16, sy: l.r / 16, r: l.c[0] * l.k * 0.5, g: l.c[1] * l.k * 0.5, b: l.c[2] * l.k * 0.5 });
    // the portrait box is lit exactly 1x, whatever the room's darkness
    if (pq) D('white', pq.x, pq.y, { add: 1, sx: pq.w / 4, sy: pq.h / 4, r: Math.max(0, (1 - amb[0]) / 2), g: Math.max(0, (1 - amb[1]) / 2), b: Math.max(0, (1 - amb[2]) / 2) });
    GL.lightEnd();
  }
  GL.end();
  // 2D layer: clear the play area so the WebGL scene shows, then draw what WebGL does not
  // the HUD and message bar are redrawn only when what they show changes
  const play = HH.stateName === 'play';
  const hk = hyy > 0 && play ? hudKey(G) : null, mk = play ? msgKey(G) : null;
  const hudSame = hk !== null && hk === HD.hudKey;
  ctx.save();
  if (shx) ctx.translate(shx, 0);
  ctx.clearRect(-2, hudSame ? hyy : 0, 260, hudSame ? 176 : hyy + 176);
  ctx.beginPath(); ctx.rect(0, hyy, 256, 176); ctx.clip();
  for (const r of deferred) {
    ctx.globalAlpha = r.a === undefined ? 1 : r.a;
    if (r.k === 't') HH.gfx.text(ctx, r.str, r.x, r.y + hyy, r.col);
    else if (r.k === 'r') HH.gfx.fillRect(ctx, r.x, r.y + hyy, r.w, r.h, r.col);
  }
  ctx.globalAlpha = 1;
  if (G.drawOverlay) G.drawOverlay(ctx, hyy);
  if (G.transition) G.drawTransition(ctx, hyy);
  ctx.restore();
  if (hyy > 0) { if (!hudSame) { G.drawHud(ctx, 0); HD.hudKey = hk; } } else G.drawCompactHud(ctx);
  if (hyy === 0 || mk === null || mk !== HD.msgKey) { G.drawMsg(ctx, hyy); HD.msgKey = mk; }
  if (HH.debug) { G.drawDebug(ctx, hyy); HD.hudKey = null; }
};
// Field Notes portrait: the book asks for a beast in a box of the play area, drawn the way play draws it
// (Modern's painted sprites and special drawings, Ultra's models). The book clears that box on its 2D layer.
HD.portrait = null; // { type, x, y, w, h }, set by the book each frame before the scene is drawn
HD.portraitDrawn = false;
const portraitEnts = new Map();
function drawPortrait() {
  const q = HD.portrait; HD.portrait = null; HD.portraitDrawn = false;
  if (!q) return null;
  let e = portraitEnts.get(q.type);
  if (e === undefined) {
    e = null;
    try { e = new HH.Enemy(q.type, 0, 0, 0); } catch (err) { e = null; }
    portraitEnts.set(q.type, e);
  }
  if (!e) return null;
  e.t = (e.t + 1) % 100000; e.spawnT = 0; e.stun = 0; e.inv = 0; e.hidden = false; e.dir = 'down'; e.kb = null;
  if (e.type === 'gast') e.seen = 2; // an unseen boss is shown as if struck
  e.x = q.x + ((q.w - e.w) >> 1); e.y = q.y + ((q.h - e.h) >> 1);
  if (e.posePortrait) e.posePortrait(q); // a beast drawn from more than its box (the wyrm's chain)
  const HM = HD.isUltra && HH.hdmodels;
  if (HM && HM.draw[e.type] && !HM.ready(e.type, e.pal)) { HM.want(e.type, e.pal); HM.drain(HD.api); }
  const c = P.hex(HH.gfx.col('k'));
  D('white', q.x, q.y, { sx: q.w / 4, sy: q.h / 4, r: c[0] / 255, g: c[1] / 255, b: c[2] / 255 });
  try { hdKind(e)(e, 0, 0); } catch (err) { return null; }
  HD.portraitDrawn = true;
  return q;
}
function hudKey(G) {
  const s = G.s, v = G.vault;
  let vis = 0; for (const k in s.visited) vis++;
  return [s.shells, s.bombs, G.keyCount ? G.keyCount() : 0, s.bSel, s.items.sword, s.hp, s.maxHp, vis, G.sx, G.sy, G.area, v ? v.n : '',
    G.area === 'ow' ? (HH.frame >> 4) & 1 : v ? (HH.frame >> 3) & 3 : 0, G.areaLabel ? G.areaLabel() : '', s.flags && v ? (s.flags['map:' + v.n] ? 1 : 0) + (s.flags['comp:' + v.n] || s.flags['compass:' + v.n] ? 2 : 0) : 0,
    G.healing > 0 ? HH.frame : 0, s.arrows, s.arrowEl, s.ammo ? JSON.stringify(s.ammo) : '', HH.gfx.colors.r2, HD.isUltra ? 'U' + (s.hp <= 16 ? HH.frame >> 2 : '') : '', G.hudExtra ? G.hudExtra() : ''].join('|');
}
function msgKey(G) {
  const m = G.msg;
  if (!m) return 'none';
  return m.lines.join('/') + '|' + m.n + '|' + (m.wait ? (HH.frame >> 4) & 1 : 0);
}

// ---------- hooks ----------
if (HH.game) {
  const render0 = HH.game.render;
  HH.game.render = function () {
    if (HD.use()) {
      try { HD.frame(); return; } catch (e) {
        HH.gfx.capture = null;
        console.error('modern renderer failed, using classic:', e);
        HD.ok = false; HD.show(false); HH.gfx.layout();
      }
    }
    render0.apply(this, arguments);
  };
}
const top0 = HH.render;
HH.render = function () {
  HD.drawn = false;
  top0.apply(this, arguments);
  if (!HD.drawn) { HD.show(false); HD.hudKey = null; HD.msgKey = null; }
};
// ---------- painting everything up front ----------
// The art is all made on the device, by code in this file: nothing is ever fetched. Most of it is
// painted the first time it is needed; this paints the rest before play starts (on the title screen,
// under a progress bar), so no foe, guardian or biome makes the game pause to paint it later: the
// hero's gear, every biome's trees and bushes, and in Ultra the particle sprites, every enemy and
// guardian model in every colour, and the recorded instruments unpacked.
HD.prepFor = null; HD.prepInfo = { done: 0, total: 0 };
let prepGen = null;
function prepSteps() {
  const steps = [() => { if (!HD.gearPainted) { HD.gearPainted = true; paintGear(); } }];
  for (const b of Object.keys(P.BIOMES)) steps.push(() => P.flora(b));
  // every townsperson, and the cave people in each robe colour
  if (HH.hdfolk) { const FK = HH.hdfolk; for (const pal of ['npc', 'gray', 'green', 'blue', 'brown', 'gold', 'orange', 'purple', 'red', 'teal', 'white']) FK.kindFor({ spr: 'hermit', pal }); for (const k of Object.keys(FK.KINDS)) steps.push(() => { FK.paint(k); syncAtlas(); }); }
  if (HD.ultra()) {
    steps.push(() => { if (!HD.prepped) { HD.prepped = true; if (HH.hdfx) HH.hdfx.prepare(HD.api); } });
    const M = HH.hdmodels;
    if (M) for (const [t, d] of Object.entries(HH.ENEMIES || {})) for (const pal of d.pal || []) steps.push(() => { if (!M.ready(t, pal)) { M.want(t, pal); M.drain(HD.api); } });
    if (HH.audio && HH.audio.samplesReady) for (let i = 0; i < 40; i++) steps.push(() => HH.audio.samplesReady());
  }
  return steps;
}
// advance for up to ms milliseconds; true once everything for the current graphics mode is painted
HD.prepStep = function (ms) {
  if (!HD.wanted()) return true;
  const mode = HH.options.gfx;
  if (HD.prepFor === mode) return true;
  if (!prepGen || prepGen.mode !== mode) {
    const steps = prepSteps();
    HD.prepInfo = { done: 0, total: steps.length };
    prepGen = { mode, steps, i: 0 };
  }
  const t0 = performance.now();
  while (prepGen.i < prepGen.steps.length && performance.now() - t0 < ms) {
    try { prepGen.steps[prepGen.i](); } catch (err) { console.warn('prepaint step failed:', err); }
    prepGen.i++; HD.prepInfo.done = prepGen.i;
  }
  syncAtlas();
  if (prepGen.i >= prepGen.steps.length) { HD.prepFor = mode; prepGen = null; return true; }
  return false;
};
HD.api = { D, shadow, light, stars, TAU, clamp, tint, GL, P, sync: syncAtlas, generic: (e, ox, oy) => drawGeneric(e, ox, oy), get t() { return HD.t; }, get mode() { return GL.mode; } };
HD.roomData = () => { const G = Gm(), c = G && G.room && cache.get(roomKey(G.room)); return c && c.data; };
// G cycles classic > modern > ultra > blocky on a keyboard; ?gfx=classic|modern|ultra|blocky in the URL picks one
if (HH.hasDOM) {
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyG' || e.repeat || HH.dialogOpen) return;
    HH.options.gfx = { classic: 'modern', modern: 'ultra', ultra: 'blocky', blocky: 'classic' }[HH.options.gfx] || 'modern';
    if (HH.saveOptions) HH.saveOptions();
    HH.gfx.layout();
  });
}
HD.applyQuery = function () {
  try {
    const Q = new URLSearchParams(location.search), q = Q.get('gfx');
    if (q === 'classic' || q === 'modern' || q === 'ultra' || q === 'blocky') HH.options.gfx = q;
    // ?hdoff=bump,shadow,... switches Modern/Ultra passes off; ?gpuinfo shows the GPU and a box to switch them live
    HD.off = GL.off;
    for (const k of (Q.get('hdoff') || '').split(',')) if (k) HD.off[k] = true;
    if (Q.has('gpuinfo') && !HD.panelOn) { HD.panelOn = true; if (document.readyState === 'complete') setTimeout(HD.gpuPanel, 0); else addEventListener('load', () => HD.gpuPanel()); }
  } catch (e) { /* no location */ }
};
// A panel for finding a drawing fault on one device (a TV console, a phone): what the GPU is, and a
// checkbox per Modern/Ultra pass to turn it off while watching the screen. Only with ?gpuinfo.
HD.GPU_PASSES = [['bump', 'wall relief (Ultra)'], ['light', 'light map'], ['bloom', 'bloom'], ['shadow', 'shadows (Ultra)'], ['refl', 'reflections (Ultra)'], ['fx', 'ground effects (Ultra)'], ['tufts', 'grass tufts'], ['terrain', 'floor shader'], ['post', 'final colour pass'], ['sprites', 'all sprites'], ['layer2d', '2D layer (HUD)']];
HD.paints = new Map();
HD.gpuInfo = function () {
  const gl = GL.gl || document.createElement('canvas').getContext('webgl');
  if (!gl) return ['no WebGL'];
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'), hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  return [
    'GPU: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
    'max texture ' + gl.getParameter(gl.MAX_TEXTURE_SIZE) + ', highp ' + (hp && hp.precision > 0 ? 'yes' : 'NO') + ', min/max blend ' + (gl.getExtension('EXT_blend_minmax') ? 'yes' : 'NO'),
    'scene ' + (GL.w || '?') + 'x' + (GL.h || '?') + ', screen ' + innerWidth + 'x' + innerHeight + ' @' + (devicePixelRatio || 1),
    'room pictures with holes ' + HD.holeLog.found + ', repainted whole ' + HD.holeLog.repainted + ', filled ' + HD.holeLog.filled + ', canvas ' + (P.gpuCanvas ? 'gpu' : 'memory'),
  ];
};
HD.gpuPanel = function () {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:6px;bottom:6px;z-index:99;background:rgba(0,0,0,0.8);color:#fff;font:14px sans-serif;padding:8px 10px;border-radius:6px;max-width:46vw;user-select:none';
  // collapse: the panel folds down to this one button, out of the way of the picture
  const fold = document.createElement('button');
  fold.style.cssText = 'display:block;margin:0 0 4px auto;font:14px sans-serif;padding:4px 10px;cursor:pointer;background:#666;color:#fff';
  const body = document.createElement('div');
  let folded = false;
  const showFold = () => { fold.textContent = folded ? 'GPU panel \u25B2' : 'collapse \u25BC'; body.style.display = folded ? 'none' : ''; box.style.padding = folded ? '2px' : '8px 10px'; };
  fold.onclick = (e) => { e.stopPropagation(); folded = !folded; showFold(); fold.blur(); };
  box.appendChild(fold); box.appendChild(body);
  const info = document.createElement('div'); body.appendChild(info);
  for (const [k, name] of HD.GPU_PASSES) {
    const b = document.createElement('button');
    b.style.cssText = 'display:block;margin:4px 0;font:14px sans-serif;padding:4px 8px;cursor:pointer;min-width:220px;text-align:left';
    const show = () => { b.textContent = (HD.off[k] ? 'OFF  ' : 'on   ') + name; b.style.background = HD.off[k] ? '#c44' : '#4a4'; };
    b.onclick = (e) => { e.stopPropagation(); HD.off[k] = !HD.off[k]; show(); b.blur(); if (k === 'layer2d') { const s = document.getElementById('screen'); if (s) s.style.visibility = HD.off[k] ? 'hidden' : ''; } };
    show(); body.appendChild(b);
  }
  // the room as painted, before the GPU sees it: if the fault shows here too, it is in the painting
  const pv = document.createElement('button'); pv.style.cssText = 'display:block;margin:8px 0 2px;font:14px sans-serif;padding:4px 8px;cursor:pointer;min-width:220px;text-align:left;background:#48c';
  pv.textContent = 'show room picture'; body.appendChild(pv);
  let shown = null;
  pv.onclick = (e) => {
    e.stopPropagation(); pv.blur();
    if (shown) { shown.remove(); shown = null; pv.textContent = 'show room picture'; return; }
    const G = Gm(), c = G && G.room ? HD.paints.get(roomKey(G.room)) : null;
    if (!c) { pv.textContent = 'no picture (walk out and back in)'; return; }
    shown = document.createElement('canvas'); shown.width = c.width; shown.height = c.height; shown.getContext('2d').drawImage(c, 0, 0);
    shown.style.cssText = 'position:fixed;left:6px;top:6px;z-index:98;width:60vw;border:2px solid #fff;background:#f0f';
    document.body.appendChild(shown); pv.textContent = 'hide room picture';
  };
  showFold();
  document.body.appendChild(box);
  const tick = () => { info.innerHTML = HD.gpuInfo().map(s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join('<br>'); };
  tick(); setInterval(tick, 2000);
};
if (HH.loadOptions) { const lo = HH.loadOptions; HH.loadOptions = function () { const r = lo.apply(this, arguments); if (HH.hasDOM) HD.applyQuery(); return r; }; }
})(globalThis.HH = globalThis.HH || {});
