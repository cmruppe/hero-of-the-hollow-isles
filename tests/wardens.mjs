// Wardens (W1): lair screens and the quest rules around them, then the framework in play with
// Reedmaw: the fight's moves, fleeing, the reward, the mark, warnings, bounties, Field Notes and music.
import { loadHH, test, eq, ok } from './lib.mjs';

function game(q) {
  const HH = loadHH();
  if (q === 'q2') HH.quickStart({ quest: 2 }); else HH.quickStart();
  const G = HH.game; G.msg = null; return { HH, G };
}
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');
function goTo(HH, x, y, px, py) {
  const G = HH.game;
  G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.msg = null;
  G.player.x = px === undefined ? 120 : px; G.player.y = py === undefined ? 128 : py; G.player.state = 'walk'; G.player.inv = 0;
  G.enterRoom(G.makeRoom(x, y));
}
const toad = (G) => G.ents.find(e => e.type === 'reedmaw' && !e.dead);

// a lair: open ground reachable from every opening, nothing else on the screen, no other foes
function checkLairs(HH, Q, label) {
  const QS = HH.quests, W = HH.world, ow = QS.overworld(Q), probs = [];
  for (const [id, at] of Object.entries(Q.wardenSites || {})) {
    const [x, y] = at, s = ow.get(x, y), M = Q.macro || HH.ow.parseMacro(Q.macroText);
    if (M.biome[y][x] !== QS.WARDENS[id].biome) probs.push(`${label} ${id}: biome ${M.biome[y][x]}`);
    const others = Q.featuresAt(x, y).filter(f => !f.warden);
    if (others.length) probs.push(`${label} ${id} ${x},${y}: also has ${JSON.stringify(others)}`);
    if (s.enemies.length) probs.push(`${label} ${id}: other foes`);
    const walk = (tx, ty) => { const ch = s.rows[ty] && s.rows[ty][tx]; return ch !== undefined && !W.tt(ch).solid; };
    const seen = new Set(), st = [];
    for (const [d, o] of Object.entries(s.info.openings)) for (let i = o.a; i <= o.b; i++) st.push(d === 'up' ? [i, 0] : d === 'down' ? [i, 10] : d === 'left' ? [0, i] : [15, i]);
    if (!st.length) probs.push(`${label} ${id}: no way in`);
    while (st.length) { const [a, b] = st.pop(), kk = a + ',' + b; if (seen.has(kk) || !walk(a, b)) continue; seen.add(kk); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    let open = 0; for (let ty = 2; ty <= 8; ty++) for (let tx = 2; tx <= 13; tx++) if (seen.has(tx + ',' + ty)) open++;
    // Brinehorn's lair is a lake crossed by docks: walkable docks, with water beside them to rise from
    // a dock only belongs where the raft crosses in (sailing back out that way is fleeing)
    if (s.rows.some(r => r.includes('d')) && !Object.values(s.info.openings).some(o => o.gate === 'r')) probs.push(`${label} ${id}: a raft dock would sail the hero off mid-fight`);
    if (id === 'brinehorn') {
      let holes = 0; for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) { const ch = s.rows[ty][tx]; if (W.tt(ch).water && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has((tx + a) + ',' + (ty + b)))) holes++; }
      if (open < 20 || holes < 20) probs.push(`${label} ${id}: ${open} dock tiles, ${holes} places to rise`);
    } else if (open < 70) probs.push(`${label} ${id}: only ${open} open tiles to fight on`);
  }
  return probs;
}

