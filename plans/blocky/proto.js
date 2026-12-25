// Blocky mode preview (prototype, not part of the build). Injected into the page by
// tests/out/_blocky.mjs. Draws the current screen the Blocky way onto the game canvas:
//  - the playfield as 32x22 blocks of 8x8 game pixels (one tile = 2x2 blocks), each block taking the
//    commonest colour of the real art under it, matched to the nearest of 16 colours
//  - sprites as 8x8 one-colour shapes of 2x2 game pixels: the hero, sword, fire, hearts and pickups
//    drawn by hand; foes and folk shrunk from their Classic art automatically, in their main colour
//  - fire: one block shape that swaps red and orange every 8 frames
(function (HH) {
'use strict';
const B = HH.blocky = {};
// our own 16 colours, bright and flat like the early consoles
B.PAL = {
  black: '#000000', dgray: '#4a4a4a', lgray: '#a4a4a4', white: '#ececec',
  red: '#c8302c', orange: '#e87c20', yellow: '#ecd040', tan: '#d4ac70',
  brown: '#a0642c', lgreen: '#88d058', green: '#3c9c38', dgreen: '#1c5828',
  lblue: '#70b8f4', blue: '#2c4cc8', purple: '#8c44c4', dbrown: '#5a3418',
};
const NAMES = Object.keys(B.PAL);
const RGB = Object.fromEntries(NAMES.map(n => [n, [1, 3, 5].map(i => parseInt(B.PAL[n].slice(i, i + 2), 16))]));
// nearest by the "redmean" weighted distance, close to how the eye judges colour
B.nearest = function (r, g, b) {
  let best = 'black', bd = 1e12;
  for (const n of NAMES) {
    const [R, G, Bl] = RGB[n], rm = (r + R) / 2, dr = r - R, dg = g - G, db = b - Bl;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bd) { bd = d; best = n; }
  }
  return best;
};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- the playfield ----------
// one 8x8 block: the commonest palette colour of its 64 pixels
// (a solid tile, such as a statue or a tree, fills its whole 2x2 with its own main colour, the
// commonest one that is not the floor's, so small solid things never vanish into the floor)
const top = (n, skip) => (Object.entries(n).filter(([k]) => k !== skip).sort((a, b) => b[1] - a[1])[0] || [skip])[0];
B.blocks = function (src, room) {
  const W = src.width / 8, H = src.height / 8, d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, out = [], all = {};
  const count = (x0, y0, w, h) => {
    const n = {};
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const i = (y * src.width + x) * 4, c = B.nearest(d[i], d[i + 1], d[i + 2]);
      n[c] = (n[c] || 0) + 1;
    }
    return n;
  };
  for (let by = 0; by < H; by++) for (let bx = 0; bx < W; bx++) { const n = count(bx * 8, by * 8, 8, 8), c = top(n); out.push(c); all[c] = (all[c] || 0) + 1; }
  const floor = top(all);
  if (room) for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (!HH.world.tt(room.get(tx, ty)).solid) continue;
    const c = top(count(tx * 16, ty * 16, 16, 16), floor);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out[(ty * 2 + dy) * W + tx * 2 + dx] = c;
  }
  return { W, H, c: out, floor };
};
// a sprite the same colour as what it stands on takes a partner colour instead
const PARTNER = { lgreen: 'white', green: 'yellow', dgreen: 'lgreen', blue: 'lblue', lblue: 'white', red: 'orange', orange: 'yellow', brown: 'tan', dbrown: 'tan',
  tan: 'white', dgray: 'lgray', lgray: 'white', black: 'white', white: 'yellow', yellow: 'white', purple: 'white' };
B.contrast = (col, under) => col === under ? PARTNER[col] : col;

// ---------- sprites ----------
// hand-drawn 8x8 shapes; '1' is the sprite's colour, '2' a second colour where the hand art allows one
const ART = {
  hero_down: ['..1111..', '.111111.', '.1.11.1.', '..1111..', '.111111.', '1.1111.1', '..1..1..', '.11..11.'],
  hero_up: ['..1111..', '.111111.', '.111111.', '..1111..', '.111111.', '1.1111.1', '..1..1..', '.11..11.'],
  sword_up: ['...1....', '..111...', '.1.1.1..', '...1....', '...1....', '..111...', '...1....', '...1....'],
  heart: ['........', '.11.11..', '1111111.', '1111111.', '.11111..', '..111...', '...1....', '........'],
  shell: ['........', '..1.1...', '.11111..', '1.1.1.1.', '1111111.', '.11111..', '..111...', '........'],
  key: ['..11....', '.1..1...', '.1..1...', '..11....', '...1....', '...11...', '...1....', '...11...'],
  bomb: ['.....1..', '....1...', '..111...', '.11111..', '1111111.', '1111111.', '.11111..', '..111...'],
  fire: ['...1....', '..11..1.', '..111.1.', '.11211..', '.12221..', '1122211.', '1122211.', '.111111.'],
};
B.art = function (ctx, name, x, y, col, col2) {
  const a = ART[name];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const ch = a[r][c];
    if (ch === '.') continue;
    ctx.fillStyle = B.PAL[ch === '2' && col2 ? col2 : col];
    ctx.fillRect(x + c * 2, y + r * 2, 2, 2);
  }
};
// an entity's Classic art shrunk to an 8x8 shape in its main colour (outlines and black ignored)
const shapeCache = new Map(), OUTLINE = { black: 1, dgray: 1, dbrown: 1 };
B.shapeOf = function (e) {
  const c = mk(32, 32), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const inv = e.inv, st = e.stun; e.inv = 0; e.stun = 0;
  e.draw(g, 8 - e.x, 8 - e.y);
  e.inv = inv; e.stun = st;
  const d = g.getImageData(8, 8, 16, 16).data, n = {}, dark = {}, on = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = (y * 16 + x) * 4;
    if (d[i + 3] < 128) continue;
    const k = B.nearest(d[i], d[i + 1], d[i + 2]);
    on.push([x, y]);
    (OUTLINE[k] ? dark : n)[k] = ((OUTLINE[k] ? dark : n)[k] || 0) + 1;
  }
  // the darkest colours are outlines: a sprite takes them only when it has nothing brighter
  const col = (Object.entries(n).sort((a, b) => b[1] - a[1])[0] || Object.entries(dark).sort((a, b) => b[1] - a[1])[0] || ['white'])[0];
  // an 8x8 cell is on when at least two of its four pixels are
  const cnt = new Array(64).fill(0);
  for (const [x, y] of on) cnt[(y >> 1) * 8 + (x >> 1)]++;
  return { col, cells: cnt.map(v => v >= 2) };
};
B.drawShape = function (ctx, sh, x, y) {
  ctx.fillStyle = B.PAL[sh.col];
  sh.cells.forEach((v, k) => { if (v) ctx.fillRect(x + (k & 7) * 2, y + (k >> 3) * 2, 2, 2); });
};

