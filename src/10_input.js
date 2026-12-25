// Input: keyboard, touch and gamepad mapped onto one virtual pad.
(function (HH) {
'use strict';

const KEYS = ['up', 'down', 'left', 'right', 'A', 'B', 'C', 'start'];
const DEFAULT_MAP = {
  up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
  // the sword on Space and the item on Ctrl, to its left, as B sits left of A on the pad. Not Shift:
  // five presses of Shift bring up the Windows Sticky Keys prompt
  A: ['Space'], B: ['ControlLeft'], C: ['KeyC'], start: ['Enter'],
};
// earlier releases' defaults; a saved map still equal to one of these moves to the current ones
const OLD_DEFAULTS = {
  up: ['ArrowUp,KeyW'], down: ['ArrowDown,KeyS'], left: ['ArrowLeft,KeyA'], right: ['ArrowRight,KeyD'],
  A: ['KeyX,KeyJ', 'KeyX', 'ControlLeft'], B: ['KeyZ,KeyK', 'KeyZ', 'ShiftLeft'], C: ['KeyC,KeyL'],
};
// the right-hand Ctrl, Shift, Alt and Meta act as the left-hand ones, so one binding covers both
const SIDES = { ControlRight: 'ControlLeft', ShiftRight: 'ShiftLeft', AltRight: 'AltLeft', MetaRight: 'MetaLeft' };
const norm = (code) => SIDES[code] || code;

const I = HH.input = {
  KEYS,
  held: {}, pressed: {}, released: {}, prev: {},
  forced: null,          // test override: {up:true,...}
  kbDown: {}, kbTap: {}, touch: {}, touchTap: {}, pad: {},
  map: JSON.parse(JSON.stringify(DEFAULT_MAP)),
  DEFAULT_MAP, OLD_DEFAULTS,
  // the actions a player can rebind, with their names on the keyboard screen
  REMAP: [['up', 'UP'], ['down', 'DOWN'], ['left', 'LEFT'], ['right', 'RIGHT'], ['A', 'SWORD'], ['B', 'ITEM'], ['C', 'LENS'], ['start', 'MENU']],
  lastDevice: 'keyboard',
  nav: { back: false, next: false, prev: false }, // menu-only keys this frame: Esc, Tab, Shift+Tab
  kbNav: {},
  textHandler: null,     // (key) => void, for name/seed entry on desktop
  remapping: null,       // action name waiting for a key
  repeat: {},            // auto-repeat counters for menus
};
KEYS.forEach(k => { I.held[k] = I.pressed[k] = I.released[k] = I.prev[k] = false; });

// ---------- key names for on-screen help (follow any remapping) ----------
const KEY_NAMES = { MetaLeft: 'META', MetaRight: 'META', ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Enter: 'ENTER', Space: 'SPACE', Tab: 'TAB',
  ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL', ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT', Escape: 'ESC', Backspace: 'BKSP' };
I.keyName = (code) => KEY_NAMES[code] || String(code || '').replace(/^Key|^Digit|^Numpad/, '').toUpperCase();
// 'X/J' for an action's keys
I.keysFor = (act) => [...new Set((I.map[act] || []).map(I.keyName))].join('/') || '?';
I.caps = (act) => [...new Set((I.map[act] || []).map(I.keyName))];
const ARW = { up: '^', down: '~', left: '{', right: '}' };
// the move keys as one cap: 'ARROWS' set, or the keys' names; dirs picks which ones ('ud', 'lr' or all)
I.moveCap = function (dirs) {
  const d = dirs === 'ud' ? ['up', 'down'] : dirs === 'lr' ? ['left', 'right'] : ['left', 'up', 'down', 'right'];
  const main = d.map(k => (I.map[k] || [])[0]);
  return main.every((c, i) => c === 'Arrow' + d[i][0].toUpperCase() + d[i].slice(1)) ? d.map(k => ARW[k]).join(' ') : main.map(I.keyName).join(' ');
};
// Bind a key to an action's slot (0 = main, 1 = second). The key leaves any other action that had it.
I.FIXED = ['Escape', 'Tab'];
I.bind = function (act, slot, code) {
  if (I.FIXED.includes(code)) return false;
  for (const k of KEYS) if (k !== act) I.map[k] = I.map[k].filter(c => c !== code);
  const cur = (I.map[act] || []).filter(c => c !== code);
  if (slot === 0) cur.unshift(code); else cur.splice(1, 0, code);
  I.map[act] = cur.slice(0, 2);
  if (HH.saveOptions) HH.saveOptions();
  return true;
};
// Clear an action's second key (the main one always stays, so nothing is left unreachable).
I.unbind = function (act, slot) {
  if (slot === 0 || !I.map[act] || I.map[act].length < 2) return false;
  I.map[act] = I.map[act].slice(0, 1);
  if (HH.saveOptions) HH.saveOptions();
  return true;
};
I.resetKeys = function () { I.map = JSON.parse(JSON.stringify(DEFAULT_MAP)); if (HH.saveOptions) HH.saveOptions(); };
// actions left with no key at all (after a key moved to another action)
I.unbound = () => I.REMAP.map(([a]) => a).filter(a => !(I.map[a] || []).length);
// whether to show keyboard help: the last input was a key, and this is not a touch-first device
I.usingKeys = function () {
  const o = HH.options || {};
  if (o.controls === 'touch') return false;
  if (o.controls === 'keys') return true;
  if (I.lastDevice !== 'keyboard') return false;
  try { return !matchMedia('(pointer: coarse)').matches; } catch (e) { return true; }
};
// Lines of help: [keys, what]. The move keys read ARROWS / WASD when left at their defaults.
I.controlsHelp = function (opts) {
  opts = opts || {};
  const dirs = ['up', 'left', 'down', 'right'];
  const firsts = dirs.map(d => (I.map[d] || [])[0]), seconds = dirs.map(d => (I.map[d] || [])[1]);
  const move = firsts.every(c => /^Arrow/.test(c || '')) ? 'ARROWS' + (seconds.join() === 'KeyW,KeyA,KeyS,KeyD' ? '/WASD' : '') : dirs.map(d => I.keyName((I.map[d] || [])[0])).join(' ');
  const k = opts.short ? (a) => I.keyName((I.map[a] || [])[0]) : I.keysFor;
  const out = [[opts.short && /^ARROWS/.test(move) ? 'ARROWS' : move, 'MOVE'], [k('A'), 'SWORD'], [k('B'), 'ITEM'], [k('start'), 'MENU']];
  if (opts.lens) out.push([k('C'), 'LENS']);
  return out;
};

// Menus have their own fixed controls, apart from the gameplay keys.
// Keyboard: only the arrow keys (choose), Enter or Space (select or toggle), Esc (back), Tab / Shift+Tab (next / previous).
// Touch and gamepad: the d-pad (choose), A (select or toggle), B (back), Start (leave the pause menu or Field
// Notes); C and Select do nothing. Outside the game (title, files, name, options, keys) Start does nothing too.
I.MENU_STATES = new Set(['title', 'files', 'name', 'options', 'keys']);
I.inMenu = function () { return I.MENU_STATES.has(HH.stateName); };
I.NAV_STATES = new Set(['title', 'files', 'name', 'options', 'keys', 'menu', 'book', 'gameover']);
I.inNav = function () { return I.NAV_STATES.has(HH.stateName); };
// Tab / Shift+Tab step through a list of n entries
// Menu cursors stop at the ends of a list or grid: they never wrap around (arrows, the touch pad, Tab).
I.clamp = (i, d, n) => Math.max(0, Math.min(n - 1, i + d));
I.step = function (i, n) { if (!n) return i; if (I.nav.next) return I.clamp(i, 1, n); if (I.nav.prev) return I.clamp(i, -1, n); return i; };
// the fixed menu keys, tracked whatever the state
const MENU_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'A', NumpadEnter: 'A', Space: 'A' };
I.mDown = {}; I.mTap = {}; I.kbBlock = {};
let pillsOff = null, lastNav = null;
I.poll = function () {
  const cur = {};
  const f = I.forced;
  const menu = I.inMenu(), nav = I.inNav();
  // keyboard: the menu keys in menus, the player's keys in play
  const down = nav ? I.mDown : I.kbDown, tap = nav ? I.mTap : I.kbTap;
  // a key still held when the screen switches between play and a menu waits for its release
  // (the Enter that opens the pause menu must not also select in it, and the other way round)
  if (nav !== lastNav) { if (lastNav !== null) for (const k of KEYS) if (down[k]) I.kbBlock[k] = true; lastNav = nav; }
  for (const k of KEYS) {
    if (I.kbBlock[k] && !down[k]) I.kbBlock[k] = false;
    const key = !I.kbBlock[k] && !!(down[k] || tap[k]);
    const pad = !!(I.pad[k] || (f && f[k])); // gamepad, and the tests' forced pad
    const tch = !!(I.touch[k] || I.touchTap[k]);
    let v = key || pad || tch;
    if (nav && k === 'C') v = false;
    if (menu && k === 'start') v = false;
    cur[k] = v;
    I.kbTap[k] = false; I.touchTap[k] = false; I.mTap[k] = false;
  }
  if (HH.hasDOM && pillsOff !== menu) {
    pillsOff = menu;
    for (const el of document.querySelectorAll('.pill[data-btn]')) el.classList.toggle('off', menu);
  }
  if (HH.hasDOM) pollGamepad(cur, menu, nav);
  for (const k of KEYS) {
    I.pressed[k] = cur[k] && !I.prev[k];
    I.released[k] = !cur[k] && I.prev[k];
    I.held[k] = cur[k];
    // menu auto-repeat: true on press, then every 6 frames after 20
    if (cur[k]) { I.repeat[k] = (I.repeat[k] || 0) + 1; } else I.repeat[k] = 0;
  }
  const kn = I.kbNav;
  I.nav.back = nav && !!kn.back; I.nav.next = nav && !!kn.next; I.nav.prev = nav && !!kn.prev;
  I.kbNav = {};
  if (I.nav.back && HH.stateName !== 'title') I.pressed.B = true;
};
I.endFrame = function () { for (const k of KEYS) I.prev[k] = I.held[k]; };
I.rep = function (k) { const r = I.repeat[k] || 0; return r === 1 || (r > 20 && r % 6 === 0); };
// an analog stick's or the touch joystick's tilt, {x, y} with a length from 0.45 (just past the dead
// zone) to 1 (pushed most of the way), or null at rest; set each frame, read by I.move in FREE movement
I.padVec = null; I.touchVec = null;
I.tilt = function (x, y, dead, full) {
  const m = Math.hypot(x, y);
  if (m <= dead) return null;
  const k = 0.45 + 0.55 * Math.min(1, (m - dead) / (full - dead));
  return { x: x / m * k, y: y / m * k };
};
// the way the hero walks: in FREE movement a stick's or joystick's own angle, else the 8-way pad
I.move = function () {
  if (HH.game && HH.game.freeMove) { const v = I.padVec || I.touchVec; if (v) return v; }
  return I.dir();
};
I.dir = function () {
  // 8-way raw direction from the pad.
  return { x: (I.held.right ? 1 : 0) - (I.held.left ? 1 : 0), y: (I.held.down ? 1 : 0) - (I.held.up ? 1 : 0) };
};
I.clear = function () { if (I.resetTouch) I.resetTouch(); for (const k of KEYS) { I.kbDown[k] = false; I.touch[k] = false; I.pad[k] = false; I.mDown[k] = false; I.kbBlock[k] = false; } I.kbNav = {}; I.padVec = I.touchVec = null; };
I.tap = function (k) { I.touchTap[k] = true; };
I.vibrate = function (ms) {
  if (HH.options && HH.options.haptics && HH.hasDOM && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* no-op */ } }
};

