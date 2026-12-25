// Blocky graphics mode: the look of the earliest home consoles, built on top of the Classic layer.
// Nothing about play changes; only how Classic's drawing calls come out:
//  - every colour snaps to our own 16 (C() in 20_gfx asks G.snap), so the HUD, menus, Field Notes
//    and the card game turn Blocky with no change of their own
//  - the playfield becomes 32x22 blocks of 8x8 pixels: each block takes the commonest colour under
//    it, and a solid tile (a statue, a tree, a pot) fills its whole 2x2 with its own main colour, the
//    commonest one that is not the floor's, so small solid things never melt into the ground
//  - sprites are 8x8 shapes at 2x2 pixels in one colour: hand drawn here by sprite name (ART), or
//    until then shrunk from the Classic art. The colour comes from the sprite's own palette (its
//    commonest colour that is not an outline), so tunics, foes and pickups keep their identity
//  - a sprite the same colour as the block under it takes a partner colour, so it never vanishes
//  - fire is a two-colour block: red and orange trade places each frame of the flame
//  - the font is bold (strokes two pixels wide, letters 7 pixels apart; G.adv and G.wrap follow)
(function (HH) {
'use strict';
const G = HH.gfx;
const B = HH.blocky = { on: false };

B.PAL = {
  black: '#000000', dgray: '#4a4a4a', lgray: '#a4a4a4', white: '#ececec',
  red: '#c8302c', orange: '#e87c20', yellow: '#ecd040', tan: '#d4ac70',
  brown: '#a0642c', lgreen: '#88d058', green: '#3c9c38', dgreen: '#1c5828',
  lblue: '#70b8f4', blue: '#2c4cc8', purple: '#8c44c4', dbrown: '#5a3418',
};
const NAMES = Object.keys(B.PAL);
const RGB = NAMES.map(n => [1, 3, 5].map(i => parseInt(B.PAL[n].slice(i, i + 2), 16)));
// nearest by the "redmean" weighted distance, close to how the eye judges colour; memoised by rgb
const near = new Map();
B.nearest = function (r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  let n = near.get(key);
  if (n) return n;
  let bd = Infinity;
  for (let i = 0; i < NAMES.length; i++) {
    const [R, Gr, Bl] = RGB[i], rm = (r + R) / 2, dr = r - R, dg = g - Gr, db = b - Bl;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bd) { bd = d; n = NAMES[i]; }
  }
  near.set(key, n);
  return n;
};
// a '#rrggbb' (or '#rgb') colour to its Blocky name; anything else (rgba, gradients) is left alone
const hexName = (c) => {
  if (typeof c !== 'string' || c[0] !== '#') return null;
  if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
  if (c.length !== 7) return null;
  return B.nearest(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16));
};
// a stair tile's way: 1 up (a cellar's stair, a vault's stair to the floor above), -1 down, 0 not a stair
B.stairDir = (k, room) => k === 'fup' || (k === 'dstairs' && room.kind === 'cellar') ? 1 : k === 'fdown' || k === 'dstairs' || k === 'stairs' ? -1 : 0;
B.snap = (c) => { const n = hexName(c); return n ? B.PAL[n] : c; };
const nameOf = (k) => hexName(G.col(k)) || 'white';

// a sprite the same colour as what it stands on takes its partner instead
B.PARTNER = { lgreen: 'white', green: 'yellow', dgreen: 'lgreen', blue: 'lblue', lblue: 'white', red: 'orange', orange: 'yellow', brown: 'tan', dbrown: 'tan',
  tan: 'white', dgray: 'lgray', lgray: 'white', black: 'white', white: 'yellow', yellow: 'white', purple: 'white' };
const OUTLINE = { black: 1, dgray: 1, dbrown: 1 };