// ---------- the whole screen ----------
B.render = function (opts) {
  opts = opts || {};
  const G = HH.game, ctx = HH.gfx.ctx, hy = HH.hudH, f = HH.frame;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 256, hy + 176);
  // playfield
  const bl = B.blocks(G.room.canvas(f), G.room), under = (x, y) => bl.c[Math.max(0, Math.min(bl.H - 1, (y + 8) >> 3)) * bl.W + Math.max(0, Math.min(bl.W - 1, (x + 8) >> 3))];
  bl.c.forEach((c, k) => { ctx.fillStyle = B.PAL[c]; ctx.fillRect((k % bl.W) * 8, hy + ((k / bl.W) | 0) * 8, 8, 8); });
  // fires: one block shape, red and orange swapping every 8 frames
  const hot = (f >> 3) & 1;
  for (const [x, y] of opts.fires || []) B.art(ctx, 'fire', x, hy + y, hot ? 'red' : 'orange', hot ? 'orange' : 'yellow');
  // things on the ground and foes
  for (const e of G.ents) {
    if (e.dead || e.hidden) continue;
    const x = Math.round(e.x), y = Math.round(e.y) + hy;
    const kind = e.pick || e.item || e.kind;
    if (kind === 'heart') { B.art(ctx, 'heart', x, y, 'red'); continue; }
    if (kind === 'shell' || kind === 'shell5') { B.art(ctx, 'shell', x, y, kind === 'shell' ? 'yellow' : 'lblue'); continue; }
    if (kind === 'key') { B.art(ctx, 'key', x, y, 'yellow'); continue; }
    if (kind === 'bomb') { B.art(ctx, 'bomb', x, y, 'blue'); continue; }
    if (!e.draw) continue;
    const key = e.type || e.item || e;
    let sh = shapeCache.get(key);
    if (!sh) { sh = B.shapeOf(e); shapeCache.set(key, sh); }
    B.drawShape(ctx, Object.assign({}, sh, { col: B.contrast(sh.col, under(e.x, e.y)) }), x, y);
    if (e.shop && e.shop.price) { const t = String(e.shop.price); HH.gfx.text(ctx, t, x + 8 - HH.gfx.textW(t) / 2, y + 20, 'w'); }
  }
  // the hero and the sword, an arrow pointing where it strikes
  const p = G.player;
  if (!B.heroCol) { const d = p.dir; p.dir = 'down'; B.heroCol = B.shapeOf(p).col; p.dir = d; } // measured facing down, where the tunic shows
  B.art(ctx, p.dir === 'up' ? 'hero_up' : 'hero_down', Math.round(p.x), hy + Math.round(p.y), B.contrast(B.heroCol, under(p.x, p.y)));
  if (opts.sword) B.art(ctx, 'sword_up', Math.round(p.x), hy + Math.round(p.y) - 16, 'white');
  // the HUD: blocks and the game's own pixel font
  ctx.fillStyle = B.PAL.black; ctx.fillRect(0, 0, 256, hy);
  const s = G.s;
  for (let k = 0; k < Math.ceil(s.maxHp / 16); k++) B.art(ctx, 'heart', 152 + (k % 8) * 12, 12 + ((k / 8) | 0) * 12, s.hp >= (k + 1) * 16 ? 'red' : 'dgray');
  B.art(ctx, 'shell', 8, 10, 'yellow'); HH.gfx.text(ctx, 'X' + String(s.shells).padStart(3, '0'), 28, 14, 'w');
  B.art(ctx, 'key', 8, 26, 'yellow'); HH.gfx.text(ctx, 'X' + String(s.keys || 0).padStart(2, '0'), 28, 30, 'w');
  B.art(ctx, 'bomb', 8, 42, 'blue'); HH.gfx.text(ctx, 'X' + String(s.bombs || 0).padStart(2, '0'), 28, 46, 'w');
  ctx.fillStyle = B.PAL.dgray; ctx.fillRect(88, 8, 20, 22); ctx.fillRect(116, 8, 20, 22);
  ctx.fillStyle = B.PAL.black; ctx.fillRect(90, 10, 16, 18); ctx.fillRect(118, 10, 16, 18);
  B.art(ctx, 'sword_up', 119, 11, 'white');
  if (opts.say) { ctx.fillStyle = '#000'; ctx.fillRect(0, hy + 176 - 22, 256, 22); HH.gfx.text(ctx, opts.say, 8, hy + 176 - 16, 'w'); }
};
})(window.HH);