function actionsForCode(code) {
  const out = [];
  for (const k of KEYS) if ((I.map[k] || []).some(c => norm(c) === code)) out.push(k);
  return out;
}

// ---------- gamepad ----------
function pollGamepad(cur, menu, nav) {
  if (!navigator.getGamepads) { I.padVec = null; return; }
  let pads;
  try { pads = navigator.getGamepads(); } catch (e) { I.padVec = null; return; }
  const st = {};
  let vec = null;
  for (const gp of pads) {
    if (!gp || !gp.connected) continue;
    const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    if (!vec && !(b(12) || b(13) || b(14) || b(15))) vec = I.tilt(ax, ay, 0.25, 0.8);
    st.up = st.up || b(12) || ay < -0.45;
    st.down = st.down || b(13) || ay > 0.45;
    st.left = st.left || b(14) || ax < -0.45;
    st.right = st.right || b(15) || ax > 0.45;
    st.A = st.A || b(0);
    st.B = st.B || b(2);
    st.C = st.C || b(1) || b(3);
    st.start = st.start || b(9);
  }
  I.padVec = vec;
  let any = false;
  if (nav) st.C = false;
  if (menu) st.start = false;
  for (const k of KEYS) { if (st[k]) { cur[k] = true; any = true; } }
  if (any) I.lastDevice = 'gamepad';
}

