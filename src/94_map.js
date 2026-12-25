// The world map (pause menu, the grid's last slot): two layers of the 32x16 isles.
// SURFACE: the screens you have walked, coloured by land, with each vault's outline drawn over the
// land it lies under (only the rooms you have explored, or all of them once you hold that vault's map).
// BELOW: the same rooms as the underground sees them, with their doors, the caves you have entered,
// open hatches and cleared skylights; the land above shows faintly where you have walked.
// The vault map in the HUD shows the land above each room as well.
(function (HH) {
'use strict';
const Gm = HH.game, U = HH.under, g = () => HH.gfx;
const LAND = { meadow: 'l2', forest: 'l3', highland: 's3', graveyard: 'v2', lake: 'b2', desert: 's2', volcano: 'r3', summit: 'n2', swamp: 't3' };
const DIM = { meadow: 'l4', forest: 'l4', highland: 's5', graveyard: 'v3', lake: 't4', desert: 's4', volcano: 'r4', summit: 'n3', swamp: 't4' };
const CELL = 7, X0 = 16, Y0 = 24;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// every vault room the hero knows: { 'x,y' screen: { n, k, seen, boss } }
U.known = function () {
  const Q = Gm.Q, s = Gm.s, out = {};
  for (const [n, def] of Object.entries((Q && Q.vaults) || {})) {
    if (!def.under || !Q.dungeons[n]) continue;
    const mapped = !!s.flags['map:' + n];
    for (const k of U.mainRooms(def)) {
      const seen = !!s.visited['v' + n + ':' + k];
      if (!seen && (!mapped || def.rooms[k].drop)) continue;
      out[U.screenOf(def, k).join(',')] = { n: +n, k, seen, boss: !!def.rooms[k].boss };
    }
  }
  return out;
};
// where the hero is, as a screen of the 32x16 grid
U.here = function () {
  if (Gm.vault && Gm.room && (Gm.room.kind === 'dungeon' || Gm.room.kind === 'cellar')) {
    const r = Gm.room.kind === 'cellar' ? Gm.room.from : { x: Gm.room.rx, y: Gm.room.ry };
    const k = r.x + ',' + r.y;
    return U.screenOf(Gm.vault.def, HH.floors ? HH.floors.local(k).join(',') : k); // another floor: the same footprint
  }
  if (Gm.area !== 'ow' && Gm.cave && Gm.cave.ret) return [Gm.cave.ret.sx, Gm.cave.ret.sy];
  return [Gm.sx, Gm.sy];
};

HH.states.map = {
  enter(from) {
    this.t = 0; this.from = from || 'menu';
    this.tab = Gm.area === 'ow' ? 'up' : 'down';
  },
  update() {
    this.t++;
    const i = HH.input;
    if ((i.pressed.B || i.pressed.start) && this.t > 4) { HH.setState(this.from === 'play' ? 'play' : 'menu', 'map'); return; }
    if (this.t > 4) { // SURFACE is the left tab, BELOW the right one; A swaps them
      const to = i.rep('left') || i.nav.prev ? 'up' : i.rep('right') || i.nav.next ? 'down' : i.pressed.A ? (this.tab === 'up' ? 'down' : 'up') : this.tab;
      if (to !== this.tab) { this.tab = to; HH.sfx && HH.sfx('select'); }
    }
  },
  render() {
    Gm.render();
    const ctx = g().ctx, hy = HH.hudH, G = g(), Q = Gm.Q, s = Gm.s, M = Q.macro, up = this.tab === 'up';
    G.fillRect(ctx, 0, hy, 256, 176, 'k');
    G.text(ctx, 'WORLD MAP', 8, hy + 4, 'y1');
    { // tabs, right-aligned
      const T = [['up', 'SURFACE'], ['down', 'BELOW']];
      let tx = 252 - T.reduce((a, [, n]) => a + G.textW(n), 0) - 8;
      for (const [t, n] of T) { G.text(ctx, n, tx, hy + 4, this.tab === t ? 'w' : 'g3'); if (this.tab === t) G.fillRect(ctx, tx, hy + 13, G.textW(n), 1, 't1'); tx += G.textW(n) + 8; }
    }
    const known = U.known(), y0 = hy + Y0;
    const at = (x, y) => [X0 + x * CELL, y0 + y * CELL];
    G.fillRect(ctx, X0 - 2, y0 - 2, M.cols * CELL + 3, M.rows * CELL + 3, 'g4');
    G.fillRect(ctx, X0 - 1, y0 - 1, M.cols * CELL + 1, M.rows * CELL + 1, 'k');
    for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) {
      const seen = s.visited['ow:' + x + ',' + y], b = M.biome[y][x], [cx, cy] = at(x, y);
      if (seen) G.fillRect(ctx, cx, cy, CELL - 1, CELL - 1, up ? LAND[b] : DIM[b]);
      else if (up) G.fillRect(ctx, cx + 2, cy + 2, 2, 2, 'g4');
    }
    if (up) {
      // vault outlines over the land: an edge wherever a known room meets anything else
      for (const [c, r] of Object.entries(known)) {
        const [x, y] = c.split(',').map(Number), [cx, cy] = at(x, y);
        const same = (dx, dy) => { const o = known[(x + dx) + ',' + (y + dy)]; return o && o.n === r.n; };
        const col = r.boss && Gm.compassMarks(r.n, r.k) ? 'r2' : 'p1';
        if (!same(0, -1)) G.fillRect(ctx, cx - 1, cy - 1, CELL + 1, 1, col);
        if (!same(0, 1)) G.fillRect(ctx, cx - 1, cy + CELL - 1, CELL + 1, 1, col);
        if (!same(-1, 0)) G.fillRect(ctx, cx - 1, cy - 1, 1, CELL + 1, col);
        if (!same(1, 0)) G.fillRect(ctx, cx + CELL - 1, cy - 1, 1, CELL + 1, col);
      }
      // vault doors you have seen
      for (const [n, a] of Object.entries(Q.dungeons)) if (s.visited['ow:' + a[0] + ',' + a[1]]) { const [cx, cy] = at(a[0], a[1]); G.fillRect(ctx, cx + 2, cy + 2, 2, 2, s.flags['done:' + n] ? 'y2' : 'k'); }
    } else {
      // rooms, then the doors between known rooms
      for (const [c, r] of Object.entries(known)) {
        const [x, y] = c.split(',').map(Number), [cx, cy] = at(x, y);
        const blink = r.boss && Gm.compassMarks(r.n, r.k) && (HH.frame >> 3) & 1;
        G.fillRect(ctx, cx, cy, CELL - 1, CELL - 1, blink ? 'r2' : r.seen ? 'b2' : 'b4');
        const def = Q.vaults[r.n];
        if (r.k === def.entry.join(',')) G.fillRect(ctx, cx + 2, cy + 2, 2, 2, 'y2');
        const tab = HH.dungeon.doorTable(def), [rx, ry] = r.k.split(',').map(Number);
        for (const d of ['right', 'down']) {
          const kind = tab[r.k + ',' + d];
          if (!kind || kind === 'w' || (kind === 'b' && !s.flags[HH.dungeon.doorKey(r.n, rx, ry, d)])) continue;
          if (!known[(x + DIRS[d][0]) + ',' + (y + DIRS[d][1])]) continue;
          if (d === 'right') G.fillRect(ctx, cx + CELL - 1, cy + 2, 1, 2, 'b1'); else G.fillRect(ctx, cx + 2, cy + CELL - 1, 2, 1, 'b1');
        }
      }
      // caves entered: each is one room under its own screen
      for (const [id, c] of Object.entries(Q.caves)) if (s.visited['c:' + id]) { const [cx, cy] = at(c.at[0], c.at[1]); G.fillRect(ctx, cx + 1, cy + 1, 4, 4, 'o1'); }
      // open hatches and cleared skylights
      for (const [n, def] of Object.entries(Q.vaults)) {
        const u = def.under;
        if (!u) continue;
        if (u.ladder && s.flags['hatch:' + n]) { const [cx, cy] = at(...u.ladder.at); G.fillRect(ctx, cx + 1, cy + 1, 1, 4, 's2'); G.fillRect(ctx, cx + 4, cy + 1, 1, 4, 's2'); }
        if (u.sky && s.flags['sky:' + n]) { const [cx, cy] = at(...u.sky.at); G.fillRect(ctx, cx + 1, cy + 1, 4, 1, 'y1'); }
      }
    }
    // you are here
    const [hx, hy2] = U.here(), [px, py] = at(hx, hy2);
    if ((this.t >> 4) & 1) G.fillRect(ctx, px + 1, py + 1, CELL - 3, CELL - 3, 'w');
    else { G.fillRect(ctx, px - 1, py - 1, CELL + 1, 1, 'w'); G.fillRect(ctx, px - 1, py + CELL - 1, CELL + 1, 1, 'w'); G.fillRect(ctx, px - 1, py - 1, 1, CELL + 1, 'w'); G.fillRect(ctx, px + CELL - 1, py - 1, 1, CELL + 1, 'w'); }
    // key
    const ly = y0 + M.rows * CELL + 6;
    if (up) {
      G.fillRect(ctx, 16, ly + 1, 5, 5, 'p1'); G.fillRect(ctx, 17, ly + 2, 3, 3, 'k'); G.tiny(ctx, 'A VAULT BELOW', 24, ly, 'g2');
      G.fillRect(ctx, 96, ly + 2, 2, 2, 'k'); G.fillRect(ctx, 95, ly + 1, 4, 4, 'g3'); G.fillRect(ctx, 96, ly + 2, 2, 2, 'k'); G.tiny(ctx, 'VAULT DOOR', 102, ly, 'g2');
    } else {
      G.fillRect(ctx, 16, ly + 1, 5, 5, 'b2'); G.tiny(ctx, 'EXPLORED', 24, ly, 'g2');
      G.fillRect(ctx, 64, ly + 1, 5, 5, 'b4'); G.tiny(ctx, 'FROM A MAP', 72, ly, 'g2');
      G.fillRect(ctx, 120, ly + 1, 5, 5, 'o1'); G.tiny(ctx, 'CAVE', 128, ly, 'g2');
    }
    G.tiny(ctx, HH.input.usingKeys && HH.input.usingKeys() ? 'ARROWS: SURFACE OR BELOW   ESC: BACK' : 'LEFT OR RIGHT: SURFACE OR BELOW   B: BACK', 16, ly + 10, 'g3');
  },
};

// the map's place in the pause menu: the grid's empty last slot
const menu = HH.states.menu, IT = HH.items;
const mapSlot = () => IT.BSLOTS.indexOf('');
const update0 = menu.update;
menu.update = function () {
  const i = HH.input;
  if (!HH.dialogOpen && !this.ask && this.zone === 'items' && this.sel === mapSlot() && i.pressed.A && this.t > 4) { HH.setState('map', 'menu'); return; }
  update0.call(this);
};
const enter0 = menu.enter;
menu.enter = function (from) {
  const keep = from === 'map' ? { zone: this.zone, sel: this.sel } : null;
  enter0.call(this, from);
  if (keep) Object.assign(this, keep);
};
const render0 = menu.render;
menu.render = function () {
  render0.call(this);
  const k = mapSlot();
  if (k < 0) return;
  const ctx = g().ctx, hy = HH.hudH, G = g();
  const GR = IT.grid(hy), [x, y] = GR.xy(k), tight = GR.rows > 3;
  G.draw(ctx, 'i_map', x + 4, y + 2, 'teal');
  if (this.zone === 'items' && this.sel === k) {
    if ((this.t >> 3) & 1) { ctx.strokeStyle = G.col('t1'); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y - (tight ? 0.5 : 1.5), 23, tight ? 20 : 22); }
    // the box on the left names the slot under the cursor
    G.fillRect(ctx, 0, hy + 20, 112, 66, 'k');
    G.fillRect(ctx, 16, hy + 22, 28, 28, 'g4'); G.fillRect(ctx, 17, hy + 23, 26, 26, 'k');
    G.draw(ctx, 'i_map', 22, hy + 28, 'teal');
    G.text(ctx, 'WORLD MAP', 8, hy + 56, 'w');
    G.text(ctx, 'OPEN WITH A', 8, hy + 66, 'g3');
  }
};

