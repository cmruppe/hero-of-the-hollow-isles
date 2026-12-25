// E5a: fog hides far foes, never the way. Graveyard always (thicker in a storm), swamp light,
// lake only in its storms; a struck foe and guardians/wardens stay seen; the lens marks hidden foes.
import { loadHH, test, eq, ok } from './lib.mjs';

function at(HH, biome, frames) {
  const G = HH.game, Q = G.Q;
  let p = null;
  for (let sy = 0; sy < 16 && !p; sy++) for (let sx = 0; sx < 32 && !p; sx++) if (Q.macro.biome[sy][sx] === biome && !Q.featuresAt(sx, sy).length) p = [sx, sy];
  G.teleport(p[0], p[1], 64, 80); HH.runFrames(3); G.msg = null;
  G.s.frames = frames;
  G.ents = G.ents.filter(e => !e.isEnemy);
  G.player.x = 64; G.player.y = 80;
}
function foe(HH, x, y, type) { const e = new HH.Enemy(type || 'crab', 0, x, y, { spawnT: 0 }); e.update = function () {}; return HH.game.spawn(e); }

export function run() {
  test('fog: where and how thick', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game; G.hurtPlayer = () => {};
    const FG = HH.fog, room = (b) => ({ kind: 'ow', screen: { biome: b } });
    G.s.frames = 3000;
    ok(FG.at(room('graveyard')), 'graveyard fog'); ok(FG.at(room('swamp')), 'swamp fog');
    G.s.frames = 2000; eq(FG.at(room('lake')), null, 'lake calm'); G.s.frames = 3000; ok(FG.at(room('lake')), 'lake storm mist'); eq(FG.at(room('meadow')), null, 'meadow');
    const calm = FG.at(room('graveyard')).r;
    G.s.frames = 750; // the graveyard storm
    ok(FG.at(room('graveyard')).r < calm, 'storm closes in');
    ok(FG.at(room('graveyard')).r >= 32, 'about 2 tiles at worst');
    eq(FG.at({ kind: 'dungeon' }), null, 'no fog indoors');
  });
  test('fog: far foes fade, near and struck ones show', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game; G.hurtPlayer = () => {};
    at(HH, 'graveyard', 3000);
    const near = foe(HH, 88, 80), far = foe(HH, 200, 80), struck = foe(HH, 200, 120);
    HH.runFrames(1);
    eq(near.fogA, undefined, 'near seen'); eq(far.fogA, 0, 'far hidden');
    struck.hp = 99; struck.hit(1, 0, 0); ok(struck.fogSeen > 0, 'marked seen');
    HH.runFrames(1);
    eq(struck.fogA, undefined, 'struck seen');
    HH.runFrames(HH.fog.SEEN + 2);
    eq(struck.fogA, 0, 'hidden again later');
    eq(far.fogLens, false, 'no lens');
    G.s.items.lens = 1; HH.runFrames(1);
    eq(far.fogLens, true, 'lens marks it');
    // leaving the fog shows everyone
    at(HH, 'meadow', 3000); const m = foe(HH, 200, 80); HH.runFrames(1);
    eq(m.fogA, undefined, 'meadow clear');
  });
  test('fog: guardians and wardens are never hidden', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game; G.hurtPlayer = () => {};
    at(HH, 'graveyard', 750);
    const e = foe(HH, 200, 80); e.def = Object.assign({}, e.def, { boss: 1 });
    const w = foe(HH, 200, 40); w.def = Object.assign({}, w.def, { warden: 1 });
    HH.runFrames(1);
    eq(e.fogA, undefined, 'boss seen'); eq(w.fogA, undefined, 'warden seen');
  });
}