// ---------- hand-drawn art: 8x8, '1' the sprite's colour, '2' its second ----------
// Shapes face down or up, or right (left is the same art flipped, as in Classic).
const ART = {
  hero_d0: ['..1111..', '.111111.', '.1.11.1.', '..1111..', '.111111.', '1.1111.1', '..1..1..', '.11..11.'],
  hero_d1: ['..1111..', '.111111.', '.1.11.1.', '..1111..', '.111111.', '1.1111.1', '..1..1..', '..1..11.'],
  hero_u0: ['..1111..', '.111111.', '.111111.', '..1111..', '.111111.', '1.1111.1', '..1..1..', '.11..11.'],
  hero_u1: ['..1111..', '.111111.', '.111111.', '..1111..', '.111111.', '1.1111.1', '..1..1..', '.11..1..'],
  hero_r0: ['...111..', '..11111.', '..111.1.', '...111..', '..1111..', '..11111.', '..1..1..', '.11..11.'],
  hero_r1: ['...111..', '..11111.', '..111.1.', '...111..', '..1111..', '..11111.', '...11...', '...111..'],
  hero_da: ['..1111..', '.111111.', '.1.11.1.', '..1111..', '.111111.', '.111111.', '..1..1..', '.11..11.'],
  hero_ua: ['..1111..', '.111111.', '.111111.', '..1111..', '.111111.', '.111111.', '..1..1..', '.11..11.'],
  hero_ra: ['...111..', '..11111.', '..111.1.', '...111..', '..111111', '..1111..', '..1..1..', '.11..11.'],
  hero_item: ['1.1111.1', '11111111', '.1.11.1.', '..1111..', '..1111..', '..1111..', '..1..1..', '.11..11.'],
  // the sword is an arrow, pointing the way it strikes
  sword: ['...1....', '..111...', '.11111..', '...1....', '...1....', '.11111..', '...1....', '...1....'],
  sword_d: ['....1111', '......11', '.....1.1', '....1..1', '...1....', '1.1.....', '.1......', '1.1.....'],
  beam: ['...1....', '..111...', '.11111..', '...1....', '...1....', '........', '........', '........'],
  arrow: ['...1....', '..111...', '.1.1.1..', '...1....', '...1....', '...1....', '..1.1...', '.1...1..'],
  heart: ['........', '.11.11..', '1111111.', '1111111.', '.11111..', '..111...', '...1....', '........'],
  container: ['........', '.11.11..', '1..1..1.', '1.....1.', '.1...1..', '..1.1...', '...1....', '........'],
  shell: ['........', '..1.1...', '.11111..', '1.1.1.1.', '1111111.', '.11111..', '..111...', '........'],
  shell5: ['........', '..1.1...', '.11111..', '1.1.1.1.', '1111111.', '.11111..', '..111...', '........'],
  key: ['..11....', '.1..1...', '.1..1...', '..11....', '...1....', '...11...', '...1....', '...11...'],
  bomb: ['.....1..', '....1...', '..111...', '.11111..', '1111111.', '1111111.', '.11111..', '..111...'],
  bomb_lit: ['.....2..', '....1...', '..111...', '.11111..', '1111111.', '1111111.', '.11111..', '..111...'],
  shard: ['...1....', '..111...', '.11111..', '1111111.', '.11111..', '..111...', '...1....', '........'],
  wisp0: ['........', '...1....', '..111...', '.11111..', '..111...', '...1....', '........', '........'],
  wisp1: ['........', '..1.1...', '...1....', '.1.1.1..', '...1....', '..1.1...', '........', '........'],
  puff: ['........', '.1...1..', '...1....', '.1.1.1..', '...1....', '.1...1..', '........', '........'],
  flame0: ['...1....', '..11..1.', '..111.1.', '.11211..', '.12221..', '1122211.', '1122211.', '.111111.'],
  flame1: ['....1...', '.1.11...', '.1.111..', '..11211.', '.12221..', '1122211.', '1122211.', '.111111.'],
  fireball0: ['........', '..1111..', '.112211.', '.122221.', '.122221.', '.112211.', '..1111..', '........'],
  fireball1: ['........', '..1111..', '.112211.', '.122221.', '.122221.', '.112211.', '..1111..', '........'],
};
// colours fixed by name, whatever the palette: [colour, second colour]
const FIXED = B.FIXED = {
  flame0: ['red', 'orange'], flame1: ['orange', 'red'], fireball0: ['red', 'orange'], fireball1: ['orange', 'red'],
  heart: ['red'], container: ['red'], bomb_lit: ['blue', 'yellow'],
};
B.ART = ART;
// a third colour for hand art, drawn with '3' (a wyrm's bone horns): by sprite name, whatever the palette
const THIRD = B.THIRD = {};

