// World: tile table, rooms (screens), render cache, collision.
(function (HH) {
'use strict';

const W = HH.world = {};

// Tile codes. solid: blocks walking. water: crossable by ladder/raft/swim. trig: step trigger.
const TT = W.TT = {
  '.': { k: 'ground' }, ',': { k: 'sand' }, '*': { k: 'flowers' },
  T: { k: 'tree', solid: 1 }, b: { k: 'bush', solid: 1, burn: 1 }, R: { k: 'rock', solid: 1 },
  W: { k: 'water', solid: 1, water: 1, anim: 1 }, C: { k: 'chasm', solid: 1, pit: 1 }, L: { k: 'bridge' }, d: { k: 'dock', dock: 1 },
  D: { k: 'door', trig: 'cave' }, S: { k: 'stairs', trig: 'stairs' }, G: { k: 'grave', solid: 1 }, Y: { k: 'statue', solid: 1 },
  // sleeping watchers before a cave mouth, and the same awake, stepped aside (H1: the Waking tune)
  '\u2617': { k: 'watcher', solid: 1 }, '\u2616': { k: 'watcherup', solid: 1 },
  '\u25d6': { k: 'doorL', trig: 'cave' }, '\u25d7': { k: 'doorR', trig: 'cave' }, // the halves of a two-wide cave mouth
  P: { k: 'post', solid: 1, post: 1 }, E: { k: 'entrance', trig: 'dungeon' }, K: { k: 'cracked', solid: 1, bomb: 1, dash: 1 },
  O: { k: 'boulder', solid: 1, heavy: 1 }, Q: { k: 'boulder', solid: 1, glove: 1 }, l: { k: 'water', solid: 1, water: 1, ladder: 1, anim: 1 }, H: { k: 'thicket', solid: 1, burn: 1 }, o: { k: 'lightrock', solid: 1, lift: 1 },
  // ruins (R1): the archway on the land: a lintel (its crumbled end y) on two columns (shaft g, base m), the
  // sunlit floor of the ruin seen through it (t under the lintel's shadow, a the way in, opening the ruin like a
  // vault door), a broken wall running off each side (r its jagged top, k a course below a higher top), fallen stones (q)
  f: { k: 'lintel', solid: 1, blk: 'ruin' }, y: { k: 'lintelend', solid: 1, blk: 'ruin' }, g: { k: 'colshaft', solid: 1, blk: 'ruin' }, m: { k: 'colbase', solid: 1, blk: 'ruin' },
  t: { k: 'archshade', solid: 1, blk: 'floor' }, a: { k: 'archway', trig: 'dungeon', blk: 'floor' }, // Blocky: open floor through the arch
  r: { k: 'ruintop', solid: 1, blk: 'ruin' }, k: { k: 'ruincourse', solid: 1, blk: 'ruin' }, q: { k: 'rubble', solid: 1, blk: 'ruin' },
  p: { k: 'pot', solid: 1, lift: 1 }, Z: { k: 'black', solid: 1 }, F: { k: 'brazier', solid: 1 }, z: { k: 'black' },
  // dungeon
  '#': { k: 'wall', solid: 1 }, _: { k: 'floor' }, B: { k: 'block', solid: 1 }, w: { k: 'dwater', solid: 1, water: 1, anim: 1 },
  h: { k: 'hole', solid: 1, hole: 1 }, i: { k: 'ice', ice: 1 }, '<': { k: 'conv', conv: [-1, 0], rot: 1, anim: 1 }, '>': { k: 'conv', conv: [1, 0], rot: 3, anim: 1 },
  '^': { k: 'conv', conv: [0, -1], rot: 2, anim: 1 }, v: { k: 'conv', conv: [0, 1], rot: 0, anim: 1 }, // the belt tile's chevrons point down; rot turns them
  U: { k: 'crystalUp', solid: 1, crys: 'a' }, u: { k: 'crystalDown', crys: 'a' }, V: { k: 'crystalUp', solid: 1, crys: 'b' }, n: { k: 'crystalDown', crys: 'b' },
  c: { k: 'crystal', solid: 1, switch: 1 }, A: { k: 'dstatue', solid: 1 }, s: { k: 'dstairs', trig: 'stairs' },
  // towns: building and prop footprints (solid ground or sand under the art), building doors, and
  // interiors (plank floor, timber wall, furniture standing on the planks)
  X: { k: 'ground', solid: 1 }, M: { k: 'sand', solid: 1 }, N: { k: 'ground', trig: 'cave' }, e: { k: 'sand', trig: 'cave' },
  j: { k: 'plank' }, J: { k: 'wallwood', solid: 1 }, x: { k: 'plank', solid: 1 },
};
W.tt = (ch) => TT[ch] || TT['.'];

// A room is a 16x11 tile grid plus a palette.
W.Room = class Room {
  constructor(rows, pal, opts) {
    this.t = Array.isArray(rows) ? rows.join('').split('') : rows.split('');
    if (this.t.length !== 176) throw new Error('room needs 176 tiles, got ' + this.t.length);
    this.pal = pal;
    Object.assign(this, opts || {});
    this.dirty = true;
    this.cache = null;
    this.anim = this.t.some(ch => W.tt(ch).anim);
  }
  get(tx, ty) { if (tx < 0 || ty < 0 || tx >= 16 || ty >= 11) return null; return this.t[ty * 16 + tx]; }
  set(tx, ty, ch) { if (tx < 0 || ty < 0 || tx >= 16 || ty >= 11) return; this.t[ty * 16 + tx] = ch; this.dirty = true; this.anim = this.t.some(c => W.tt(c).anim); }
  solidAt(tx, ty, who) {
    const ch = this.get(tx, ty);
    if (ch === null) return !!this.edgeSolid;
    const p = W.tt(ch);
    if (this.crys && p.crys) return (p.crys === 'a') === (this.crys === 'a') ? !!p.solid : !p.solid;
    if (who && who.canPass && who.canPass(ch, p, tx, ty)) return false;
    return !!p.solid;
  }
  // Render to an offscreen 256x176 canvas (cached; animated tiles alternate).
  canvas(frame) {
    const f = this.anim ? ((frame >> 5) & 1) : 0;
    if (!this.cache || this.dirty || this.cacheFrame !== f || this.cacheCrys !== this.crys) {
      if (!this.cache) this.cache = HH.gfx.makeCanvas(256, 176);
      const cx = this.cache.getContext('2d');
      cx.imageSmoothingEnabled = false;
      for (let ty = 0; ty < 11; ty++) {
        for (let tx = 0; tx < 16; tx++) {
          let ch = this.t[ty * 16 + tx];
          let p = W.tt(ch);
          if (this.hidden && this.hidden[ty * 16 + tx]) { ch = this.hidden[ty * 16 + tx]; p = W.tt(ch); }
          let kind = p.k;
          if (kind === 'dstairs') kind = this.kind === 'cellar' ? 'fup' : 'fdown'; // a cellar's stair climbs back up; any other sinks
          if (p.crys && this.crys) { const up = (p.crys === 'a') === (this.crys === 'a') ? p.solid : !p.solid; kind = up ? 'crystalUp' : 'crystalDown'; }
          cx.drawImage(HH.gfx.tile(kind, this.pal, p.anim ? f : 0, p.rot || 0), tx * 16, ty * 16);
        }
      }
      // Blocky: the ground becomes 8x8 blocks first, then the town draws its own Blocky buildings,
      // props and furniture on top
      if (HH.blocky && HH.blocky.on) HH.blocky.paint(cx, this, f);
      else if (this.overlay) this.overlay(cx); // town buildings, props and furniture (Classic)
      this.dirty = false; this.cacheFrame = f; this.cacheCrys = this.crys;
    }
    return this.cache;
  }
};
W.clearScreenCache = function () { if (HH.game && HH.game.room) HH.game.room.dirty = true; };

// Box vs tiles: box in play-area pixels. Returns true if any covered tile is solid.
W.boxSolid = function (room, x, y, w, h, who) {
  const x0 = Math.floor(x / 16), x1 = Math.floor((x + w - 1) / 16);
  const y0 = Math.floor(y / 16), y1 = Math.floor((y + h - 1) / 16);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (room.solidAt(tx, ty, who)) return true;
  return false;
};
W.tilesUnder = function (room, x, y, w, h) {
  const out = [];
  const x0 = Math.floor(x / 16), x1 = Math.floor((x + w - 1) / 16);
  const y0 = Math.floor(y / 16), y1 = Math.floor((y + h - 1) / 16);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) out.push([tx, ty, room.get(tx, ty)]);
  return out;
};

// ---------- Phase 1 test world: 2x2 screens ----------
W.testWorld = function () {
  const P = HH.gfx.BIOMES;
  const screens = [
    ['TTTTTTTTTTTTTTTT', 'T..............T', 'T..T.......*...T', 'T......bb......T', 'T..............T', 'T....RRR........', 'T....R.R........', 'T...........W...', 'T..*........W..T', 'T...............T'.slice(0, 16), 'TTTTTTTT..TTTTTT'],
    ['TTTTTTTTTTTTTTTT', 'T..............T', 'T...GG....GG...T', 'T..............T', 'T......YY......T', '.......YY......T', '...............T', 'T....G....G....T', 'T..............T', 'T..............T', 'TTTTTTTT..TTTTTT'],
    ['TTTTTTTT..TTTTTT', 'T..............T', 'T..WWWWLWWWW...T', 'T..W......W....T', 'T..W..**..W....T', 'T..WWWWWWWW.....', 'T...............', 'T..,,,,,,,,....T', 'T..,,,,,,,,....T', 'T..............T', 'TTTTTTTTTTTTTTTT'],
    ['TTTTTTTT..TTTTTT', 'T..............T', 'T.RRRR..RRRR...T', 'T..............T', 'T....HHHH......T', '...........KK..T', '...........KK..T', 'T....OO........T', 'T..............T', 'T..............T', 'TTTTTTTTTTTTTTTT'],
  ];
  const pals = [P.meadow, P.graveyard, P.lake, P.highland];
  const grid = {};
  screens.forEach((rows, i) => { grid[(i % 2) + ',' + (i >> 1)] = { rows, pal: pals[i] }; });
  return { cols: 2, rows: 2, start: { sx: 0, sy: 0, x: 176, y: 96 }, get: (sx, sy) => grid[sx + ',' + sy] || null };
};

})(globalThis.HH = globalThis.HH || {});