export function run() {
  const HH0 = loadHH(), QS = HH0.quests, L = HH0.logic;
  test('wardens: five lairs, each in its biome, alone, with room to fight (Quest 1 and 2)', () => {
    const q1 = QS.q1(), q2 = QS.q2(), at = (Q) => Object.entries(Q.wardenSites).map(([id, a]) => id + '@' + a).join(' ');
    eq(at(q1), 'reedmaw@2,14 galebeak@15,1 brinehorn@23,6 cinderback@21,1 dunecoil@29,3', 'q1 lairs');
    eq(at(q2), 'reedmaw@1,9 galebeak@14,1 brinehorn@28,9 cinderback@24,1 dunecoil@30,4', 'q2 lairs');
    const probs = checkLairs(HH0, q1, 'q1').concat(checkLairs(HH0, q2, 'q2'));
    ok(!probs.length, probs.slice(0, 8).join('; '));
  });
  test('wardens: Custom Quest puts each warden in its biome, alone', () => {
    const C = HH0.custom, probs = [], spots = new Set();
    for (let i = 0; i < 30; i++) {
      const code = C.encode(C.defaults(), 'WARD' + String(i).padStart(2, '0')), Q = C.generate(code).Q;
      for (const id of QS.WARDEN_IDS) ok(Q.wardenSites && Q.wardenSites[id], code + ' has a lair for ' + id);
      spots.add(Q.wardenSites.reedmaw.join(','));
      probs.push(...checkLairs(HH0, Q, code));
      // the same code gives the same lair
      eq(C.questFor(code).wardenSites.reedmaw.join(','), Q.wardenSites.reedmaw.join(','), code + ' stable');
    }
    ok(!probs.length, probs.slice(0, 8).join('; '));
    ok(spots.size >= 4, 'lairs vary between seeds: ' + [...spots].join(' '));
  });
  test('wardens: side locations only; the ending never needs one', () => {
    for (const Q of [QS.q1(), QS.q2()]) {
      const G = L.build(Q), loc = G.locs.find(l => l.id === 'warden:reedmaw');
      ok(loc && loc.side, Q.id + ': a side location');
      eq(loc.gives.filter(g => g !== 'bottle').join(','), 'wd:reedmaw,marshcharm,ore', Q.id + ': gives'); // Quest 1's bounty adds a bottle (statuses.mjs)
      eq(G.locs.find(l => l.id === 'warden:galebeak').needs.join(','), 'sword,bow,arrows', Q.id + ': Galebeak needs arrows');
      eq(G.locs.find(l => l.id === 'warden:cinderback').needs.join(','), 'sword,bombs', Q.id + ': Cinderback needs pods');
      eq(G.locs.filter(l => l.kind === 'warden').length, 5, Q.id + ': five wardens');
      eq(G.locs.find(l => l.id === 'warden:dunecoil').needs.join(','), 'sword,bow,arrows,wd:reedmaw,wd:galebeak,wd:brinehorn,wd:cinderback', Q.id + ': Dunecoil needs the other four down');
      const r = L.check(Q);
      ok(r.ok, Q.id + ': ' + JSON.stringify(r));
      ok(L.isSide('marshcharm') && L.isSide('ore') && L.isSide('wd:reedmaw'), 'side items');
    }
  });
  test('wardens: the lair spawns Reedmaw, the guardian song plays, and its health shows', () => {
    const { HH, G } = game();
    const [x, y] = G.Q.wardenSites.reedmaw;
    goTo(HH, x, y);
    const w = toad(G);
    ok(w && w.def.warden, 'Reedmaw is here'); eq(w.hp, 14, 'Quest 1 health');
    ok(said(G).includes('SILENT'), 'a line on entering: ' + said(G));
    eq(HH.audio.want(), 'boss', 'music');
    const calls = []; HH.gfx.capture = calls;
    G.drawOverlay({ globalAlpha: 1 }, 64); HH.gfx.capture = null;
    ok(calls.some(c => c.k === 't' && c.str === 'REEDMAW'), 'name over the play area');
    ok(calls.filter(c => c.k === 'r').length >= 3, 'a bar');
    goTo(HH, x + 1, y); eq(HH.audio.want(), HH.audio.regionSong(), 'music off the lair: the regional theme');
  });
  test('wardens: Reedmaw lashes, leaps, swallows pods and gapes', () => {
    const { HH, G } = game();
    const [x, y] = G.Q.wardenSites.reedmaw;
    goTo(HH, x, y, 112, 128);
    const w = toad(G); w.x = 104; w.y = 32;
    // lined up below it: the throat swells, then the tongue lashes down and reels the hero in
    w.state = 'sit'; w.timer = 0; HH.grand.seed && HH.grand.seed(1);
    let tongue = null, grabbed = false;
    for (let i = 0; i < 200 && !grabbed; i++) {
      if (w.state === 'crouch') { w.state = 'sit'; w.timer = 0; }
      HH.runFrames(1); G.player.x = 112; G.player.y = 128;
      tongue = G.ents.find(e => e.type === 'reedtongue' && !e.dead) || tongue;
      grabbed = !!(tongue && tongue.grab);
    }
    ok(tongue, 'a tongue lashed out'); eq(tongue.dir, 'down', 'toward the hero');
    ok(grabbed, 'and caught the hero');
    const hp0 = G.s.hp;
    for (let i = 0; i < 120 && !tongue.dead; i++) HH.runFrames(1);
    ok(G.s.hp < hp0, 'reeled in and bitten');
    // tapping wriggles free
    G.player.x = 112; G.player.y = 128; G.player.kb = null; G.player.inv = 0; G.s.hp = G.s.maxHp; w.x = 104; w.y = 32; w.air = 0; w.state = 'puff'; w.timer = 1; w.tdir = 'down'; HH.runFrames(2);
    const t2 = G.ents.find(e => e.type === 'reedtongue' && !e.dead);
    for (let i = 0; i < 60 && !t2.grab; i++) { HH.runFrames(1); G.player.x = 112; G.player.y = 128; }
    ok(t2.grab, 'caught again');
    for (let i = 0; i < 12 && t2.grab; i++) HH.runFrames(2, i & 1 ? {} : { A: true });
    ok(!t2.grab, 'wriggled free'); eq(G.s.hp, G.s.maxHp, 'unhurt');
    // a struck tongue snaps back and the toad gapes longer; the open mouth takes double damage
    for (let i = 0; i < 80 && !t2.dead; i++) HH.runFrames(1);
    w.x = 104; w.y = 32; w.air = 0; w.state = 'puff'; w.timer = 1; w.tdir = 'down'; G.player.x = 40; G.player.y = 128; HH.runFrames(4);
    const t3 = G.ents.find(e => e.type === 'reedtongue' && !e.dead);
    eq(t3.hit(1, 0, 1, 'sword'), 'hit', 'the tongue can be struck');
    for (let i = 0; i < 60 && w.state === 'lash'; i++) HH.runFrames(1);
    eq(w.state, 'gape', 'gaping'); ok(w.timer > 50, 'for longer: ' + w.timer);
    const hp1 = w.hp; w.inv = 0; w.hit(2, 0, -1, 'sword'); eq(hp1 - w.hp, 4, 'double damage in the open mouth');
    // a leap: untouchable in the air, a ring of mud on landing
    w.state = 'crouch'; w.timer = 1; G.player.x = 200; G.player.y = 120; HH.runFrames(10);
    eq(w.state, 'air', 'airborne'); w.inv = 0; eq(w.hit(2, 0, 0, 'sword'), 'ignore', 'cannot be struck mid-leap');
    for (let i = 0; i < 60 && w.state === 'air'; i++) HH.runFrames(1);
    ok(G.ents.some(e => e instanceof HH.Quake), 'a ring of mud');
    // a pod dropped by its mouth is swallowed, and a strike sets it off inside
    w.state = 'sit'; w.timer = 200; w.x = 104; w.y = 32; HH.runFrames(1);
    G.spawn(new HH.items.Bomb(w.x + 16, w.y + 16)); HH.runFrames(2);
    eq(w.state, 'full', 'swallowed'); ok(!G.ents.some(e => e instanceof HH.items.Bomb && !e.dead), 'the pod is gone');
    const hp2 = w.hp; w.inv = 0; w.hit(1, 0, -1, 'sword'); ok(hp2 - w.hp >= 7, 'went off inside: ' + (hp2 - w.hp));
    // left alone, a swallowed pod is spat back
    w.hp = 99; w.maxHp = 99; w.state = 'sit'; w.timer = 200; HH.runFrames(1);
    G.spawn(new HH.items.Bomb(w.x + 16, w.y + 16)); HH.runFrames(2);
    for (let i = 0; i < 80 && w.state === 'full'; i++) HH.runFrames(1);
    ok(G.ents.some(e => e instanceof HH.SpitPod), 'spat back');
  });
  test('wardens: flee and it is whole again; beat it and it stays down with its reward', () => {
    const { HH, G } = game();
    const [x, y] = G.Q.wardenSites.reedmaw;
    goTo(HH, x, y); toad(G).hp = 3;
    goTo(HH, x + 1, y); goTo(HH, x, y);
    eq(toad(G).hp, 14, 'whole again');
    const w = toad(G); w.state = 'sit'; w.timer = 999; w.hp = 1; w.inv = 0; w.hit(1, 0, 0, 'sword');
    ok(w.dead, 'down'); eq(G.s.flags['wd:reedmaw'], 1, 'remembered');
    HH.runFrames(70);
    const prizes = G.ents.filter(e => e.wprize);
    eq(prizes.map(e => e.item).sort().join(','), 'marshcharm,ore', 'its charm and ore');
    for (const pk of prizes) G.collect(pk);
    eq(G.s.items.marshcharm, 1, 'charm'); eq(G.s.ore, 1, 'ore');
    ok(HH.lore.knows('i', 'marshcharm'), 'charm in the Field Notes');
    goTo(HH, x, y);
    ok(!toad(G), 'stays down'); ok(G.ents.some(e => e.decal), 'a mark on its screen'); eq(HH.audio.want(), HH.audio.regionSong(), 'quiet: the regional theme');
    // a save keeps it down
    const s = JSON.parse(JSON.stringify(G.s)); eq(s.flags['wd:reedmaw'], 1, 'saved');
  });
  test('wardens: a trail and a warning next to the lair', () => {
    const { HH, G } = game();
    const [x, y] = G.Q.wardenSites.reedmaw;
    const sc = G.ow.get(x, y), dirs = Object.keys(sc.info.openings);
    ok(dirs.length, 'the lair has a way in');
    const d = dirs[0], [dx, dy] = HH.DIRS[d];
    goTo(HH, x + dx, y + dy);
    ok(G.ents.filter(e => e.decal).length >= 4, 'footprints toward the lair');
    ok(said(G).includes('SOMETHING HUGE'), 'warned: ' + said(G));
    G.msg = null; goTo(HH, x + dx, y + dy); ok(!said(G).includes('SOMETHING HUGE'), 'only the first time');
  });
  test('wardens: the notice board posts the bounty, adds the page, and pays after the win', () => {
    const { HH, G } = game();
    const TW = HH.towns, s = G.s;
    G.boardW = 0;
    const poster = TW.boardText();
    ok(poster.startsWith('WANTED: REEDMAW') && poster.includes('150 SHELLS'), poster);
    ok(poster.includes('SOUTH OF THE WESTERN SWAMP'), 'says where, for Quest 1');
    eq(s.flags['wdp:reedmaw'], 1, 'poster taken'); ok(HH.lore.knows('e', 'reedmaw'), 'Field Notes page');
    const more = [TW.boardText(), TW.boardText(), TW.boardText(), TW.boardText()];
    eq(more.map(t => t.split(',')[0]).join('|'), 'WANTED: GALEBEAK|WANTED: BRINEHORN|WANTED: CINDERBACK|WANTED: DUNECOIL', 'then the other wardens');
    ok(/ASLEEP IN THE DEEP DESERT. IT WAKES WHEN THE OTHER FOUR FALL/.test(more[3]), 'Dunecoil sleeps: ' + more[3]);
    ok(!TW.boardText().startsWith('WANTED'), 'then the errands');
    s.flags['wd:reedmaw'] = 1; s.shells = 10;
    const paid = TW.boardText();
    ok(paid.startsWith('BOUNTY PAID'), paid); eq(s.shells, 160, 'paid'); eq(s.flags['wdb:reedmaw'], 1, 'once');
    const after = []; for (let i = 0; i < 6; i++) after.push(TW.boardText());
    ok(!after.some(t => t.startsWith('BOUNTY')), 'only once');
    ok(!after.some(t => t.startsWith('WANTED: REEDMAW')), 'no poster for a fallen warden');
  });
  test('wardens: Quest 2 Reedmaw is tougher and lairs elsewhere; text fits', () => {
    const { HH, G } = game('q2');
    eq(G.Q.id, 'q2', 'quest 2');
    const [x, y] = G.Q.wardenSites.reedmaw;
    goTo(HH, x, y);
    const w = toad(G); eq(w.v, 1, 'stronger'); eq(w.hp, 22, 'health');
    G.boardW = 0; ok(HH.towns.boardText().includes('NORTH OF THE WESTERN SWAMP'), 'the poster says where');
    for (const id of QS.WARDEN_IDS) {
      const W = QS.WARDENS[id], lines = [W.warn, W.enter, W.down, HH.wardens.poster(id), W.down + ' A NOTICE BOARD WILL PAY THE BOUNTY.'];
      for (const l of lines) ok(HH.gfx.wrap(l, 40).length <= 3 && l === l.toUpperCase(), 'fits: ' + l);
      for (const t of HH.lore.BEAST_TEXT[id]) ok(t === t.toUpperCase() && HH.gfx.wrap(t, 40).length <= 3, 'page text: ' + t);
    }
    for (const l of Object.values(HH.wardens.TEMPER_TALK)) ok(HH.gfx.wrap(l, 40).length <= 3, 'smith: ' + l);
  });
  const warden = (G, id) => G.ents.find(e => e.type === id && !e.dead);
  test('wardens: Galebeak soars out of reach, gusts, dives, and arrows bring it down', () => {
    const { HH, G } = game();
    const [x, y] = G.Q.wardenSites.galebeak;
    goTo(HH, x, y, 120, 120);
    const w = warden(G, 'galebeak'); ok(w, 'here'); eq(w.hp, 12, 'health');
    HH.runFrames(60); eq(w.state, 'soar', 'soaring');
    w.inv = 0; eq(w.hit(2, 0, -1, 'sword'), 'ignore', 'out of the sword\'s reach');
    ok(w.harmless, 'no harm from its shadow');
    // the gust shoves the hero away from it
    w.state = 'gust'; w.timer = 60; w.x = 96; w.y = 40; G.player.x = 120; G.player.y = 112;
    const y0 = G.player.y; HH.runFrames(30);
    ok(G.player.y > y0 + 8, 'pushed away: ' + y0 + ' -> ' + G.player.y);
    HH.runFrames(40); ok(G.ents.some(e => e instanceof HH.Projectile && e.spr === 'gfeather'), 'feathers fly');
    // an arrow grounds it, then the sword bites
    w.state = 'soar'; w.timer = 999; w.inv = 0;
    eq(w.hit(2, 0, -1, 'arrow'), 'hit', 'an arrow hits');
    eq(w.state, 'fall', 'falling');
    for (let i = 0; i < 40 && w.state === 'fall'; i++) HH.runFrames(1);
    eq(w.state, 'down', 'grounded'); ok(w.timer > 60, 'dazed for a while');
    const hp = w.hp; w.inv = 0; w.hit(2, 0, -1, 'sword'); eq(hp - w.hp, 2, 'the sword bites');
    // a dive crosses the screen through the hero and is low enough to strike
    w.state = 'climb'; w.timer = 1; HH.runFrames(2);
    eq(w.state, 'dive', 'diving'); ok(!w.harmless, 'dangerous');
    let crossed = false; for (let i = 0; i < 160 && w.state === 'dive'; i++) { HH.runFrames(1); if (Math.hypot(w.cx() - G.player.x - 8, w.cy() - G.player.y - 8) < 30) crossed = true; G.player.inv = 5; }
    ok(crossed, 'through where the hero stood');
  });
  test('wardens: Brinehorn rises beside the docks, spits, and sinks when struck twice', () => {
    const { HH, G } = game();
    const [x, y] = G.Q.wardenSites.brinehorn;
    goTo(HH, x, y, 112, 80);
    const w = warden(G, 'brinehorn'); ok(w, 'here');
    ok(w.hidden && !w.hittable(), 'unseen under the water');
    let rose = false; for (let i = 0; i < 200 && !rose; i++) { HH.runFrames(1); rose = w.state === 'up'; G.player.inv = 5; }
    ok(rose, 'it rises');
    const tx = (w.x + 16) >> 4, ty = (w.y + 34) >> 4, ch = G.room.get(tx, ty);
    ok(HH.world.tt(ch).water, 'from the water');
    ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = G.room.get(tx + a, ty + b); return n !== null && !HH.world.tt(n).solid; }), 'beside somewhere to stand');
    for (let i = 0; i < 40 && w.state === 'up'; i++) HH.runFrames(1);
    ok(G.ents.some(e => e instanceof HH.Projectile && e.spr === 'wjet'), 'a jet of water');
    w.inv = 0; eq(w.hit(1, 0, -1, 'sword'), 'hit', 'struck'); eq(w.state, 'rear', 'rears back');
    HH.runFrames(20); w.inv = 0; w.hit(1, 0, -1, 'arrow');
    for (let i = 0; i < 40 && w.state !== 'under'; i++) HH.runFrames(1);
    eq(w.state, 'under', 'two hits and it dives');
  });
  test('wardens: Cinderback\'s shell turns blades; a pod tips it and the belly takes the sword', () => {
    const { HH, G } = game();
    const [x, y] = G.Q.wardenSites.cinderback;
    goTo(HH, x, y, 120, 128);
    const w = warden(G, 'cinderback'); ok(w, 'here');
    w.inv = 0; eq(w.hit(2, 0, -1, 'sword'), 'block', 'the shell turns the sword'); eq(w.hp, 12, 'unhurt');
    w.inv = 0; eq(w.hit(2, 0, -1, 'arrow'), 'block', 'and arrows');
    // a roll leaves fire behind
    w.state = 'shell'; w.timer = 1; HH.runFrames(40);
    ok(G.ents.some(e => e instanceof HH.LavaFire), 'a trail of fire');
    // a pod beside it tips it over
    w.state = 'walk'; w.timer = 999; w.x = 96; w.y = 40;
    G.spawn(new HH.items.Blast(w.x + 40, w.y + 10)); // a pod set down right beside the shell
    eq(w.state, 'flip', 'on its back'); ok(w.harmless, 'helpless');
    const hp = w.hp; w.inv = 0; w.hit(2, 0, -1, 'sword'); eq(hp - w.hp, 2, 'the belly takes the sword');
    for (let i = 0; i < 200 && w.state !== 'walk'; i++) HH.runFrames(1);
    eq(w.state, 'walk', 'rights itself');
  });
  test('wardens: each warden drops its own charm and ore; the charms pages fit', () => {
    for (const [id, charm] of [['galebeak', 'galecharm'], ['brinehorn', 'brinecharm'], ['cinderback', 'cindercharm']]) {
      const { HH, G } = game();
      const [x, y] = G.Q.wardenSites[id];
      goTo(HH, x, y, 120, 128);
      const w = warden(G, id); w.hidden = false; w.state = id === 'galebeak' ? 'down' : id === 'brinehorn' ? 'up' : 'flip'; w.timer = 999; w.hp = 1; w.inv = 0;
      w.hit(1, 0, 0, 'sword');
      ok(w.dead, id + ' down'); HH.runFrames(70);
      eq(G.ents.filter(e => e.wprize).map(e => e.item).sort().join(','), charm + ',ore', id + ' prizes');
      goTo(HH, x, y, 120, 128); ok(!warden(G, id) && G.ents.some(e => e.decal), id + ' stays down, with a mark');
      for (const t of HH.lore.ITEM_TEXT[charm]) ok(HH.gfx.wrap(t, 40).length <= 3, 'page: ' + t);
    }
  });
  test('wardens: charms are worn one at a time from the pause menu', () => {
    const { HH, G } = game(), s = G.s, WD = HH.wardens;
    s.items.marshcharm = 1; s.items.galecharm = 1;
    ok(!HH.items.PASSIVE.includes('marshcharm'), 'not listed with the treasures');
    HH.setState('menu'); HH.runFrames(6);
    const press = (k) => { HH.runFrames(1, { [k]: true }); HH.runFrames(2); };
    const rows = HH.items.BSLOTS.length / 4;
    for (let i = 0; i < rows; i++) press('down');
    eq(HH.states.menu.zone, 'charms', 'the charms row');
    press('right'); press('A');
    eq(WD.worn(), 'galecharm', 'worn'); eq(WD.resist('shock'), 0.5, 'halves shock'); eq(WD.resist('fire'), 1, 'not fire'); eq(WD.statusRate('shock'), 2, 'shocks pass twice as fast');
    press('left'); press('A'); eq(WD.worn(), 'marshcharm', 'one at a time');
    press('A'); eq(WD.worn(), null, 'taken off');
    press('down'); eq(HH.states.menu.zone, 'sys', 'down to the system row');
    press('up'); eq(HH.states.menu.zone, 'charms', 'and back');
    s.items.suncharm = 1; WD.wear('suncharm'); eq(WD.statusRate('fire'), 2, 'the Sun Charm speeds every status'); eq(WD.resist('fire'), 1, 'but halves none');
    eq(JSON.parse(JSON.stringify(s)).charm, 'suncharm', 'saved');
  });
  test('wardens: the Cragwell smith tempers the blade with ore: honed, keen, tempered', () => {
    const { HH, G } = game(), s = G.s;
    const sm = HH.quests.townBuildings().find(b => b.kind === 'smithy' && b.town === 'cragwell');
    const visit = () => { G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); return G.ents.find(e => e.temper); };
    s.shells = 999; s.ore = 0;
    let pk = visit(); ok(said(G).includes('1 WARDEN ORE'), said(G)); eq(pk.temper, 1, 'honing on offer');
    G.buy(pk); ok(said(G).includes('NOT ENOUGH WARDEN ORE'), 'needs ore'); eq(s.temper | 0, 0, 'not yet');
    const d0 = HH.swordDmg(s);
    s.ore = 6; pk.noFunds = 0; G.buy(pk); eq(s.temper, 1, 'honed'); eq(s.ore, 5, 'one ore'); eq(s.shells, 899, '100 shells'); eq(HH.swordDmg(s), d0 + 1, '+1 damage');
    pk = visit(); eq(pk.temper, 2, 'then keen'); G.buy(pk); eq(s.temper, 2, 'keen'); eq(s.ore, 3, 'two ore');
    // a keen blade flies one heart short of full
    G.area = 'ow'; G.cave = null; goTo(HH, 7, 7); s.hp = s.maxHp - 16; G.player.startAttack(); HH.runFrames(4);
    ok(G.ents.some(e => e.isBeam), 'beam one heart short');
    G.ents.forEach(e => { if (e.isBeam) e.dead = true; }); HH.runFrames(14);
    s.hp = s.maxHp - 17; G.player.startAttack(); HH.runFrames(4); ok(!G.ents.some(e => e.isBeam && !e.dead), 'not lower');
    pk = visit(); eq(pk.temper, 3, 'then tempered'); G.buy(pk); eq(s.temper, 3, 'tempered'); eq(s.ore, 0, 'three ore');
    // a tempered beam goes through the first foe it hits
    G.area = 'ow'; G.cave = null; goTo(HH, 7, 7, 120, 120); G.ents.forEach(e => { if (e.isEnemy) e.dead = true; }); HH.runFrames(1);
    const a = new HH.Enemy('crab', 0, 120, 72), b = new HH.Enemy('crab', 0, 120, 40); a.spawnT = b.spawnT = 0; a.hp = b.hp = 99; G.spawn(a); G.spawn(b);
    s.hp = s.maxHp; G.player.dir = 'up'; G.player.startAttack(); for (let i = 0; i < 40; i++) { HH.runFrames(1); a.x = b.x = 120; a.y = 72; b.y = 40; }
    ok(a.hp < 99 && b.hp < 99, 'both foes hit: ' + a.hp + ' ' + b.hp);
    pk = visit(); ok(!pk && said(G).includes('AS FINE AS MY FORGE'), 'nothing more to do');
  });

}