// the sprite's main colour: the commonest palette colour that is not an outline
function mainColour(s, cols) {
  const n = {}, dark = {};
  for (let i = 0; i < s.idx.length; i++) {
    const v = s.idx[i];
    if (!v || !cols[v]) continue;
    const k = nameOf(cols[v]);
    (OUTLINE[k] ? dark : n)[k] = ((OUTLINE[k] ? dark : n)[k] || 0) + 1;
  }
  const best = (o) => (Object.entries(o).sort((a, b) => b[1] - a[1])[0] || [])[0];
  return best(n) || best(dark) || 'white';
}
// Classic art shrunk to cells of 2x2 pixels: a cell is on when at least two of its four pixels are
function shrink(s) {
  const out = new Uint8Array(s.w * s.h);
  for (let y = 0; y < s.h; y += 2) for (let x = 0; x < s.w; x += 2) {
    let on = 0;
    for (let k = 0; k < 4; k++) { const xx = x + (k & 1), yy = y + (k >> 1); if (xx < s.w && yy < s.h && s.idx[yy * s.w + xx]) on++; }
    if (on < 2) continue;
    for (let k = 0; k < 4; k++) { const xx = x + (k & 1), yy = y + (k >> 1); if (xx < s.w && yy < s.h) out[yy * s.w + xx] = 1; }
  }
  return out;
}
// hand art (any size up to half the sprite's) laid out at 2x2 in a w*h grid, centred
B.fits = (a, w, h) => a.length * 2 <= h && a[0].length * 2 <= w && a.every(r => r.length === a[0].length);
function lay(a, w, h) {
  const aw = a[0].length, ah = a.length, out = new Uint8Array(w * h), ox = (w - aw * 2) >> 1, oy = (h - ah * 2) >> 1;
  for (let r = 0; r < ah; r++) for (let c = 0; c < aw; c++) {
    const ch = a[r][c];
    if (ch === '.') continue;
    for (let k = 0; k < 4; k++) { const x = ox + c * 2 + (k & 1), y = oy + r * 2 + (k >> 1); if (x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = ch === '2' ? 2 : ch === '3' ? 3 : 1; }
  }
  return out;
}

const sprCache = new Map(), colCache = new Map();
B.colourOf = function (name, pal) {
  const key = name + '|' + pal;
  let c = colCache.get(key);
  if (c) return c;
  // one colour for a whole family of frames (tusk_d0 ... tusk_r1), taken from its first frame, so a
  // foe never changes colour as it turns or steps
  const fam = name.replace(/(_[dur][0-9a]|[0-9])$/, ''), first = fam !== name && (G.SPR[fam + '_d0'] ? fam + '_d0' : G.SPR[fam + '0'] ? fam + '0' : null);
  const s = G.SPR[first || name], p = G.PAL[pal] || pal;
  c = FIXED[name] ? FIXED[name][0] : (s ? mainColour(s, Array.isArray(p) ? p : G.PAL.gray) : 'white');
  colCache.set(key, c);
  return c;
};
B.sprite = function (name, pal, flipX, rot, under) {
  const s = G.SPR[name];
  if (!s) return null;
  let col = B.colourOf(name, pal);
  if (under && col === under && !FIXED[name]) col = B.PARTNER[col] || 'white';
  const key = name + '|' + pal + '|' + (flipX ? 1 : 0) + '|' + (rot || 0) + '|' + col;
  let cv = sprCache.get(key);
  if (cv) return cv;
  const fx = FIXED[name], col2 = fx && fx[1] ? fx[1] : (B.PARTNER[col] || 'white');
  // small marks (under 12 pixels) keep their own shape in the 16 colours: shrunk, they'd be a dot or two
  if (!ART[name] && (s.w < 12 || s.h < 12)) { cv = sprite0(name, pal, flipX, rot); sprCache.set(key, cv); return cv; }
  const idx = ART[name] && B.fits(ART[name], s.w, s.h) ? lay(ART[name], s.w, s.h) : shrink(s);
  cv = G.paintIndexed(idx, [null, B.PAL[col], B.PAL[col2], B.PAL[THIRD[name] || col2]], s.w, s.h, flipX, rot || 0);
  sprCache.set(key, cv);
  return cv;
};

// ---------- the playfield ----------
const top = (n, skip) => { let b = null, bn = -1; for (const k in n) if (k !== skip && n[k] > bn) { bn = n[k]; b = k; } return b || skip; };
B.blockify = function (cx, room, f) {
  if (!B.on) return;
  const cv = cx.canvas, w = cv.width, h = cv.height, BW = w >> 3, BH = h >> 3;
  // read through a scratch canvas made for reading back, not the room's own (Chrome warns, and it's slower)
  if (!B.scratch || B.scratch.width !== w || B.scratch.height !== h) { B.scratch = G.makeCanvas(w, h); B.sctx = B.scratch.getContext('2d', { willReadFrequently: true }); }
  B.sctx.clearRect(0, 0, w, h); B.sctx.drawImage(cv, 0, 0);
  const d = B.sctx.getImageData(0, 0, w, h).data;
  const count = (x0, y0, bw, bh) => {
    const n = {};
    for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) {
      const i = (y * w + x) * 4, c = B.nearest(d[i], d[i + 1], d[i + 2]);
      n[c] = (n[c] || 0) + 1;
    }
    return n;
  };
  const out = new Array(BW * BH), all = {};
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) { const c = top(count(bx * 8, by * 8, 8, 8)); out[by * BW + bx] = c; all[c] = (all[c] || 0) + 1; }
  const floor = top(all);
  const W = HH.world;
  // tiles a town draws its own Blocky building, prop or furniture over show the ground beneath it
  const covered = new Set();
  if (room.overlay && HH.towns && HH.towns.pieces) for (const it of HH.towns.pieces(room)) {
    if (it.b) { const bw = HH.townArt.KINDS[it.b.kind].w; for (let y = 0; y < 3; y++) for (let x = 0; x < bw; x++) covered.add((it.b.y + y) * 16 + it.b.x + x); }
    else if (it.cx !== undefined && !it.water) { // every tile under the piece's sprite (a ferry's water stays water)
      const s = it.c && G.SPR[it.c[0]], w = s ? s.w : 16, h = s ? s.h : 16;
      for (let y = Math.floor((it.by - h) / 16); y <= Math.floor((it.by - 1) / 16); y++) for (let x = Math.floor((it.cx - w / 2) / 16); x <= Math.floor((it.cx + w / 2 - 1) / 16); x++) if (x >= 0 && y >= 0 && x < 16 && y < 11) covered.add(y * 16 + x);
    }
  }
  // the colour of the floor the hero walks on (plain floor tiles), found once when a tile asks for it
  let walkC = null;
  const walk = () => {
    if (walkC) return walkC;
    const n = {};
    for (let i = 0; i < 176; i++) if (room.t[i] === '_' || room.t[i] === '.') for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const v = out[(((i / 16) | 0) * 2 + dy) * BW + (i % 16) * 2 + dx]; n[v] = (n[v] || 0) + 1; }
    return (walkC = top(n) || floor);
  };
  // a ruin's walls (R1): its stone, the ground showing where stones have fallen (more on the outer ring)
  let ruinC = null;
  const ruinWall = () => {
    if (ruinC) return ruinC;
    const pl = room.pal, f = walk();
    let stone = nameOf(pl.wall[1]); if (stone === f) stone = f === 'dgray' ? 'lgray' : 'dgray';
    // the ground: the first of the region's colours that stands apart from stone and floor (never white, nor a
    // water blue, which would read as water between the stones)
    const grass = [pl.ground, pl.flora[1], pl.flora[2], pl.sand[1]].map(nameOf).find(c => c !== 'white' && c !== stone && c !== f && c !== 'blue' && c !== 'lblue') || 'green';
    return (ruinC = { stone, grass });
  };
  // a ruin's archway on the land (R1): one stone colour that stands apart from the ground and the path
  let archC = null;
  const archStone = () => {
    if (archC) return archC;
    const rs = room.pal.ruinstone || ['g2', 'g2', 'g1'], bad = new Set([floor, walk(), 'white']);
    return (archC = [nameOf(rs[1]), nameOf(rs[2]), 'tan', 'lgray', 'dgray'].find(c => !bad.has(c)) || 'lgray');
  };
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const ch = (room.hidden && room.hidden[ty * 16 + tx]) || room.t[ty * 16 + tx], p = W.tt(ch);
    if (room.ruin && ch === '#') {
      const rc = ruinWall(), outer = tx === 0 || ty === 0 || tx === 15 || ty === 10;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const h = (tx * 5 + ty * 3 + dx * 7 + dy * 11) % (outer ? 3 : 7); out[(ty * 2 + dy) * BW + tx * 2 + dx] = h === 0 ? rc.grass : rc.stone; }
      continue;
    }
    let c = null;
    if (p.solid) c = covered.has(ty * 16 + tx) && !p.water ? floor : top(count(tx * 16, ty * 16, 16, 16), floor);
    // water is always blue (lava keeps its red and orange); a tile can name its own colour
    if (p.water && c !== 'red' && c !== 'orange') c = 'blue';
    if (p.blk) c = p.blk === 'floor' ? walk() : p.blk === 'ruin' ? archStone() : p.blk;
    // in a vault: a solid tile never takes the floor's colour (statues and blocks would vanish), and its
    // stair shows: a black hole down to the cellar, a white way up out of it
    if (room.kind === 'dungeon' || room.kind === 'cellar') {
      if (p.solid && !p.water && c === walk()) c = c === 'lgray' || c === 'white' ? 'dgray' : 'lgray';
    }
    // stairs: black going down, white going up; their steps are drawn over the blocks below
    const sd = B.stairDir(p.k, room);
    if (sd) c = sd > 0 ? 'white' : 'black';
    // animated fire (braziers, lava): red and orange trade places as the tile animates
    if (p.anim) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const k = (ty * 2 + dy) * BW + tx * 2 + dx, v = c || out[k];
      if (v === 'red' || v === 'orange') out[k] = (v === 'red') === !f ? 'red' : 'orange';
      else if (c) out[k] = c;
    } else if (c) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out[(ty * 2 + dy) * BW + tx * 2 + dx] = c;
  }
  for (let k = 0; k < out.length; k++) { cx.fillStyle = B.PAL[out[k]]; cx.fillRect((k % BW) * 8, ((k / BW) | 0) * 8, 8, 8); }
  // threads: thin lines of a colour over a tile's blocks (the last water left in a drained channel or trench)
  for (let i = 0; i < 176; i++) {
    const p = W.tt(room.t[i]);
    if (p.bdraw && B.DRAW && B.DRAW[p.bdraw]) { B.DRAW[p.bdraw](cx, (i % 16) * 16, ((i / 16) | 0) * 16, p.rot || 0, B.PAL); continue; } // a tile's own Blocky drawing
    const sd = B.stairDir(W.tt((room.hidden && room.hidden[i]) || room.t[i]).k, room);
    if (sd) { // three steps, narrowing the way the stair goes (down: toward the bottom, up: toward the top)
      const x = (i % 16) * 16, y = ((i / 16) | 0) * 16;
      cx.fillStyle = B.PAL[sd > 0 ? 'dgray' : 'lgray'];
      for (let s = 0; s < 3; s++) { const w = sd > 0 ? 6 + s * 4 : 14 - s * 4; cx.fillRect(x + 8 - w / 2, y + 2 + s * 5, w, 2); }
      continue;
    }
    if (!p.threads) continue;
    const x = (i % 16) * 16, y = ((i / 16) | 0) * 16, o = (i + ((i / 16) | 0)) & 1 ? 6 : 0;
    cx.fillStyle = B.PAL[p.threads];
    cx.fillRect(x + 1 + o, y + 4, 8, 2); cx.fillRect(x + 7 - o, y + 11, 8, 2);
  }
  room.blk = { c: out, W: BW, H: BH, floor };
  B.floor = floor; // the ground's colour, for town buildings drawn next
};
// the room: blocks, then the town's buildings, props and furniture, each kept apart from the floor
let overlaying = false;
B.paint = function (cx, room, f) {
  B.blockify(cx, room, f);
  if (!room.overlay) return;
  overlaying = true;
  try { room.overlay(cx); } finally { overlaying = false; }
};
// the colour of the block under a sprite drawn at (x, y) on the game screen
B.under = function (x, y) {
  const Gm = HH.game, r = Gm && !Gm.scroll && Gm.room, b = r && r.blk;
  if (!b) return null;
  const bx = (Math.round(x) + 8) >> 3, by = (Math.round(y) - HH.hudH + 8) >> 3;
  if (bx < 0 || by < 0 || bx >= b.W || by >= b.H) return null;
  return b.c[by * b.W + bx];
};

