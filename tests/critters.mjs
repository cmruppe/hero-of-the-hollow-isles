// Critters: town pets and wild animals by region, petting with A, birds flying off, animals walking
// in once a screen's foes are beaten, and that none of it touches the game's dice or the quest.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() { const HH = loadHH(); HH.quickStart(); const G = HH.game; G.msg = null; return { HH, G }; }
function goTo(HH, k, tx, ty, dir) {
  const G = HH.game, [x, y] = k.split(',').map(Number);
  G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.msg = null;
  G.player.x = tx * 16; G.player.y = ty * 16; G.player.dir = dir || 'down'; G.player.state = 'walk';
  G.enterRoom(G.makeRoom(x, y)); HH.runFrames(2);
}
const crit = (G) => G.ents.filter(e => e.critter && !e.dead);

export function run() {
  test('critters: every kind has its art in all modes, and every region names only known kinds', () => {
    const { HH } = game();
    const C = HH.critterArt, CR = HH.critters, IC = HH.hdicons, B = HH.blocky;
    for (const [k, K] of Object.entries(C.KINDS)) for (const pal of K.pals) for (let f = 0; f < 3; f++) {
      const n = C.spr(k, pal, f);
      ok(HH.gfx.SPR[n], 'classic ' + n); ok(IC.PAINT[n], 'hd ' + n); ok(B.ART[n], 'blocky ' + n); ok(HH.gfx.PAL['an_' + pal], 'palette ' + pal);
    }
    for (const list of [...Object.values(CR.WILD), CR.TOWN]) for (const [k, pal] of list) ok(C.KINDS[k] && C.KINDS[k].pals.includes(pal) && CR.WAYS[k], k + ' ' + pal);
    for (const b of ['meadow', 'forest', 'highland', 'graveyard', 'lake', 'desert', 'volcano', 'summit', 'swamp']) ok(CR.WILD[b], b);
  });
  test('critters: towns have pets; wild ones only where no foes are; petting with A never swings', () => {
    const { HH, G } = game(), CR = HH.critters;
    CR.reseed('t1');
    goTo(HH, '19,11', 13, 8);
    const pets = crit(G);
    ok(pets.length >= 2 && pets.every(e => e.kind === 'cat' || e.kind === 'dog'), 'cats and dogs in Saltmere: ' + pets.map(e => e.kind));
    let wild = 0, foeAndCrit = 0;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) {
      const s = G.ow.get(x, y); if (!s) continue;
      goTo(HH, x + ',' + y, 7, 5);
      if (crit(G).length) { wild++; if (G.ents.some(e => e.isEnemy && !e.dead)) foeAndCrit++; }
    }
    ok(wild > 20, 'animals on ' + wild + ' quiet screens'); eq(foeAndCrit, 0, 'never beside foes');
    // pet: face it and press A
    goTo(HH, '19,11', 13, 8);
    const folk = G.ents.filter(e => e instanceof HH.towns.Walker);
    G.ents = G.ents.filter(e => !folk.includes(e)); // nobody else in reach
    const c = crit(G)[0]; c.update = function () { this.t++; if (this.happy > 0) this.happy--; };
    G.player.x = c.x - 14; G.player.y = c.y; G.player.dir = 'right';
    HH.runFrames(1, { A: true });
    ok(c.happy > 0 && c.hearts.length === 2, 'petted: happy, two hearts'); eq(c.frame(), 2, 'the happy face');
    ok(G.player.state !== 'attack', 'no swing');
    // a person beside the pet answers first
    const w = folk[0]; w.x = c.x; w.y = c.y + 6; w.update = function () { this.t++; }; G.ents.push(w); c.happy = 0; c.hearts = []; G.msg = null;
    HH.runFrames(30); HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(G.msg && G.msg.lines.join(' ').length > 0 && c.happy === 0, 'the townsperson talks, the pet waits');
    G.ents = G.ents.filter(e => e !== w); G.msg = null;
    // outside town too, where A would swing: the animal comes first, the sword after
    goTo(HH, '16,13', 7, 5); for (const e of G.ents) if (e.isEnemy) e.dead = true;
    G.s.items.sword = 1;
    const d = CR.place('rabbit', 'bunny', 9, 5); d.update = function () { this.t++; };
    G.player.x = 9 * 16 - 14; G.player.y = 5 * 16; G.player.dir = 'right'; G.player.state = 'walk';
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(d.happy > 0 && G.player.state !== 'attack', 'the rabbit is petted, no swing');
    G.player.dir = 'left'; HH.runFrames(20); HH.runFrames(1, { A: true });
    eq(G.player.state, 'attack', 'facing away, A swings as ever');
  });
  test('critters: birds fly off; animals wander in after the foes fall and leave when foes come', () => {
    const { HH, G } = game(), CR = HH.critters;
    goTo(HH, '16,13', 7, 5); for (const e of G.ents) if (e.isEnemy) e.dead = true;
    const b = CR.place('bird', 'robin', 8, 6);
    HH.runFrames(2); ok(b.flying > 0, 'the bird takes off');
    HH.runFrames(200); ok(b.dead, 'and is gone');
    // cleared screens: some get visitors that walk in from the edge
    let came = 0;
    for (const k of ['15,13', '17,13', '16,12', '18,13', '14,13', '16,14']) {
      goTo(HH, k, 7, 5); if (!G.ents.some(e => e.isEnemy)) continue;
      for (const e of G.ents) if (e.isEnemy) e.dead = true;
      HH.runFrames(95);
      const cs = crit(G); if (cs.length) { came++; ok(cs.some(c => c.x < 0 || c.x > 240 || c.y < 0 || c.arriving), 'walks in from the edge'); }
      HH.runFrames(300);
      ok(crit(G).every(c => !c.arriving && c.x >= 0 && c.x <= 240), 'and arrives');
    }
    ok(came >= 2, came + ' cleared screens had visitors');
    // foes come: they leave
    const e = new HH.Enemy('crab', 0, 32, 32); G.spawn(e);
    HH.runFrames(400);
    eq(crit(G).length, 0, 'all gone when a foe shows up');
  });
  test('critters: they never touch the game dice or the quest', () => {
    const a = game(), b = game();
    b.HH.critters.off = true;
    for (const { HH } of [a, b]) { goTo(HH, '19,11', 13, 8); HH.runFrames(300); goTo(HH, '16,13', 7, 5); HH.runFrames(300); }
    eq(a.HH.grand(), b.HH.grand(), 'the game dice are where they would be without critters');
    eq(a.G.ents.filter(e => e.isEnemy).map(e => e.type + e.x + ',' + e.y).join(), b.G.ents.filter(e => e.isEnemy).map(e => e.type + e.x + ',' + e.y).join(), 'same foes in the same places');
  });
}
