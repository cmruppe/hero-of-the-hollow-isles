// Quests: overworld macro maps, screen enemies and the overworld provider.
(function (HH) {
'use strict';

const QS = HH.quests = {};

// First Quest overworld (original). Screen rows: biome letters joined by edge codes
// ('.' open, '#' wall, gates: l ladder, r raft, c thicket, b cracked rock, o boulder).
// Edge rows: the edge below each screen.
QS.MACRO_Q1 = `
G.G#G.G.G.H#H.H.H.H.H.S#S.S#S#S.S.S#H.V#V.V.V.V.V#V#D.D#D.D.D.D
. . # . . # . . . . . . . . . . . . . . # . . . . . . . . . . .
G.G.G.G.G.H#H.H.H#H.H.H#S.S.S.S.S#S#H.V#V.V.V.V.V.V#D.D.D.D.D#D
# . . # . . . # # # . . # # . . # # . . . . # # . . . . # # # .
G.G.G.G#G.GcH.H#H.H.H.H#H#H#S.S#H.S.H.H#H.V#V.V.V.D#D#D.D.D#D.D
. . . # . . . # # . . . . . . # # . . . . . . . . # . . . . . .
G.G.G.G.G.G#H.H.H.H.H#H#H.H#S.S#H.H.H.H#V.V.V.L.V.D#V.D#D.D.D.D
# # # # # # . . # . # # . . # b . . . . # # o # # . . . . . # #
F.F.F.F.F.F.F.H.H.H#H#H.H.H.H.S#H.H.H#H#L.L.V.V#V.V#V.D.D#D.D.D
. # . . . . # . . # . . . . . . . . . . . . . # . . . . . . . .
F.F.F.F.F#H.F.H#H.H#H.M.H.H.H.H#M.H.H.L#L.L.L.L#V.V#D#D.D.L.D.D
. . # # # . # # . . # # . . # # . . . . . # # . # # # # . . . .
F#F.F.F#F.F.F.F.M.M.M.M.M.H.H.M#M.H.H.H#H.L.L.L.L.V#L.L.L.L.D#D
. . . # # . . . . . . . . . . . . . . # . . . . . . . . . # . .
F.F.F.F#F.F#F#F.M.M#M.M.M.M.M.M#M.M.H.H#L.L.L.L#L.L#L.L.L.L.D.L
# # # . # # # . . . # # . . . . # # # . # . # # . . . # # # # #
W.W#F.F.F.F.F#M#M.M#M.M#M.M.M.M.M.M.M.M#L.L.L.L#L#LlL.L.L.L.D.D
. . . . . # . . . . . . . # . . . . . . . . . . . . . . . . . .
W.W#F.F.F.F.F.M#M#M.M.M#M.M.M.M.M.M.M.M#M.L#L#L.L.L#L.L.L.L.L.L
# . # # . . . . # . . # # # . . # . . . . . . . # # . . . # # #
W.W.W.F#W#F.F.F.M.M.M.M#M#M.M.M#M.M.M.M#L.L#L.L.L.L#L.L.L.L.L.L
. . . . . . . # # . . . . . . # # . . . . . . . . # . . . . . .
W.W.W.FlW.F.F.M.F.M.M.M.M.M#M.M#M.M.M.MrL.L.L.L.L.L#L.L.L.L.L.L
# . . . . . # # . . . . . . . . # # # . # . # # . . # # # # # #
W.W.W#W#F.F#F.F#M.M.M#M.M.M#M.M.M.M.M#M#M.L.L.L.L.L.L.L.L.L.L.L
. . . . . . . . . . . . . . # . . # . . . . . # . . . . . . . #
W.W.W.W#F.F.F.F#M.M.M.M.M.M#M.M#M.M.M.L#L.L.L.L.L.L#L#L.L.L#L.L
. . # # # # . # # # . . # . . # . . # # . # # . # # . . . # # .
W#W.W.W#W.F#F.F#F.M.M.M#M.M.M.M#M.M.M.M#L.L.L#L.L.L#L.L#L.L.L#L
. . . # . . . . . . . # . . . . . . . . . # . . . . # . . # . .
W.W#W.W.W.W#F.F.M.M.M.M#M.M.M#M.M.M#M.M#L.L.L.L.L#L.L.L#L.L.L.L
`;

// Enemy groups by biome: [type, variant] choices. Variant 1 grows likelier with distance.
const GROUPS = {
  meadow: [['crab'], ['spid'], ['crab', 'spid'], ['snake', 'crab']],
  forest: [['crab'], ['tusk'], ['seed'], ['crab', 'tusk']],
  highland: [['spid'], ['tusk'], ['bat'], ['spid', 'bat']],
  graveyard: [['bat'], ['tusk'], ['sleep'], ['wailer', 'bat'], ['wailer']],
  lake: [['peek', 'crab'], ['peek', 'lurk'], ['crab']],
  desert: [['lurk'], ['lurk', 'seed'], ['seed']],
  volcano: [['tusk'], ['cinder'], ['cinder', 'tusk'], ['seed', 'cinder']],
  summit: [['sleep'], ['spid', 'rockfall'], ['bat', 'spid'], ['rockfall', 'sleep']],
  swamp: [['peek', 'crab'], ['snake'], ['snake', 'spid'], ['crab']],
};

QS.GROUPS = GROUPS; // Custom Quest deals new groups from these

QS.enemiesFor = function (Q, sx, sy, biome) {
  if (Q.noEnemies && Q.noEnemies(sx, sy)) return [];
  const r = HH.rng(HH.hash(Q.seed + ':e' + sx + ',' + sy));
  if (r() < 0.12) return [];
  const g = (Q.groups || GROUPS)[biome] || GROUPS.meadow;
  const pick = g[r.int(g.length)];
  // distance in old 16x8 screens: the map doubled in Phase 9, the danger curve did not
  const dist = (Math.abs(sx - Q.start.sx) + Math.abs(sy - Q.start.sy)) / 2;
  const pStrong = Math.min(0.85, (Q.harder ? 0.35 : 0) + dist * 0.07);
  const n = 3 + r.int(3) + (dist > 8 ? 1 : 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    const type = pick[i % pick.length];
    out.push({ type, v: r() < pStrong ? 1 : 0 });
  }
  return out;
};

// Build an overworld provider for a quest definition.
QS.overworld = function (Q) {
  if (!Q.macro) Q.macro = HH.ow.parseMacro(Q.macroText);
  const M = Q.macro;
  const cache = new Map();
  return {
    cols: M.cols, rows: M.rows, start: Q.start,
    get(sx, sy) {
      if (sx < 0 || sy < 0 || sx >= M.cols || sy >= M.rows) return null;
      const k = sx + ',' + sy;
      let s = cache.get(k);
      if (!s) {
        const b = HH.ow.buildScreen(Q, sx, sy);
        s = { rows: b.rows, biome: b.biome, info: b.info, pal: HH.gfx.BIOMES[b.biome], enemies: QS.enemiesFor(Q, sx, sy, b.biome) };
        cache.set(k, s);
      }
      return s;
    },
    clear() { cache.clear(); },
  };
};

// Phase 2 sandbox definition built on the First Quest terrain.
QS.sandbox = function () {
  return {
    id: 'q1', seed: 'hollow-q1', terrainSeed: 'hollow-terrain', macroText: QS.MACRO_Q1,
    start: { sx: 14, sy: 15, x: 120, y: 96 },
    noEnemies: (sx, sy) => sx === 14 && sy === 15,
    featuresAt: () => [],
  };
};

})(globalThis.HH = globalThis.HH || {});