// ---------- keyboard ----------
function setupKeyboard() {
  window.addEventListener('keydown', (e0) => {
    if (e0.target && e0.target.closest && e0.target.closest('textarea,input,button')) return;
    // one code for both sides of a modifier; the original event is still used for preventDefault
    const e = { code: norm(e0.code), key: e0.key, preventDefault: () => e0.preventDefault(), target: e0.target, raw: e0 };
    if (I.remapping) {
      e.preventDefault();
      const r = I.remapping; I.remapping = null;
      const act = typeof r === 'string' ? r : r.act, slot = typeof r === 'string' ? 0 : r.slot;
      if (e.code === 'Backspace' || e.code === 'Delete') I.unbind(act, slot);
      else if (e.code === 'Tab') I.remapNote = 'TAB IS KEPT FOR MENUS';
      else if (e.code !== 'Escape') I.bind(act, slot, e.code);
      // the key that set the binding must not also act this frame
      I.swallow = e.code;
      return;
    }
    if (I.swallow === e.code) return;
    if (e.code === 'Tab') { // always kept from the browser, so focus never leaves the game
      e.preventDefault(); I.lastDevice = 'keyboard';
      if (I.inNav()) I.kbNav[e0.shiftKey ? 'prev' : 'next'] = true;
      return;
    }
    if (e.code === 'Escape' && I.inNav()) { e.preventDefault(); I.lastDevice = 'keyboard'; if (!e0.repeat) I.kbNav.back = true; return; }
    const mk = MENU_KEYS[e0.code];
    if (mk) { if (!I.mDown[mk]) I.mTap[mk] = true; I.mDown[mk] = true; if (I.inNav()) { e.preventDefault(); I.lastDevice = 'keyboard'; } }
    if (I.textHandler && I.textHandler(e0)) { e0.preventDefault(); return; }
    const acts = actionsForCode(e.code);
    if (acts.length) {
      e.preventDefault();
      I.lastDevice = 'keyboard';
      for (const a of acts) { if (!I.kbDown[a]) I.kbTap[a] = true; I.kbDown[a] = true; }
    }
  });
  window.addEventListener('keyup', (e0) => {
    const e = { code: norm(e0.code) };
    if (I.swallow === e.code) { I.swallow = null; return; }
    if (MENU_KEYS[e0.code]) I.mDown[MENU_KEYS[e0.code]] = false;
    for (const a of actionsForCode(e.code)) I.kbDown[a] = false;
  });
  window.addEventListener('blur', () => I.clear());
}

