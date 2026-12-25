// Ultra renderer: particles and weather. Each overworld biome gets its own air (butterflies and
// petals, falling leaves, drizzle and fog, snow, embers and ash, heat haze, fireflies), and play
// throws off small effects: sparks and chips on hits, a burst when an enemy falls, footstep dust,
// grass clippings from sword swings, leaves and rubble when a bush or wall breaks.
// Purely visual and never part of world generation, so Math.random is fine here.
(function (HH) {
'use strict';
const FX = HH.hdfx = {};
const TAU = Math.PI * 2;
const rnd = Math.random;
// Every screen keeps its own air: its weather particles, butterflies and fireflies live in that
// screen's coordinates and are drawn at its offset, so while screens scroll each keeps its own.
let parts = [], bugs = [], flies = [];
const MAX = 420;
const sets = new Map(); // room -> { biome, w, parts, bugs, flies, flash, nextBolt }
let offs = null;        // room -> [ox, oy] for this frame's drawing
let painted = false;

function paint(api) {
  if (painted) return;
  painted = true;
  const P = api.P, { ell, orb } = P.h;
  P.add('fx_leaf', 6, 4, 3, 2, (g) => {
    g.beginPath(); g.moveTo(0.3, 2); g.quadraticCurveTo(3, -0.4, 5.7, 2); g.quadraticCurveTo(3, 4.4, 0.3, 2); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 4); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#9a9a9a'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(80,80,80,0.6)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(0.6, 2); g.lineTo(5.4, 2); g.stroke();
  });
  P.add('fx_ring', 12, 6, 6, 3, (g) => { g.strokeStyle = '#ffffff'; g.lineWidth = 0.55; g.beginPath(); g.ellipse(6, 3, 5.4, 2.5, 0, 0, TAU); g.stroke(); });
  P.add('fx_chip', 4, 4, 2, 2, (g) => { g.beginPath(); g.moveTo(0.4, 1.4); g.lineTo(2.6, 0.3); g.lineTo(3.7, 2.4); g.lineTo(1.6, 3.7); g.closePath(); const gr = g.createLinearGradient(0, 0, 4, 4); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#808080'); g.fillStyle = gr; g.fill(); });
  P.add('fx_wing', 6, 6, 0.4, 3, (g) => {
    g.beginPath(); g.moveTo(0.4, 3); g.bezierCurveTo(2, -0.6, 6.2, 0, 5.4, 2.6); g.bezierCurveTo(5.8, 4.6, 2.6, 6.4, 0.4, 3); g.closePath();
    const gr = g.createRadialGradient(1, 3, 0.2, 2, 3, 5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#bcbcbc'); g.fillStyle = gr; g.fill();
    ell(g, 3.6, 2.2, 0.7, 0.6, 'rgba(40,30,30,0.55)');
  });
  P.add('fx_flake', 4, 4, 2, 2, (g) => orb(g, 2, 2, 1.4, 1.4, '#ffffff', { hi: 0.3, lo: 0.15 }));
  api.sync();
}

FX.prepare = paint;
// spawn one particle. o: x, y, z, vx, vy, vz, life (s), spr, s, rot, vr, c:[r,g,b], a, add, g (gravity), drag, layer, flut, land
function spawn(o) {
  if (parts.length >= MAX) parts.shift();
  o.t = 0; o.z = o.z || 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.vz = o.vz || 0; o.rot = o.rot || 0; o.vr = o.vr || 0;
  o.s = o.s || 1; o.a = o.a === undefined ? 1 : o.a; o.c = o.c || [1, 1, 1];
  parts.push(o);
  return o;
}
FX.spawn = spawn;
const hexc = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const palMain = (pal) => { const p = HH.gfx.PAL[pal]; return p ? hexc(HH.gfx.col(p[2])) : [1, 1, 1]; };

// ---------- weather per place ----------
const W = {
  meadow:    { gust: 0.6, shaft: 0.55, grade: [1.03, 1.01, 0.96], bugs: 3, petals: 1, pollen: 1 },
  forest:    { gust: 0.35, shaft: 0.95, grade: [0.97, 1.02, 0.95], leaves: 1.4, pollen: 0.5 },
  highland:  { gust: 1.0, shaft: 0.4, grade: [1.02, 1.0, 0.97], leaves: 0.8, petals: 0.5 },
  graveyard: { gust: 0.3, fog: 0.42, grade: [0.84, 0.88, 0.98], rain: 1.2, lightning: 1 },
  lake:      { gust: 0.4, shaft: 0.5, fog: 0.1, grade: [0.99, 1.01, 1.03], bugs: 2, pollen: 0.6 },
  desert:    { gust: 0.5, shaft: 0.3, haze: 1, grade: [1.06, 1.0, 0.9], sand: 1 },
  volcano:   { gust: 0.2, haze: 0.7, grade: [1.08, 0.94, 0.86], embers: 1.4, ash: 1 },
  summit:    { gust: 0.8, shaft: 0.2, grade: [0.95, 0.99, 1.07], snow: 2 },
  swamp:     { gust: 0.2, fog: 0.3, grade: [0.9, 0.98, 0.9], flies: 7, rain: 0.35 },
  indoor:    { gust: 0, grade: [1, 1, 1], dust: 1 },
};
const use = (S) => { parts = S.parts; bugs = S.bugs; flies = S.flies; };
const biomeOf = (room) => room.kind === 'ow' ? ((room.screen && room.screen.biome) || 'meadow') : 'indoor';
function setFor(room, t) {
  let S = sets.get(room);
  if (S) return S;
  const biome = biomeOf(room);
  S = { room, biome, w: W[biome] || W.meadow, parts: [], bugs: [], flies: [], flash: 0, nextBolt: 0 };
  sets.set(room, S);
  // a screen scrolled into is already mid-weather: run its air for a moment first
  use(S);
  for (let i = 0; i < 90; i++) { ambient(S.w, S.biome, 1, t - (90 - i) / 60); update(1 / 60, t - (90 - i) / 60, S.w); }
  return S;
}
FX.neutral = function (GL) {
  const f = GL.fx; if (!f) return;
  f.gust = 0; f.shaft = 0; f.fog = 0; f.haze = 0; f.grain = 0; f.flash = 0; f.grade = [1, 1, 1]; f.scroll = null; f.b = null;
};
const gustAt = (x, y, t, k) => Math.pow(0.5 + 0.5 * Math.sin(x * 0.021 + y * 0.012 - t * 1.25), 6) * k;

const postOf = (S) => { const w = S.w; return { shaft: w.shaft || 0, fog: Math.min(0.85, (w.fog || 0) + (HH.fog && S.room && S.room.kind === 'ow' ? HH.fog.ultraExtra(S.biome) : 0)), haze: w.haze || 0, grade: w.grade.slice(), flash: S.flash }; };
FX.frame = function (G, HD) {
  const api = HD.api, GL = api.GL, t = HD.t, dt = HD.dt, k = dt * 60;
  paint(api);
  const sc = G.scroll, rooms = sc ? [sc.from, sc.to] : [G.room];
  for (const room of [...sets.keys()]) if (!rooms.includes(room)) sets.delete(room);
  const live = rooms.map(room => setFor(room, t));
  // lightning: a rare double flash, in the screens that have it
  for (const S of live) {
    if (S.w.lightning) {
      if (!S.nextBolt) S.nextBolt = t + 6 + rnd() * 10;
      if (t > S.nextBolt) { S.flash = 0.55; S.nextBolt = t + 9 + rnd() * 14; setTimeout(() => { S.flash = 0.4; }, 140); }
    }
    S.flash = Math.max(0, S.flash - dt * 2.2);
  }
  // post settings: each screen's own, split along the scroll seam (see the final shader)
  const f = GL.fx, A = postOf(live[0]);
  f.shaft = A.shaft; f.fog = A.fog; f.haze = A.haze; f.grade = A.grade; f.flash = A.flash;
  const lw = live[live.length - 1], X = HH.weather && HH.weather.fx ? HH.weather.fx(lw.biome) : null;
  f.gust = (X && X.gust) || lw.w.gust || 0;
  f.grain = 0.018; f.drift = [t * 0.012, t * 0.004];
  if (sc) {
    const q = sc.t / sc.dur;
    f.scroll = { p: [Math.round(q * (sc.dx ? 256 : 0)) * sc.dx, Math.round(q * (sc.dy ? 176 : 0)) * sc.dy], d: [sc.dx, sc.dy] };
    f.b = postOf(live[1]);
  } else { f.scroll = null; f.b = null; }
  const playing = HH.stateName === 'play';
  for (const S of live) {
    use(S);
    if (playing) ambient(S.w, S.biome, k, t);
    update(dt, t, S.w);
  }
  // play effects (hits, footsteps, flames) belong to the current screen
  use(setFor(G.room, t));
  if (playing && !sc) {
    const rd = HD.roomData && HD.roomData();
    if (rd && rd.flames) for (const fl of rd.flames) if (rnd() < 0.05 * k) spawn({ kind: 'ember', x: fl.x + (rnd() - 0.5) * 3, y: fl.y - 6 * fl.s, z: 0, vx: (rnd() - 0.5) * 0.2, vy: -0.35 - rnd() * 0.3, life: 1.6, spr: 'glow', s: 0.06, c: [1, 0.6, 0.25], a: 1, add: 1, layer: 'a', twinkle: 1 });
    events(G, HD, rd);
  }
};
// the place's own weather: one frame's worth of new particles (k = frames)
function ambient(w0, biome, k, t) {
  // the weather in play (89_weather.js) sets how much falls: rain, sand, snow and embers swell in a storm
  const X = HH.weather && HH.weather.fx ? HH.weather.fx(biome) : null, w = X ? Object.assign({}, w0, X) : w0;
  const gx = (x, y) => gustAt(x, y, t, w.gust || 0);
  if (w.rain && rnd() < w.rain * 1.6 * k) for (let i = 0; i < 2; i++) spawn({ kind: 'rain', x: rnd() * 300 - 30, y: rnd() * 176, z: 120 + rnd() * 40, vx: 0.9, vz: -7, life: 3, a: 0.4, layer: 'a', land: 'splash' });
  if (w.snow && rnd() < w.snow * 0.35 * k) spawn({ kind: 'snow', x: rnd() * 280 - 10, y: rnd() * 176, z: 90 + rnd() * 50, vx: 0.15, vz: -0.35 - rnd() * 0.2, life: 9, spr: 'fx_flake', s: 0.5 + rnd() * 0.6, a: 0.9, layer: 'a', flut: 1, land: 'melt' });
  if (w.leaves && rnd() < w.leaves * 0.05 * k * (0.4 + gx(0, 80) * 2)) {
    const B = HH.hdpaint.bio(biome), cs = [B.leaf2, B.leaf, '#d8a040', '#c86a30'];
    spawn({ kind: 'leaf', x: -8 + rnd() * 120, y: rnd() * 150, z: 40 + rnd() * 40, vx: 0.4 + rnd() * 0.3, vz: -0.18, life: 12, spr: 'fx_leaf', s: 0.7 + rnd() * 0.4, rot: rnd() * TAU, vr: (rnd() - 0.5) * 0.12, c: hexc(cs[(rnd() * cs.length) | 0]), layer: 'a', flut: 1, land: 'rest' });
  }
  if (w.petals && rnd() < w.petals * 0.035 * k * (0.3 + gx(0, 80) * 3)) {
    const cs = HH.hdpaint.bio(biome).flower;
    spawn({ kind: 'leaf', x: -8 + rnd() * 60, y: rnd() * 170, z: 10 + rnd() * 30, vx: 0.7 + rnd() * 0.4, vz: -0.05, life: 9, spr: 'fx_leaf', s: 0.45, rot: rnd() * TAU, vr: (rnd() - 0.5) * 0.2, c: hexc(cs[(rnd() * cs.length) | 0]), layer: 'a', flut: 1, land: 'rest' });
  }
  if (w.pollen && rnd() < w.pollen * 0.08 * k) spawn({ kind: 'mote', x: rnd() * 256, y: rnd() * 176, z: 4 + rnd() * 20, vx: 0.12, vy: -0.03, life: 5, spr: 'glow', s: 0.07, c: [1, 0.95, 0.7], a: 0.6, add: 1, layer: 'a', twinkle: 1 });
  if (w.embers && rnd() < w.embers * 0.25 * k) spawn({ kind: 'ember', x: rnd() * 256, y: 176 + 4, z: 0, vx: (rnd() - 0.3) * 0.3, vy: -0.5 - rnd() * 0.6, life: 4, spr: 'glow', s: 0.1 + rnd() * 0.08, c: [1, 0.55, 0.2], a: 1, add: 1, layer: 'a', twinkle: 1 });
  if (w.ash && rnd() < w.ash * 0.12 * k) spawn({ kind: 'snow', x: rnd() * 280 - 10, y: rnd() * 176, z: 80, vx: 0.25, vz: -0.25, life: 8, spr: 'fx_flake', s: 0.45, c: [0.45, 0.42, 0.42], a: 0.8, layer: 'a', flut: 1, land: 'melt' });
  if (w.sand && rnd() < w.sand * 0.6 * k * (0.2 + gx(0, 80) * 3)) spawn({ kind: 'sand', x: -10, y: rnd() * 176, z: 2 + rnd() * 10, vx: 2.4 + rnd() * 1.5, vy: (rnd() - 0.5) * 0.2, life: 3, spr: 'streak', s: 0.5, c: [0.95, 0.85, 0.6], a: 0.35, layer: 'a', streak: 1 });
  if (w.dust && rnd() < 0.05 * k) spawn({ kind: 'mote', x: rnd() * 256, y: rnd() * 176, z: 6 + rnd() * 16, vx: 0.05, vy: -0.02, life: 7, spr: 'glow', s: 0.06, c: [1, 0.9, 0.7], a: 0.45, add: 1, layer: 'a', twinkle: 1 });
  // butterflies and fireflies
  while (bugs.length < (w.bugs || 0)) bugs.push({ x: rnd() * 256, y: 20 + rnd() * 130, h: 6 + rnd() * 10, a: rnd() * TAU, c: hexc(['#ffd34d', '#f59ab8', '#8fd3ff', '#ffffff'][(rnd() * 4) | 0]), ph: rnd() * TAU });
  while (flies.length < (w.flies || 0)) flies.push({ x: rnd() * 256, y: rnd() * 176, h: 4 + rnd() * 12, a: rnd() * TAU, ph: rnd() * TAU });
}

function update(dt, t, w) {
  const k = dt * 60;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    if (p.resting) continue;
    const gu = gustAt(p.x, p.y, t, (w && w.gust) || 0);
    let vx = p.vx;
    if (p.flut) { vx += gu * 1.2 + Math.sin(t * 2 + p.life * 7) * 0.15; p.z += Math.sin(t * 3 + p.life * 5) * 0.08 * k; }
    p.x += vx * k; p.y += p.vy * k; p.z += p.vz * k; p.rot += p.vr * k * (1 + gu * 2);
    if (p.g) p.vz -= p.g * k;
    if (p.drag) { p.vx *= 1 - p.drag * k; p.vy *= 1 - p.drag * k; }
    if (p.z <= 0 && (p.vz < 0 || p.g)) {
      p.z = 0;
      if (p.land === 'splash') { parts.splice(i, 1); spawn({ kind: 'ring', x: p.x, y: p.y, life: 0.45, spr: 'fx_ring', s: 0.3, grow: 1.2, a: 0.45, layer: 'g' }); continue; }
      if (p.land === 'rest') { p.resting = true; p.life = Math.min(p.life, p.t + 2.5); continue; }
      if (p.land === 'melt') { p.life = Math.min(p.life, p.t + 0.6); p.vz = 0; p.vx = 0; continue; }
      if (p.g) { if (Math.abs(p.vz) > 0.4) { p.vz = -p.vz * 0.35; p.vx *= 0.6; p.vy *= 0.6; } else { p.vz = 0; p.g = 0; p.vx = 0; p.vy = 0; p.resting = true; } }
    }
  }
  for (const b of bugs) {
    b.a += (Math.sin(t * 0.7 + b.ph) * 0.05 + (rnd() - 0.5) * 0.08) * k;
    b.x += Math.cos(b.a) * 0.45 * k; b.y += Math.sin(b.a) * 0.3 * k;
    if (b.x < 0 || b.x > 256) b.a = Math.PI - b.a; if (b.y < 10 || b.y > 165) b.a = -b.a;
    b.x = Math.max(0, Math.min(256, b.x)); b.y = Math.max(10, Math.min(165, b.y));
  }
  for (const b of flies) { b.a += (rnd() - 0.5) * 0.2 * k; b.x = (b.x + Math.cos(b.a) * 0.2 * k + 256) % 256; b.y = (b.y + Math.sin(b.a) * 0.15 * k + 176) % 176; }
}

// ---------- events from play ----------
function events(G, HD, rd) {
  const p = G.player;
  for (const e of G.ents) {
    if (e.isEnemy) {
      const prev = e._fxInv || 0;
      if (e.inv > prev && !e.dead) hitBurst(e.x + 8, e.y + 8, palMain(e.pal));
      e._fxInv = e.inv;
    } else if (e instanceof HH.Effect && !e._fx) {
      e._fx = 1;
      if (e.spr === 'puff' && !e.soft) deathBurst(e.x + 8, e.y + 8);
      else if (e.spr === 'spark') for (let i = 0; i < 6; i++) { const a = rnd() * TAU; spawn({ x: e.x + 8, y: e.y + 10, z: 4, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 0.9, vz: 0.6 + rnd(), g: 0.12, life: 0.4, spr: 'streak', s: 0.3, c: [1, 0.95, 0.7], add: 1, layer: 'a', streak: 1 }); }
    }
  }
  if (p) gearFx(G, p);
  // footsteps: dust on land, rings on water
  if (p && p.moving && (p.state === 'walk' || p.state === 'raft') && (HH.frame % 9) === 0) {
    const fx = p.x + 8, fy = p.y + 15;
    if (p.state === 'raft' || p.swimming) spawn({ x: fx, y: fy, life: 0.7, spr: 'fx_ring', s: 0.45, grow: 1.4, a: 0.5, layer: 'g' });
    else {
      const ch = G.room.get((fx / 16) | 0, (fy / 16) | 0), kind = ch == null ? 'ground' : HH.world.tt(ch).k;
      const out = G.room.kind === 'ow', B = out ? HH.hdpaint.bio((G.room.screen && G.room.screen.biome) || 'meadow') : null;
      const c = kind === 'sand' ? hexc(B ? B.sand : '#d8c38a') : out ? [0.85, 0.82, 0.7] : [0.7, 0.68, 0.66];
      for (let i = 0; i < 2; i++) spawn({ x: fx + (rnd() - 0.5) * 5, y: fy, z: 1, vx: (rnd() - 0.5) * 0.25, vy: -0.05, vz: 0.12, life: 0.55, spr: 'dust', s: 0.45 + rnd() * 0.3, grow: 0.8, c, a: 0.55, layer: 'g' });
    }
  }
  // sword swings cut the grass tufts they pass through; the clippings fly
  if (p && p.state === 'attack' && p.timer >= 2 && p.timer <= 5 && rd && rd.tufts) {
    const cx = p.x + 8, cy = p.y + 10, [dx, dy] = HH.DIRS[p.dir] || [0, 1];
    for (const t of rd.tufts) {
      if (t.cut) continue;
      const vx = t.x - cx, vy = t.y - cy, d = Math.sqrt(vx * vx + vy * vy);
      if (d > 4 && d < 21 && (vx * dx + vy * dy) / d > -0.1) { t.cut = HD.t; clippings(t.x, t.y, rd); }
    }
  }
}
// Expanded gear: splashes, hop dust, dash dust and wind, and a spray of sparks where the claw bites
function splash(x, y) {
  for (let i = 0; i < 2; i++) spawn({ x, y, life: 0.6 + i * 0.35, spr: 'fx_ring', s: 0.6 + i * 0.35, grow: 1.7, a: 0.75, layer: 'g' });
  for (let i = 0; i < 12; i++) { const a = rnd() * TAU; spawn({ x: x + (rnd() - 0.5) * 6, y, z: 2, vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.45, vz: 1.2 + rnd() * 1.3, g: 0.16, life: 0.6, spr: 'fx_flake', s: 0.4 + rnd() * 0.2, c: [0.78, 0.92, 1], a: 0.95, layer: 'a' }); }
}
function puffRing(x, y, n, s) {
  for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd() * 0.3; spawn({ x, y, z: 1, vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.45, vz: 0.1, drag: 0.05, life: 0.6, spr: 'dust', s, grow: 1.1, c: [0.86, 0.83, 0.74], a: 0.6, layer: 'g' }); }
}
const HD_ANG = { up: -Math.PI / 2, right: 0, down: Math.PI / 2, left: Math.PI };
function gearFx(G, p) {
  const fx = p.x + 8, fy = p.y + 15, [dx, dy] = HH.DIRS[p.dir] || [0, 1];
  const sw = !!p.swimming, j = p.jumpT > 0;
  if (sw && !p._fxSw) splash(fx, fy - 2);
  if (j && !p._fxJ) puffRing(fx, fy, 6, 0.5);
  if (!j && p._fxJ && !sw) puffRing(fx, fy, 9, 0.65);
  p._fxSw = sw; p._fxJ = j;
  if (p.state === 'dash') {
    if (HH.frame % 2 === 0) spawn({ x: fx - dx * 4 + (rnd() - 0.5) * 6, y: fy - dy * 2, z: 1, vx: -dx * 0.6 + (rnd() - 0.5) * 0.4, vy: -dy * 0.4 - 0.05, vz: 0.25, drag: 0.04, life: 0.6, spr: 'dust', s: 0.7, grow: 1.3, c: [0.88, 0.85, 0.76], a: 0.7, layer: 'g' });
    if (HH.frame % 3 === 0) spawn({ x: fx + (rnd() - 0.5) * 12, y: fy - 4 + (rnd() - 0.5) * 8, z: 6, vx: -dx * 2.4, vy: -dy * 2.4, life: 0.22, spr: 'streak', s: 0.5, c: [1, 1, 0.95], add: 1, a: 0.6, layer: 'a', streak: 1 });
  } else if (p.state === 'dashc' && HH.frame % 4 === 0) {
    spawn({ x: fx - dx * 5 + (rnd() - 0.5) * 4, y: fy, z: 1, vx: -dx * 0.9 + (rnd() - 0.5) * 0.5, vy: -dy * 0.6 - 0.1, vz: 0.5, g: 0.05, life: 0.5, spr: 'dust', s: 0.5, grow: 0.9, c: [0.86, 0.82, 0.72], a: 0.65, layer: 'g' });
  } else if (p.state === 'pull' && HH.frame % 3 === 0) {
    spawn({ x: fx + (rnd() - 0.5) * 8, y: fy - 6, z: 4, vx: -dx * 2, vy: -dy * 2, life: 0.2, spr: 'streak', s: 0.45, c: [0.9, 0.95, 1], add: 1, a: 0.5, layer: 'a', streak: 1 });
  }
  // the Tide Whirl: sparks sweep round with the blade, dust rolls out from the feet
  if (p.state === 'spin' && !p._fxSpin) {
    p._fxSpin = 1;
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; spawn({ x: fx + Math.cos(a) * 6, y: fy - 2 + Math.sin(a) * 3, z: 1, vx: Math.cos(a) * 1.1, vy: Math.sin(a) * 0.6, vz: 0.08, drag: 0.05, life: 0.55, spr: 'dust', s: 0.55, grow: 1.2, c: [0.86, 0.84, 0.78], a: 0.6, layer: 'g' }); }
  }
  if (p.state === 'spin') {
    const a = HD_ANG[p.dir] || 0;
    for (let i = 0; i < 2; i++) { const q = a + (rnd() - 0.5) * 0.6; spawn({ x: fx + Math.cos(q) * 16, y: fy - 7 + Math.sin(q) * 12, z: 5, vx: -Math.sin(q) * 1.6, vy: Math.cos(q) * 1.2, life: 0.3, spr: 'streak', s: 0.35, c: [0.7, 1, 0.95], add: 1, a: 0.8, layer: 'a', streak: 1 }); }
  } else p._fxSpin = 0;
  for (const e of G.ents) if (e.itemKind === 'claw' && e.phase === 'hold' && !e._fx) {
    e._fx = 1;
    const h = e.head();
    for (let i = 0; i < 8; i++) { const a = rnd() * TAU; spawn({ x: h.x, y: h.y + 4, z: 4, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.0, vz: 0.5 + rnd(), g: 0.12, life: 0.35, spr: 'streak', s: 0.3, c: [1, 0.95, 0.75], add: 1, layer: 'a', streak: 1 }); }
    spawn({ x: h.x, y: h.y + 4, z: 4, life: 0.2, spr: 'glow', s: 0.5, c: [1, 0.95, 0.8], add: 1, a: 0.8, layer: 'a', grow: 1 });
  }
}
function clippings(x, y, rd) {
  const B = HH.hdpaint.bio((HH.game.room.screen && HH.game.room.screen.biome) || 'meadow'), c = hexc(B.g2);
  for (let i = 0; i < 4; i++) { const a = rnd() * TAU; spawn({ x, y, z: 3, vx: Math.cos(a) * 0.7, vy: Math.sin(a) * 0.4, vz: 0.8 + rnd() * 0.8, g: 0.09, drag: 0.02, life: 1.4, spr: 'fx_leaf', s: 0.4, rot: rnd() * TAU, vr: (rnd() - 0.5) * 0.4, c, layer: 'a' }); }
}
function hitBurst(x, y, c) {
  for (let i = 0; i < 7; i++) { const a = rnd() * TAU; spawn({ x, y: y + 4, z: 5, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.0, vz: 0.4 + rnd(), g: 0.1, life: 0.35, spr: 'streak', s: 0.35, c: [1, 0.96, 0.8], add: 1, layer: 'a', streak: 1 }); }
  for (let i = 0; i < 4; i++) { const a = rnd() * TAU; spawn({ x, y: y + 4, z: 5, vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.5, vz: 0.8 + rnd() * 0.8, g: 0.1, life: 0.9, spr: 'fx_chip', s: 0.5 + rnd() * 0.3, rot: rnd() * TAU, vr: 0.3, c, layer: 'a' }); }
  spawn({ x, y: y + 4, z: 5, life: 0.18, spr: 'glow', s: 0.7, c: [1, 0.95, 0.8], add: 1, a: 0.8, layer: 'a', grow: 1 });
}
function deathBurst(x, y) {
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + rnd() * 0.3; spawn({ x, y: y + 4, z: 4, vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.6, vz: 0.2, drag: 0.04, life: 0.9, spr: 'dust', s: 0.8, grow: 1.4, c: [0.9, 0.88, 0.85], a: 0.8, layer: 'a' }); }
  for (let i = 0; i < 5; i++) spawn({ x: x + (rnd() - 0.5) * 6, y: y + 4, z: 6, vx: (rnd() - 0.5) * 0.3, vy: 0, vz: 0.5 + rnd() * 0.4, life: 1.1, spr: 'glow', s: 0.1, c: [0.8, 0.95, 1], add: 1, layer: 'a', twinkle: 1 });
  spawn({ x, y: y + 4, z: 4, life: 0.25, spr: 'glow', s: 1.2, c: [1, 0.95, 0.85], add: 1, a: 0.7, layer: 'a', grow: 1 });
}
FX.tileBurst = function (x, y, kind, biome) {
  if (kind === 'bush' || kind === 'tree' || kind === 'thicket' || kind === 'flowers') {
    const B = HH.hdpaint.bio(biome || 'meadow'), cs = [B.leaf, B.leaf2, B.leaf2];
    for (let i = 0; i < 14; i++) { const a = rnd() * TAU; spawn({ x: x + (rnd() - 0.5) * 8, y: y + 4, z: 4 + rnd() * 6, vx: Math.cos(a) * (0.5 + rnd()), vy: Math.sin(a) * 0.6, vz: 0.6 + rnd() * 1.2, g: 0.07, drag: 0.02, life: 2.2, spr: 'fx_leaf', s: 0.6 + rnd() * 0.4, rot: rnd() * TAU, vr: (rnd() - 0.5) * 0.5, c: hexc(cs[i % 3]), layer: 'a' }); }
  } else {
    const cc = kind === 'pot' ? [0.78, 0.46, 0.28] : [0.7, 0.66, 0.62];
    for (let i = 0; i < 12; i++) { const a = rnd() * TAU; spawn({ x: x + (rnd() - 0.5) * 10, y: y + 4, z: 4 + rnd() * 6, vx: Math.cos(a) * (0.6 + rnd()), vy: Math.sin(a) * 0.7, vz: 0.6 + rnd() * 1.4, g: 0.12, life: 1.8, spr: 'fx_chip', s: 0.6 + rnd() * 0.6, rot: rnd() * TAU, vr: 0.3, c: cc, layer: 'a' }); }
    for (let i = 0; i < 8; i++) { const a = rnd() * TAU; spawn({ x, y: y + 4, z: 3, vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.5, vz: 0.15, drag: 0.03, life: 1.2, spr: 'dust', s: 1, grow: 1.5, c: [0.85, 0.82, 0.78], a: 0.8, layer: 'a' }); }
  }
};
FX.trail = function (x, y, c) {
  if (rnd() < 0.35) spawn({ x: x + (rnd() - 0.5) * 3, y, z: 0, vx: (rnd() - 0.5) * 0.2, vy: -0.25, life: 0.5, spr: 'glow', s: 0.08, c, add: 1, a: 1, layer: 'a', twinkle: 1 });
};