// caves the hero has stood in show on the map below
const enterCave0 = Gm.enterCave;
Gm.enterCave = function (door) { if (Gm.s && door && door.ref) Gm.s.visited['c:' + door.ref] = 1; return enterCave0.call(this, door); };

// the vault map in the HUD: the land above each room (where the hero has walked) under the rooms
const dmap0 = Gm.drawDungeonMap;
Gm.drawDungeonMap = function (ctx, x, y) {
  const v = Gm.vault;
  if (!v || !v.def.under || (HH.floors && HH.floors.here() !== 0)) { dmap0.call(this, ctx, x, y); return; } // other floors lie under no land
  const G = HH.gfx, fill = G.fillRect;
  let first = true;
  // draw the land right after the background the original paints first
  G.fillRect = function (c, fx, fy, w, h, col) {
    fill.call(G, c, fx, fy, w, h, col);
    if (!first) return;
    first = false;
    const M = Gm.Q.macro, [ox, oy] = v.def.under.at;
    for (let ry = 0; ry < 8; ry++) for (let rx = 0; rx < 8; rx++) {
      const wx = ox + rx, wy = oy + ry;
      if (wx >= M.cols || wy >= M.rows || !Gm.s.visited['ow:' + wx + ',' + wy]) continue;
      fill.call(G, c, x + rx * 8, y + ry * 4, 8, 4, DIM[M.biome[wy][wx]]);
    }
  };
  try { dmap0.call(this, ctx, x, y); } finally { G.fillRect = fill; }
};

})(globalThis.HH = globalThis.HH || {});
