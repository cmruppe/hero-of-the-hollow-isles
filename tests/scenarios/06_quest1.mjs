// Phase 5: the other eight vaults, the new enemies and bosses, the full inventory and the ending.
export default async function ({ page, run, shot, fail, name }) {
  await page.evaluate(() => { HH.quickStart(); const G = HH.game; G.s.maxHp = 160; G.s.hp = 160; });
  // one room from each later vault, with its residents (by its letter on the vault's map, 65_vaults_q1.js)
  const rooms = name === 'desktop'
    ? [[2, 'C'], [3, 'C'], [4, 'C'], [5, 'F'], [6, 'C'], [7, 'C'], [8, 'F'], [9, 'W']]
    : [[6, 'C'], [8, 'F']];
  for (const [n, k] of rooms) {
    await page.evaluate(([n, k]) => {
      const G = HH.game, [x, y] = HH.dungeon.tableRoom(n, ...HH.quests.VAULTS_Q1[n].letters[k].split(',').map(Number));
      HH.dungeon.open(n, { sx: 5, sy: 3, x: 128, y: 80 });
      G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 136; G.player.inv = 9999;
      G.enterRoom(HH.dungeon.makeRoom(n, x, y));
    }, [n, k]);
    await run(70);
    if (await page.evaluate(() => HH.game.area) !== 'dungeon') { fail(`${name}: vault ${n} did not open`); return; }
    await shot('vault' + n + '-' + k);
  }
  // the six new guardians
  const bosses = name === 'desktop' ? ['tyrant', 'devil', 'eyestalk', 'storm', 'warden', 'gast'] : ['storm'];
  for (const b of bosses) {
    await page.evaluate((b) => {
      const G = HH.game;
      const [x, y] = HH.dungeon.tableRoom(1, ...HH.quests.VAULTS_Q1[1].letters.M.split(',').map(Number)); G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 128;
      G.enterRoom(HH.dungeon.makeRoom(1, x, y));
      G.ents = G.ents.filter(e => !e.isEnemy);
      const e = new HH.Enemy(b, 0, 112, 56, { spawnT: 0 });
      G.spawn(e); G.player.inv = 9999;
    }, b);
    await run(b === 'gast' ? 20 : 110);
    if (b === 'gast') await page.evaluate(() => { const g = HH.game.ents.find(e => e.type === 'gast'); if (g) g.reel = 120; });
    await run(10);
    await shot('boss-' + b);
  }
  // overworld biomes with their new residents
  if (name === 'desktop') {
    for (const [sx, sy, tag] of [[1, 1, 'graveyard'], [11, 1, 'volcano'], [0, 6, 'fen-circle'], [7, 0, 'summit']]) {
      await page.evaluate(([sx, sy]) => { HH.game.teleport(sx, sy); HH.game.player.inv = 9999; }, [sx, sy, tag]);
      await run(90);
      await shot('ow-' + tag);
    }
  }
  // sword swing frames (start, mid, end) facing each way
  if (name === 'desktop') {
    for (const dir of ['up', 'right', 'down', 'left']) {
      await page.evaluate((dir) => { const G = HH.game; G.teleport(G.Q.start.sx, G.Q.start.sy, 112, 80); G.ents = []; G.s.hp = 16; const p = G.player; p.dir = dir; p.state = 'walk'; p.inv = 0; }, dir);
      await run(2);
      await page.evaluate(() => HH.game.player.startAttack());
      for (const k of [1, 2, 3]) { await run(k === 1 ? 1 : 2); await shot('swing-' + dir + '-' + k); }
    }
  }
  // inventory with everything, nine shards
  await page.evaluate(() => {
    const G = HH.game, s = G.s;
    G.teleport(G.Q.start.sx, G.Q.start.sy);
    for (const id of ['sword3', 'boom2', 'bow', 'arrows2', 'candle2', 'horn', 'bait', 'wand', 'raft', 'ladder', 'bracer', 'mkey', 'shield2', 'ring2', 'letter', 'satchel', 'tonic2']) HH.items.give(id);
    s.shards = 9; G.player.inv = 0;
    HH.setState('menu');
  });
  await run(30);
  await shot('inventory-full');
  await page.evaluate(() => HH.setState('play'));
  // the ending
  await page.evaluate(() => { HH.setState('ending'); });
  await run(240);
  await shot('ending-relic');
  await run(720);
  await shot('ending-credits');
  const st = await page.evaluate(() => Object.keys(HH.states).find(k => HH.states[k] === HH.state));
  if (st !== 'ending') fail(`${name}: ending state lost (${st})`);
  await page.evaluate(() => { HH.quickStart(); });
  await run(5);
}
