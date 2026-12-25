// Mounts (M3): riding horses, deer and elk. Pet then A to climb on, faster riding, trampling,
// spooked by enemy fire (half the hit, back after the screen is cleared), the elk's first shot,
// the time away from home, doors and the water's edge, A climbing off, items off while riding.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() { const HH = loadHH(); HH.quickStart(); const G = HH.game; G.msg = null; return { HH, G }; }
function goTo(HH, k, tx, ty, dir) {
  const G = HH.game, [x, y] = k.split(',').map(Number);
  G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.msg = null;
  G.player.x = tx * 16; G.player.y = ty * 16; G.player.dir = dir || 'right'; G.player.state = 'walk'; G.player.ride = null; G.player.inv = 0;
  G.enterRoom(G.makeRoom(x, y)); HH.runFrames(2);
  G.ents = G.ents.filter(e => !e.isEnemy && !e.critter);
}
// a calm animal right in front of the hero, petted and climbed on
function ride(HH, kind, pal) {
  const G = HH.game, p = G.player, c = HH.critters.place(kind, pal, 7, 5);
  c.update = function () { this.t++; if (this.happy > 0) this.happy--; };
  p.x = 7 * 16 - 14; p.y = 5 * 16; p.dir = 'right';
  HH.runFrames(1, { A: true }); HH.runFrames(1);
  HH.runFrames(1, { A: true }); HH.runFrames(1);
  return c;
}