// ---------- drawing ----------
// where each screen's air is drawn this frame: the renderer passes the screens it drew
FX.place = function (list) { offs = new Map(list); };
FX._sets = () => [...sets.values()].map(S => S.biome + ':' + S.parts.length + '/' + S.bugs.length + '/' + S.flies.length); // for tests
function eachSet(fn) {
  for (const [room, S] of sets) {
    const o = offs && offs.get(room);
    if (!o) continue;
    use(S); fn(o[0], o[1], offs.size > 1);
  }
  const cur = HH.game && HH.game.room && sets.get(HH.game.room);
  if (cur) use(cur);
}
function drawList(D, layer, ox, oy, clip) {
  for (const p of parts) {
    if (clip && (p.x < -2 || p.x > 258 || p.y < -2 || p.y > 178)) continue;
    if (p.layer !== layer) continue;
    const q = p.t / p.life, fade = Math.min(1, (1 - q) * 3) * Math.min(1, p.t * 8);
    let a = p.a * fade;
    if (p.twinkle) a *= 0.6 + 0.4 * Math.sin(p.t * 9 + p.life * 13);
    const s = p.s * (1 + (p.grow || 0) * q);
    const x = p.x + ox, y = p.y - p.z + oy;
    if (p.kind === 'rain') { D('streak', x, y, { rot: Math.atan2(-p.vz, p.vx) + Math.PI / 2, sx: 0.12, sy: 1.6, a, r: 0.8, g: 0.88, b: 1 }); continue; }
    if (p.streak) { D('streak', x, y, { rot: Math.atan2(p.vy - p.vz, p.vx), sx: 0.5 * s * 2, sy: 0.35, add: p.add, a, r: p.c[0], g: p.c[1], b: p.c[2] }); continue; }
    const flatten = p.resting ? 0.55 : 1;
    D(p.spr, x, y, { rot: p.rot, sx: s, sy: s * flatten * (p.flut && !p.resting ? 0.6 + 0.4 * Math.abs(Math.sin(p.t * 6 + p.life)) : 1), add: p.add, a, r: p.c[0], g: p.c[1], b: p.c[2] });
  }
}
FX.drawGround = function (D) { eachSet((ox, oy, clip) => drawList(D, 'g', ox, oy, clip)); };
FX.drawAir = function (D, light) {
  const t = HH.frame / 60; // game time, so GAME SPEED slows the bugs too
  eachSet((ox, oy, clip) => {
    drawList(D, 'a', ox, oy, clip);
    for (const b of bugs) {
      const fl = Math.abs(Math.sin(t * 18 + b.ph)), x = b.x + ox, y = b.y - b.h - Math.sin(t * 2 + b.ph) * 2 + oy;
      D('shadow', x + 1, b.y + oy, { sx: 0.12, sy: 0.12, a: 0.5 });
      for (const s of [-1, 1]) D('fx_wing', x, y, { sx: s * (0.25 + fl * 0.75) * 0.9, sy: 0.9, rot: Math.cos(b.a) > 0 ? -0.2 : 0.2, r: b.c[0], g: b.c[1], b: b.c[2] });
    }
    for (const f of flies) {
      const on = 0.5 + 0.5 * Math.sin(t * 2.2 + f.ph * 3), x = f.x + ox, y = f.y - f.h + oy;
      D('glow', x, y, { add: 1, sx: 0.2 + on * 0.15, sy: 0.2 + on * 0.15, r: 0.75, g: 1, b: 0.4, a: on * 0.85 });
      if (light) light(x, y, 18, [0.75, 1, 0.4], on * 0.5);
    }
  });
};
})(globalThis.HH = globalThis.HH || {});
