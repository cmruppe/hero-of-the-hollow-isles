// Core: namespace, constants, PRNG, utilities, state machine, fixed-timestep loop.
(function (HH) {
'use strict';

HH.VERSION = '0.1.0';
HH.W = 256;          // internal width
HH.PLAY_H = 176;     // play area height (11 tiles)
HH.HUD_H = 64;       // HUD band height
HH.MSG_H = 32;       // message band height
HH.T = 16;           // tile size
HH.COLS = 16;
HH.ROWS = 11;
HH.hasDOM = typeof document !== 'undefined';

// ---------- PRNG (mulberry32) ----------
HH.rng = function (seed) {
  let a = seed >>> 0;
  const f = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (n) => Math.floor(f() * n);
  f.range = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  f.shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(f() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };
  f.state = () => a;
  return f;
};

HH.hash = function (s) {
  let h = 2166136261 >>> 0;
  s = String(s);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
};

// Gameplay randomness (not used by world generation).
HH.grand = HH.rng(Date.now() >>> 0);

// ---------- utils ----------
HH.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
HH.sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
HH.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
HH.DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
HH.DIR_LIST = ['up', 'down', 'left', 'right'];
HH.OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
HH.dirTo = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
HH.log = function () { if (HH.debugLog) console.log.apply(console, arguments); };

// ---------- storage (wrapped: some browsers throw) ----------
// Falls back to memory when localStorage is missing (Node tests) or blocked.
const MEM = new Map();
const LS = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
HH.store = {
  get(k) { const ls = LS(); try { if (ls) return ls.getItem(k); } catch (e) { /* blocked */ } return MEM.has(k) ? MEM.get(k) : null; },
  set(k, v) { const ls = LS(); MEM.set(k, String(v)); try { if (ls) { ls.setItem(k, v); return true; } } catch (e) { return false; } return !ls; },
  del(k) { MEM.delete(k); const ls = LS(); try { if (ls) ls.removeItem(k); } catch (e) { /* ignore */ } },
  mem: MEM,
};

// ---------- base64url for codes ----------
HH.b64enc = function (bytes) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    s += A[(n >> 18) & 63] + A[(n >> 12) & 63];
    if (i + 1 < bytes.length) s += A[(n >> 6) & 63];
    if (i + 2 < bytes.length) s += A[n & 63];
  }
  return s;
};
HH.b64dec = function (s) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  s = s.replace(/[^A-Za-z0-9\-_]/g, '');
  const out = [];
  for (let i = 0; i < s.length; i += 4) {
    const c = [0, 1, 2, 3].map(k => (i + k < s.length ? A.indexOf(s[i + k]) : -1));
    if (c[0] < 0 || c[1] < 0) throw new Error('bad code');
    const n = (c[0] << 18) | (c[1] << 12) | ((c[2] < 0 ? 0 : c[2]) << 6) | (c[3] < 0 ? 0 : c[3]);
    out.push((n >> 16) & 255);
    if (c[2] >= 0) out.push((n >> 8) & 255);
    if (c[3] >= 0) out.push(n & 255);
  }
  return out;
};
HH.utf8 = (s) => Array.from(unescape(encodeURIComponent(s)), c => c.charCodeAt(0));
HH.unutf8 = (b) => decodeURIComponent(escape(String.fromCharCode.apply(null, b)));

// ---------- state machine ----------
HH.states = {};
HH.state = null;
HH.stateName = '';
HH.SHARDS = 9; // relic shards: one per vault

HH.setState = function (name, arg) {
  const prev = HH.state;
  if (prev && prev.exit) prev.exit(name);
  HH.state = HH.states[name];
  HH.stateName = name;
  if (!HH.state) throw new Error('no state ' + name);
  if (HH.state.enter) HH.state.enter(arg);
};

// ---------- loop ----------
HH.frame = 0;
HH.speed = 1;            // the GAME SPEED option: 1 down to 1/30 (2 frames a second)
HH.perf = { upd: 0, ren: 0, samples: 0, avg: 0, fps: 60, last: 0, frames: 0 };
HH.paused = false;       // tests can stop the real-time loop

HH.step = function () {
  if (HH.input) HH.input.poll();
  if (HH.state && HH.state.update) HH.state.update();
  if (HH.input) HH.input.endFrame();
  HH.frame++;
};

HH.render = function () {
  if (HH.state && HH.state.render) HH.state.render();
};

HH.start = function () {
  let last = performance.now();
  let acc = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    const dt = Math.min(100, now - last);
    last = now;
    if (HH.paused) return;
    acc += dt * HH.speed;
    const stepMs = 1000 / 60;
    const t0 = performance.now();
    let n = 0;
    while (acc >= stepMs && n < 4) { HH.step(); acc -= stepMs; n++; }
    if (n === 4) acc = 0;
    const t1 = performance.now();
    if (n > 0) HH.render();
    const t2 = performance.now();
    if (n > 0 && HH.keybar) HH.keybar.tick();
    const p = HH.perf;
    if (n > 0) {
      p.upd = p.upd * 0.95 + ((t1 - t0) / n) * 0.05;
      p.ren = p.ren * 0.95 + (t2 - t1) * 0.05;
      p.avg = p.upd + p.ren;
      p.samples++;
    }
    p.frames++;
    if (now - p.last >= 1000) { p.fps = p.frames; p.frames = 0; p.last = now; }
  };
  requestAnimationFrame(loop);
};

// Synchronous stepping for tests: run n frames with an optional pad state.
HH.runFrames = function (n, pad) {
  for (let i = 0; i < n; i++) {
    if (pad && HH.input) HH.input.forced = pad;
    HH.step();
  }
  if (HH.input) HH.input.forced = null;
  if (HH.hasDOM) HH.render();
};

})(globalThis.HH = globalThis.HH || {});