export function run() {
  test('mounts: pet a horse, then A again climbs on; it is faster; A climbs off', () => {
    const { HH, G } = game(), p = G.player;
    goTo(HH, '16,13', 5, 5);
    const c = HH.critters.place('horse', 'horse', 7, 5); c.update = function () { this.t++; if (this.happy > 0) this.happy--; };
    p.x = 7 * 16 - 14; p.y = 80;
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(c.happy > 0 && !p.ride, 'the first A pets');
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(p.ride && p.ride.kind === 'horse' && c.dead, 'the second climbs on');
    // a rabbit is only petted, however often
    const b = HH.critters.place('rabbit', 'bunny', 4, 7); b.update = function () { this.t++; if (this.happy > 0) this.happy--; };
    const speeds = {};
    for (const [k, pal] of [['horse', 'horse'], ['deer', 'deer'], ['elk', 'elk']]) {
      goTo(HH, '16,13', 5, 5); p.ride = null; ride(HH, k, pal); ok(p.ride, k + ' ridden');
      const x0 = p.x; HH.runFrames(10, { right: true }); speeds[k] = (p.x - x0) / 10;
    }
    ok(speeds.horse > speeds.deer && speeds.deer > speeds.elk && speeds.elk > 1.5, 'horse fastest, then deer, then elk, all faster than walking: ' + JSON.stringify(speeds));
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(!p.ride && G.ents.some(e => e.critter && e.kind === 'elk' && !e.dead), 'A climbs off: the elk stands there');
    goTo(HH, '16,13', 5, 5);
    const r = HH.critters.place('rabbit', 'bunny', 7, 5); r.update = function () { this.t++; if (this.happy > 0) this.happy--; };
    p.x = 7 * 16 - 14; p.y = 80;
    for (let i = 0; i < 3; i++) { HH.runFrames(1, { A: true }); HH.runFrames(1); }
    ok(!p.ride && !r.dead, 'a rabbit is never ridden');
  });
  test('mounts: trampling hurts foes and the rider takes no touch damage; no sword or items', () => {
    const { HH, G } = game(), p = G.player;
    goTo(HH, '16,13', 5, 5); ride(HH, 'horse', 'horse');
    G.s.items.sword = 1; G.s.bombs = 5; G.s.bSel = 'bomb'; G.s.items.bomb = 1;
    const e = new HH.Enemy('crab', 0, p.x + 24, p.y); e.spawnT = 0; G.spawn(e);
    const hp = G.s.hp, h0 = e.hp;
    HH.runFrames(20, { right: true });
    ok(e.dead || e.hp < h0, 'the crab is trampled'); eq(G.s.hp, hp, 'no touch damage'); ok(p.ride, 'still riding');
    HH.runFrames(1, { B: true }); HH.runFrames(2);
    ok(!G.ents.some(x => x.itemKind === 'bomb' || x.isBomb) && G.s.bombs === 5, 'B does nothing while riding');
    ok(p.state !== 'attack', 'no sword');
  });
  test('mounts: enemy fire spooks it: half the hit, thrown off, it bolts and comes back once the foes fall', () => {
    const { HH, G } = game(), p = G.player, CR = HH.critters;
    goTo(HH, '16,13', 5, 5); ride(HH, 'horse', 'horse');
    const foe = new HH.Enemy('crab', 0, 200, 140); foe.spawnT = 0; foe.update = function () { this.t++; }; G.spawn(foe);
    const hp = G.s.hp; G.hurtPlayer(4, p.x + 40, p.y + 8, { isProjectile: true });
    ok(!p.ride, 'thrown off'); eq(hp - G.s.hp, 2, 'half of 4');
    const c = G.ents.find(x => x.critter && x.kind === 'horse' && !x.dead);
    ok(c && c.rearT > 0, 'it rears');
    HH.runFrames(200);
    ok(!G.ents.some(x => x.critter && x.kind === 'horse' && !x.dead), 'and bolts off the screen');
    ok(CR.waiting && CR.waiting.kind === 'horse', 'it waits');
    foe.dead = true; HH.runFrames(600);
    ok(G.ents.some(x => x.critter && x.kind === 'horse' && !x.dead && !x.arriving), 'back once the foe is beaten');
    eq(CR.waiting, null);
    // leave the screen and a spooked one is gone
    goTo(HH, '16,13', 5, 5); ride(HH, 'horse', 'horse');
    G.hurtPlayer(2, p.x + 40, p.y + 8, {}); ok(CR.waiting, 'spooked again');
    goTo(HH, '15,13', 5, 5); eq(CR.waiting, null, 'another screen: gone');
  });
  test('mounts: the elk shrugs off its first shot; a deer spooks at a strong foe; a warden spooks any', () => {
    const { HH, G } = game(), p = G.player;
    goTo(HH, '16,13', 5, 5); ride(HH, 'elk', 'elk');
    const hp = G.s.hp; G.hurtPlayer(4, p.x + 40, p.y, {});
    ok(p.ride && G.s.hp === hp, 'the first shot: still riding, no hit');
    p.inv = 0; G.hurtPlayer(4, p.x + 40, p.y, {});
    ok(!p.ride && hp - G.s.hp === 2, 'the second: thrown off, half the hit');
    goTo(HH, '16,13', 5, 5); ride(HH, 'deer', 'deer');
    const e = new HH.Enemy('crab', 1, p.x + 24, p.y); e.spawnT = 0; e.hp = 9; G.spawn(e);
    HH.runFrames(20, { right: true });
    ok(!p.ride, 'the deer bolts from a strong foe that stood its trample');
    goTo(HH, '16,13', 5, 5); ride(HH, 'horse', 'horse');
    eq(HH.mounts.big({ isEnemy: true, def: { warden: 'x' } }), true, 'a warden is too big to trample');
  });
  test('mounts: away from home it grows uneasy, then trots home; at home the time winds back', () => {
    const { HH, G } = game(), p = G.player, MT = HH.mounts;
    goTo(HH, '16,13', 5, 5); ride(HH, 'deer', 'deer');
    eq(G.room.screen.biome, 'meadow');
    HH.runFrames(600); eq(p.ride.away, 0, 'a deer is at home in the meadow');
    goTo(HH, '16,13', 5, 5); ride(HH, 'elk', 'elk');
    HH.runFrames(Math.round(90 * 60 * MT.UNEASY) + 5); ok(p.ride && p.ride.uneasy, 'uneasy at two thirds of its 90 seconds');
    HH.runFrames(Math.round(90 * 60 / 3)); ok(!p.ride && MT.lastOff === 'home', 'gone home at 90');
    ok(G.ents.some(e => e.critter && e.kind === 'elk' && e.leaving), 'trotting off');
  });
  test('mounts: off at doors (it waits outside), never into water, and a town person still answers A', () => {
    const { HH, G } = game(), p = G.player, CR = HH.critters;
    let door, at;
    for (const [id, def] of Object.entries(G.Q.caves)) { if (!def.at) continue; const s = G.ow.get(def.at[0], def.at[1]); const d = (s.info.doors || []).find(d => d.ref === id && !d.town); if (d && !s.enemies.length) { door = d; at = def.at; break; } }
    goTo(HH, at.join(','), door.x, door.y + 2, 'up');
    p.ride = { kind: 'horse', pal: 'horse', t: 0, moving: false, away: 0 };
    for (let i = 0; i < 80 && G.area === 'ow'; i++) HH.runFrames(1, { up: true });
    HH.runFrames(60);
    ok(G.area === 'cave' && !p.ride && CR.parked, 'inside on foot; the horse waits');
    for (let i = 0; i < 200 && G.area !== 'ow'; i++) HH.runFrames(1, { down: true });
    HH.runFrames(40);
    ok(G.ents.some(e => e.critter && e.kind === 'horse' && !e.dead), 'and is there on the way out');
    // water is a wall
    const W = HH.world;
    let found = null;
    for (let y = 0; y < 16 && !found; y++) for (let x = 0; x < 32 && !found; x++) {
      const s = G.ow.get(x, y); if (!s) continue;
      for (let ty = 2; ty < 9 && !found; ty++) for (let tx = 2; tx < 13 && !found; tx++) if (W.tt(s.rows[ty][tx]).water && !W.tt(s.rows[ty][tx - 1]).solid && !W.tt(s.rows[ty][tx - 2]).solid && !W.tt(s.rows[ty][tx - 1]).water && !W.tt(s.rows[ty][tx - 2]).water) found = [x, y, tx, ty];
    }
    ok(found, 'a shore');
    G.s.items.fins = 1;
    goTo(HH, found[0] + ',' + found[1], found[2] - 2, found[3], 'right');
    p.ride = { kind: 'horse', pal: 'horse', t: 0, moving: false, away: 0 };
    HH.runFrames(40, { right: true });
    ok(p.ride && !p.swimming && p.x + 14 <= found[2] * 16 + 2, 'stops at the water');
    // a town: A talks to a person in reach before it climbs off
    goTo(HH, '19,11', 13, 8, 'up');
    const kid = G.ents.find(e => e instanceof HH.towns.Walker);
    kid.update = function () { this.t++; }; kid.x = p.x; kid.y = p.y - 14; G.msg = null;
    p.ride = { kind: 'horse', pal: 'horse', t: 0, moving: false, away: 0 };
    HH.runFrames(1, { A: true }); HH.runFrames(2);
    ok(G.msg && p.ride, 'the townsperson talks; still riding');
  });
  test('mounts: the camel, yak, water buffalo and black horse live in their regions, with their own art and knacks', () => {
    const { HH, G } = game(), p = G.player, CR = HH.critters, MT = HH.mounts, A = HH.mountArt, C = HH.critterArt;
    const has = (b, k, pal) => CR.WILD[b].some(([kk, pp]) => kk === k && pp === pal);
    ok(has('desert', 'camel', 'camel') && has('summit', 'yak', 'yak') && has('highland', 'yak', 'yak') && has('swamp', 'buffalo', 'buffalo') && has('lake', 'buffalo', 'buffalo') && has('graveyard', 'horse', 'blackhorse') && has('summit', 'elk', 'elk'), 'in their regions');
    ok(!CR.WILD.volcano.some(([k]) => MT.WAYS[k]), 'nothing to ride in the volcano');
    // every pose has art: Classic sprites, Blocky cells, Modern and Ultra painters
    for (const [k, pal] of [['camel', 'camel'], ['yak', 'yak'], ['buffalo', 'buffalo'], ['horse', 'blackhorse']]) {
      for (const pose of ['s0', 's1', ...A.POSES]) { const n = A.spr(k, pose, pal); ok(HH.gfx.SPR[n], 'Classic ' + n); if (HH.blocky) ok(HH.blocky.ART[n], 'Blocky ' + n); if (HH.hdicons && HH.hdicons.PAINT) ok(HH.hdicons.PAINT[n], 'HD ' + n); }
      for (let f = 0; f < 3; f++) ok(HH.gfx.SPR[C.spr(k, pal, f)], 'critter frame ' + k + f);
    }
    eq(A.spr('horse', 'ga', 'blackhorse'), 'mt_bhorse_ga'); eq(C.spr('horse', 'blackhorse', 0), 'an_bhorse0');
    // speeds: camel 1.5, yak and buffalo 1.3 (all faster than walking)
    const speed = {};
    for (const [k, pal] of [['camel', 'camel'], ['yak', 'yak'], ['buffalo', 'buffalo'], ['horse', 'blackhorse']]) {
      goTo(HH, '16,13', 5, 5); ride(HH, k, pal); ok(p.ride && p.ride.kind === k && p.ride.pal === pal, k + ' ridden');
      const x0 = p.x; HH.runFrames(10, { right: true }); speed[pal] = (p.x - x0) / 10;
    }
    ok(speed.blackhorse > speed.camel && speed.camel > speed.yak && Math.abs(speed.yak - speed.buffalo) < 0.01 && speed.yak > 1.5, JSON.stringify(speed));
    // the buffalo shrugs off its first shot; the yak and camel do not
    goTo(HH, '16,13', 5, 5); ride(HH, 'buffalo', 'buffalo'); let hp = G.s.hp; G.hurtPlayer(4, p.x + 40, p.y, {});
    ok(p.ride && G.s.hp === hp, 'the buffalo shrugs off the first shot');
    p.inv = 0; G.hurtPlayer(4, p.x + 40, p.y, {}); ok(!p.ride && hp - G.s.hp === 2, 'not the second'); HH.runFrames(40);
    goTo(HH, '16,13', 5, 5); ride(HH, 'yak', 'yak'); G.hurtPlayer(2, p.x + 40, p.y, {}); ok(!p.ride, 'the yak spooks at once'); HH.runFrames(40); // the knock back passes
    // the yak is never slowed when uneasy; a camel is
    goTo(HH, '16,13', 5, 5); ride(HH, 'yak', 'yak'); p.ride.away = 90 * 60 * 0.9; HH.runFrames(2); ok(p.ride.uneasy, 'uneasy');
    let x0 = p.x; HH.runFrames(10, { right: true }); ok(Math.abs((p.x - x0) / 10 - speed.yak) < 0.01, 'an uneasy yak keeps its pace');
    goTo(HH, '16,13', 5, 5); ride(HH, 'camel', 'camel'); p.ride.away = 120 * 60 * 0.9; HH.runFrames(2); ok(p.ride.uneasy, 'uneasy camel');
    x0 = p.x; HH.runFrames(10, { right: true }); ok((p.x - x0) / 10 < speed.camel - 0.3, 'an uneasy camel slows');
    // homes and heat: the black horse belongs to the graveyard; the camel minds no heat, others do
    const room = (b) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { const s = G.ow.get(x, y); if (s && s.biome === b && !(s.info && s.info.town)) return x + ',' + y; } };
    const away = (k, pal, b) => { goTo(HH, room(b), 0, 0); const at = HH.critters.place(k, pal, 7, 5); at.dead = true; p.ride = { kind: k, pal, t: 0, moving: false, away: 0 }; p.x = 7 * 16; p.y = 80; HH.runFrames(60); return p.ride ? p.ride.away : -1; };
    eq(away('horse', 'blackhorse', 'graveyard'), 0, 'the black horse is at home in the graveyard');
    ok(away('horse', 'horse', 'graveyard') >= 115, 'a brown horse counts double there');
    ok(away('horse', 'blackhorse', 'meadow') >= 55 && away('horse', 'blackhorse', 'meadow') <= 65, 'the black horse is away in the meadow');
    ok(away('camel', 'camel', 'volcano') <= 65, 'the camel minds no heat');
    ok(away('camel', 'camel', 'graveyard') >= 115, 'but the graveyard still hurries it');
    eq(away('camel', 'camel', 'desert'), 0, 'the camel at home in the desert');
    eq(away('buffalo', 'buffalo', 'lake'), 0); eq(away('yak', 'yak', 'summit'), 0); eq(away('elk', 'elk', 'summit'), 0);
  });
  test('mounts: only an animal on the move tramples what is ahead; standing still, a foe walking into it spooks it', () => {
    const { HH, G } = game(), p = G.player;
    // standing still: the crab walks into the horse, is not hurt, and the horse is spooked
    goTo(HH, '16,13', 5, 5); ride(HH, 'horse', 'horse');
    let e = new HH.Enemy('crab', 0, p.x + 10, p.y); e.spawnT = 0; G.spawn(e);
    let hp = G.s.hp, h0 = e.hp;
    HH.runFrames(20);
    eq(e.hp, h0, 'a standing horse hurts nothing'); ok(!p.ride && G.s.hp < hp, 'the touch spooks it: thrown off, hurt');
    // riding away, caught from behind: no trample, spooked
    HH.runFrames(40); HH.critters.waiting = null; goTo(HH, '16,13', 5, 5); ride(HH, 'horse', 'horse');
    e = new HH.Enemy('crab', 0, p.x - 6, p.y); e.spawnT = 0; G.spawn(e);
    hp = G.s.hp; h0 = e.hp;
    HH.runFrames(3, { right: true });
    eq(e.hp, h0, 'nothing tramples what is behind'); ok(!p.ride, 'caught from behind: spooked');
    // walking into it: trampled, no hit
    HH.runFrames(40); HH.critters.waiting = null; goTo(HH, '16,13', 5, 5); ride(HH, 'horse', 'horse');
    e = new HH.Enemy('crab', 0, p.x + 24, p.y); e.spawnT = 0; G.spawn(e);
    hp = G.s.hp; h0 = e.hp;
    HH.runFrames(20, { right: true });
    ok(e.dead || e.hp < h0, 'trampled when walked into'); eq(G.s.hp, hp); ok(p.ride, 'still riding');
  });
  test('mounts: no animals on the screen a quest opens on, not even after its foes fall', () => {
    const { HH, G } = game(), CR = HH.critters, st = G.Q.start;
    let n = 0;
    for (let i = 0; i < 12; i++) {
      CR.reseed('open' + i); goTo(HH, st.sx + ',' + st.sy, 7, 7);
      HH.runFrames(3); n += G.ents.filter(e => e.critter).length;
      G.room.screen.enemies = G.room.screen.enemies && G.room.screen.enemies.length ? G.room.screen.enemies : [{ type: 'crab', v: 0 }]; CR.came = false; CR.clearT = 0;
      HH.runFrames(200); n += G.ents.filter(e => e.critter).length;
    }
    eq(n, 0, 'none on the opening screen');
    eq(CR.opening(G.makeRoom(st.sx + 1, st.sy)), false, 'its neighbours may have them');
  });
}