// ZONES: the regions themselves are drawn, each tinted in its button's colour with a line where two
// meet, so it is plain where one ends and the next begins; the one being pressed lights up. Each
// region is the zone rectangle clipped by one straight border per other button (see the weights below).
const ZONE_RGB = { A: '120,232,204', B: '206,150,240', C: '244,220,110' };
function clipHalf(poly, px, py, nx, ny, c) { // keep the points with nx*x + ny*y <= c
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const da = nx * ax + ny * ay - c, db = nx * bx + ny * by - c;
    if (da <= 0) out.push([ax, ay]);
    if ((da < 0) !== (db < 0) && da !== db) { const t = da / (da - db); out.push([ax + (bx - ax) * t, ay + (by - ay) * t]); }
  }
  return out;
}
// Not equal shares: A (the sword, used most) gets the most room, B less, C (the lens) the least. Each
// button has a weight and a spot belongs to the button with the smallest squared distance minus
// weight (a power diagram), so the borders stay straight but move toward the lighter button. The
// weights are solved for each screen layout so the shares come out the same on any phone. The drawing
// and the touch test both use them, so what is shown is exactly what is hit.
I.ZONE_SHARE = { A: 0.44, B: 0.36, C: 0.20 };
const polyArea = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [x2, y2] = p[(i + 1) % p.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
function cellsFor(pts, z) {
  return pts.map(p => {
    let poly = [[z.x, z.y], [z.x + z.w, z.y], [z.x + z.w, z.y + z.h], [z.x, z.y + z.h]];
    // |x-p|^2 - wp <= |x-q|^2 - wq  <=>  2 x.(q-p) <= |q|^2 - |p|^2 + wp - wq
    for (const q of pts) if (q !== p) poly = clipHalf(poly, 0, 0, q.x - p.x, q.y - p.y, (q.x * q.x + q.y * q.y - p.x * p.x - p.y * p.y + p.w - q.w) / 2);
    return { k: p.k, el: p.el, poly };
  });
}
let zoneSolved = { sig: '', w: {} };
I.zonePts = function () {
  const pad = document.getElementById('pad'), z = HH.layout && HH.layout.zone;
  if (!pad || !z) return [];
  const pts = Array.from(pad.querySelectorAll('.btn')).filter(el => el.style.width).map(el => {
    const st = el.style, w = parseFloat(st.width) || 0;
    return { k: el.dataset.btn, el, x: (parseFloat(st.left) || 0) + w / 2, y: (parseFloat(st.top) || 0) + (parseFloat(st.height) || 0) / 2, w: 0 };
  });
  const sig = JSON.stringify([z, pts.map(p => [p.k, p.x, p.y])]);
  if (zoneSolved.sig !== sig) {
    // Each region grows steadily as its own weight rises, so the weights are found one at a time by
    // bisection (the first button's stays 0: only differences matter), going round until they agree.
    const total = z.w * z.h, w = {}, share = (k) => { const c = cellsFor(pts, z).find(c => c.k === k); return c ? polyArea(c.poly) / total : 0; };
    for (const p of pts) w[p.k] = 0;
    const set = () => { for (const p of pts) p.w = w[p.k]; };
    for (let round = 0; round < 12; round++) for (const p of pts.slice(1)) {
      let lo = -4 * total, hi = 4 * total;
      for (let i = 0; i < 40; i++) { w[p.k] = (lo + hi) / 2; set(); if (share(p.k) < (I.ZONE_SHARE[p.k] || 1 / pts.length)) lo = w[p.k]; else hi = w[p.k]; }
    }
    zoneSolved = { sig, w };
  }
  for (const p of pts) p.w = zoneSolved.w[p.k] || 0;
  return pts;
};
// the button whose region holds (lx, ly), in the pad's own coordinates
I.zoneAt = function (lx, ly) {
  let best = null, bd = Infinity;
  for (const p of I.zonePts()) { const d = (lx - p.x) * (lx - p.x) + (ly - p.y) * (ly - p.y) - p.w; if (d < bd) { bd = d; best = p; } }
  return best;
};
I.zoneCells = function () { const z = HH.layout && HH.layout.zone; return z ? cellsFor(I.zonePts(), z) : []; };
I.drawZones = function () {
  const pad = document.getElementById('pad');
  if (!pad) return;
  let cv = document.getElementById('zonesCv');
  const on = HH.options && HH.options.touchStyle === 'zones' && pad.style.display !== 'none';
  if (!on) { if (cv) cv.style.display = 'none'; return; }
  if (!cv) {
    cv = document.createElement('canvas'); cv.id = 'zonesCv';
    cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none';
    pad.insertBefore(cv, pad.firstChild);
  }
  const W = parseFloat(pad.style.width) || pad.clientWidth, H = parseFloat(pad.style.height) || pad.clientHeight;
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.display = 'block';
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const cells = I.zoneCells();
  // each letter sits at the middle (centroid) of its own region, which with unequal shares need not
  // be where its button is; only the drawing moves (a CSS offset), never the regions
  for (const c of cells) {
    let a = 0, cx = 0, cy = 0;
    c.poly.forEach(([x0, y0], i) => { const [x1, y1] = c.poly[(i + 1) % c.poly.length], f = x0 * y1 - x1 * y0; a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f; });
    if (Math.abs(a) < 1e-6) continue;
    const st = c.el.style, w = parseFloat(st.width) || 0, h = parseFloat(st.height) || 0;
    st.setProperty('--zx', (cx / (3 * a) - (parseFloat(st.left) || 0) - w / 2).toFixed(1) + 'px');
    st.setProperty('--zy', (cy / (3 * a) - (parseFloat(st.top) || 0) - h / 2).toFixed(1) + 'px');
  }
  for (const c of cells) {
    if (c.poly.length < 3) continue;
    const down = c.el.classList.contains('down'), rgb = ZONE_RGB[c.k] || '255,255,255';
    g.beginPath(); c.poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = `rgba(${rgb},${down ? 0.4 : 0.18})`; g.fill();
  }
  // the borders between regions, and a soft edge round the whole side
  g.lineWidth = 2; g.lineJoin = 'round';
  for (const c of cells) {
    if (c.poly.length < 3) continue;
    g.beginPath(); c.poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.strokeStyle = `rgba(${ZONE_RGB[c.k] || '255,255,255'},0.5)`; g.stroke();
  }
};

// ---------- touch ----------
const T = I.touchState = { dpad: null, buttons: new Map(), dpadEl: null, knobEl: null, base: null };

function setupTouch() {
  const pad = document.getElementById('pad');
  if (!pad) return;
  T.dpadEl = document.getElementById('dpadRing');
  T.knobEl = document.getElementById('dpadKnob');
  const btns = () => Array.from(pad.querySelectorAll('[data-btn]'));

  const hitButton = (x, y) => {
    let best = null, bestD = 1e9;
    // ZONES: every spot on the button side belongs to the region (I.zoneAt) of A, B or C
    const z = HH.layout && HH.layout.zone, zones = HH.options && HH.options.touchStyle === 'zones';
    if (zones && z) {
      const pr = pad.getBoundingClientRect(), lx = x - pr.left, ly = y - pr.top;
      if (lx >= z.x && lx <= z.x + z.w && ly >= z.y && ly <= z.y + z.h) {
        const p = I.zoneAt(lx, ly);
        return p ? p.el : null;
      }
    }
    for (const el of btns()) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const rad = Math.max(r.width, r.height) / 2;
      const d = Math.hypot(x - cx, y - cy);
      // generous hit area: 1.35x radius, nearest wins
      if (d < rad * 1.35 && d < bestD) { best = el; bestD = d; }
    }
    return best;
  };
  const inDpadZone = (x, y) => {
    const z = document.getElementById('dpadZone');
    if (!z) return false;
    const r = z.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const refreshButtons = () => {
    const on = {};
    for (const el of T.buttons.values()) if (el) on[el.dataset.btn] = true;
    for (const el of btns()) el.classList.toggle('down', !!on[el.dataset.btn]);
    for (const k of ['A', 'B', 'C', 'start']) {
      if (on[k] && !I.touch[k]) { I.touchTap[k] = true; I.vibrate(10); }
      I.touch[k] = !!on[k];
    }
    I.drawZones();
  };
  const setDpad = (dx, dy) => {
    const dead = 12;
    const d = Math.hypot(dx, dy);
    let u = false, dn = false, l = false, r = false;
    I.touchVec = I.tilt(dx, dy, dead, 30);
    if (d > dead) {
      if (!(HH.game && HH.game.diagonal)) { // classic: 4-way, dominant axis wins (no flicker between axes)
        if (Math.abs(dx) > Math.abs(dy)) { r = dx > 0; l = dx < 0; } else { dn = dy > 0; u = dy < 0; }
        I.touch.up = u; I.touch.down = dn; I.touch.left = l; I.touch.right = r;
        if (T.knobEl) { const m = Math.min(d, 34), k = m / d; T.knobEl.style.transform = 'translate(' + (dx * k) + 'px, ' + (dy * k) + 'px)'; }
        return;
      }
      const ang = Math.atan2(dy, dx); // -pi..pi, 0 = right
      const oct = Math.round(ang / (Math.PI / 4)); // -4..4
      const map = { 0: 'r', 1: 'dr', 2: 'd', 3: 'dl', 4: 'l', '-4': 'l', '-3': 'ul', '-2': 'u', '-1': 'ur' };
      const s = map[oct];
      u = s.includes('u'); dn = s.includes('d'); l = s.includes('l'); r = s.includes('r');
    }
    I.touch.up = u; I.touch.down = dn; I.touch.left = l; I.touch.right = r;
    if (T.knobEl) {
      const m = Math.min(d, 34), k = d > 0 ? m / d : 0;
      T.knobEl.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    }
  };

  // A lift the browser never reported (a notification, a system swipe, the page losing focus) would
  // leave the pad holding a finger that is gone, and ignore every new touch: so a first finger on the
  // screen, every finger lifted, or the game losing focus lets go of them all, and a new touch on the
  // pad takes it over.
  const releaseDpad = () => {
    T.dpad = null; setDpad(0, 0);
    if (T.dpadEl) T.dpadEl.classList.remove('on');
    const z = document.getElementById('dpadZone'); if (z) z.classList.remove('active');
  };
  I.resetTouch = function () {
    if (!T.dpad && !T.buttons.size) return;
    if (T.dpad) releaseDpad();
    if (T.buttons.size) { T.buttons.clear(); refreshButtons(); }
  };
  const onDown = (e) => {
    e.preventDefault();
    if (e.isPrimary) I.resetTouch(); // the only finger down: anything still held is a lost lift
    I.lastDevice = 'touch';
    if (HH.requestWakeLock) HH.requestWakeLock();
    if (HH.audio && HH.audio.unlock) HH.audio.unlock();
    const x = e.clientX, y = e.clientY;
    const b = hitButton(x, y);
    try { pad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (b) { for (const [id, el] of T.buttons) if (el === b) T.buttons.delete(id); T.buttons.set(e.pointerId, b); refreshButtons(); return; }
    if (inDpadZone(x, y)) {
      if (T.dpad) releaseDpad(); // a new thumb on the pad takes over from one still held
      T.dpad = { id: e.pointerId, cx: x, cy: y };
      if (T.dpadEl) {
        const pr = pad.getBoundingClientRect();
        T.dpadEl.style.left = (x - pr.left) + 'px';
        T.dpadEl.style.top = (y - pr.top) + 'px';
        T.dpadEl.classList.add('on');
      }
      const z = document.getElementById('dpadZone'); if (z) z.classList.add('active');
      setDpad(0, 0);
    }
  };
  const onMove = (e) => {
    if (T.dpad && e.pointerId === T.dpad.id) {
      e.preventDefault();
      let dx = e.clientX - T.dpad.cx, dy = e.clientY - T.dpad.cy;
      const d = Math.hypot(dx, dy), maxR = 44;
      if (d > maxR) { // centre follows the thumb so direction changes stay quick
        T.dpad.cx += dx * (1 - maxR / d); T.dpad.cy += dy * (1 - maxR / d);
        dx = e.clientX - T.dpad.cx; dy = e.clientY - T.dpad.cy;
        if (T.dpadEl) {
          const pr = pad.getBoundingClientRect();
          T.dpadEl.style.left = (T.dpad.cx - pr.left) + 'px';
          T.dpadEl.style.top = (T.dpad.cy - pr.top) + 'px';
        }
      }
      setDpad(dx, dy);
    } else if (T.buttons.has(e.pointerId)) {
      e.preventDefault();
      const b = hitButton(e.clientX, e.clientY);
      if (b !== T.buttons.get(e.pointerId)) { T.buttons.set(e.pointerId, b); refreshButtons(); }
    }
  };
  const onUp = (e) => {
    if (T.dpad && e.pointerId === T.dpad.id) releaseDpad();
    if (T.buttons.has(e.pointerId)) { T.buttons.delete(e.pointerId); refreshButtons(); }
  };
  pad.addEventListener('pointerdown', onDown, { passive: false });
  pad.addEventListener('pointermove', onMove, { passive: false });
  pad.addEventListener('pointerup', onUp);
  pad.addEventListener('pointercancel', onUp);
  pad.addEventListener('lostpointercapture', onUp);
  // every finger off the screen: nothing can still be held
  const allUp = (e) => { if (e.touches && e.touches.length === 0) I.resetTouch(); };
  document.addEventListener('touchend', allUp, { capture: true });
  document.addEventListener('touchcancel', allUp, { capture: true });

  // Swipe down from the HUD opens the inventory; tap the play area to advance text.
  const hud = document.getElementById('screen');
  if (hud) {
    let sw = null;
    hud.addEventListener('pointerdown', (e) => { sw = { id: e.pointerId, y: e.clientY, x: e.clientX, t: performance.now() }; if (HH.audio && HH.audio.unlock) HH.audio.unlock(); });
    hud.addEventListener('pointermove', (e) => {
      if (sw && e.pointerId === sw.id && e.clientY - sw.y > 28 && HH.layout && e.clientY - sw.y > Math.abs(e.clientX - sw.x)) {
        const r = hud.getBoundingClientRect();
        if (sw.y - r.top < r.height * (HH.layout.hudFrac || 0.27)) I.tap('start');
        sw = null;
      }
    });
    hud.addEventListener('pointerup', () => { sw = null; });
  }
  // Block scrolling, zooming and selection gestures anywhere in the app.
  const stop = (e) => { e.preventDefault(); };
  document.addEventListener('gesturestart', stop, { passive: false });
  document.addEventListener('dblclick', stop, { passive: false });
  document.addEventListener('touchmove', (e) => { if (!e.target.closest || !e.target.closest('.scrollable')) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest || !e.target.closest('textarea,input')) e.preventDefault(); });
  // CONTROLS set to KEYS hides the touch pad. A finger on the screen then shows a button for a few
  // seconds that sets CONTROLS back to AUTO, so a touch-only device is never stuck (a stray touch
  // on a laptop only shows the button)
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && HH.options && HH.options.controls === 'keys') I.offerTouch(); }, { capture: true });
}
I.RESCUE_MS = 5000;
I.offerTouch = function () {
  let b = document.getElementById('touchRescue');
  if (!b) {
    b = document.createElement('button');
    b.id = 'touchRescue'; b.type = 'button';
    b.textContent = 'USE TOUCH CONTROLS';
    b.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:50;font:bold 17px sans-serif;letter-spacing:1px;white-space:nowrap;padding:16px 22px;border-radius:10px;border:2px solid #fff;background:#1d6fb8;color:#fff;touch-action:manipulation;-webkit-user-select:none;user-select:none';
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      HH.options.controls = 'auto';
      if (HH.saveOptions) HH.saveOptions();
      if (HH.applyOptions) HH.applyOptions(); else if (HH.gfx && HH.gfx.layout) HH.gfx.layout();
      I.hideOfferTouch();
    });
    document.body.appendChild(b);
  }
  b.style.display = 'block';
  clearTimeout(I.rescueT); I.rescueT = setTimeout(I.hideOfferTouch, I.RESCUE_MS);
};
I.hideOfferTouch = function () { const b = document.getElementById('touchRescue'); if (b) b.style.display = 'none'; clearTimeout(I.rescueT); };

let wakeLock = null;
HH.requestWakeLock = function () {
  if (wakeLock || !navigator.wakeLock) return;
  navigator.wakeLock.request('screen').then((l) => { wakeLock = l; l.addEventListener('release', () => { wakeLock = null; }); }).catch(() => { /* not allowed */ });
};

I.setup = function () {
  setupKeyboard();
  setupTouch();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { wakeLock = null; HH.requestWakeLock(); }
    else { I.clear(); if (HH.onHide) HH.onHide(); }
  });
};

})(globalThis.HH = globalThis.HH || {});