// ---------- bold font ----------
const boldCache = new Map();
function bold(ch, col) {
  const key = ch + col;
  let cv = boldCache.get(key);
  if (cv) return cv;
  const g = glyph0(ch, col);
  if (!g) return null;
  cv = G.makeCanvas(7, 8);
  const x = cv.getContext('2d');
  x.drawImage(g, 0, 0); x.drawImage(g, 1, 0);
  boldCache.set(key, cv);
  return cv;
}

// ---------- hooks into the Classic layer ----------
const sprite0 = G.sprite, glyph0 = G.glyph, draw0 = G.draw, wrap0 = G.wrap;
let drawing = null; // the block colour under the sprite G.draw is placing
G.sprite = function (name, pal, flipX, rot) {
  if (!B.on) return sprite0.apply(this, arguments);
  return B.sprite(name, pal, flipX, rot, drawing || (overlaying ? B.floor : null));
};
G.draw = function (ctx, name, x, y, pal, flipX, rot) {
  if (!B.on || ctx !== G.ctx) return draw0.apply(this, arguments);
  drawing = B.under(x, y);
  try { draw0.apply(this, arguments); } finally { drawing = null; }
};
G.glyph = function (ch, col) { return B.on ? bold(ch, col) : glyph0(ch, col); };
G.wrap = function (str, maxChars) { return wrap0.call(this, str, B.on ? Math.floor(maxChars * 6 / G.adv) : maxChars); };

// follow the Graphics option: switching in or out clears every cache built the other way
B.sync = function () {
  const on = !!(HH.hasDOM && HH.options && HH.options.gfx === 'blocky');
  if (on === B.on) return;
  B.on = on;
  G.snap = on ? B.snap : null;
  G.adv = on ? 7 : 6;
  sprCache.clear(); colCache.clear(); boldCache.clear();
  G.clearCaches();
  const Gm = HH.game;
  if (Gm && Gm.room) { Gm.room.dirty = true; Gm.room.blk = null; }
};
const render0 = HH.render;
HH.render = function () { B.sync(); return render0.apply(this, arguments); };
})(globalThis.HH = globalThis.HH || {});
