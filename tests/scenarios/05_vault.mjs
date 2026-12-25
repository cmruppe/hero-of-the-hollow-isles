// Phase 4: vault rooms, doors, bosses (screenshots for review) and console-error coverage.
export default async function ({ page, run, shot, fail, name }) {
  await page.evaluate(() => { HH.quickStart(); const G = HH.game; G.s.maxHp = 80; G.s.hp = 80; G.s.items.bombs = 1; G.s.bombs = 8; });
  await page.evaluate(() => { const G = HH.game; HH.dungeon.open(1, { sx: 5, sy: 3, x: 128, y: 80 }); });
  await run(20);
  if (await page.evaluate(() => HH.game.area) !== 'dungeon') { fail(`${name}: vault did not open`); return; }
  await shot('vault-entry');
  // walk through the doorway to the room north of the entry (scroll); rooms by their letter on the vault's map (65_vaults_q1.js)
  const go = await page.evaluate(() => {
    const G = HH.game, [ax, ay] = [G.sx, G.sy], [bx, by] = HH.dungeon.tableRoom(1, ...HH.quests.VAULTS_Q1[1].letters.B.split(',').map(Number));
    const dir = bx > ax ? 'right' : bx < ax ? 'left' : by > ay ? 'down' : 'up', p = G.player;
    Object.assign(p, ({ up: { x: 120, y: 4 }, down: { x: 120, y: 156 }, left: { x: 4, y: 80 }, right: { x: 236, y: 80 } })[dir]); p.dir = dir;
    return { dir, want: bx + ',' + by };
  });
  await run(80, { [go.dir]: true });
  const room = await page.evaluate(() => HH.game.sx + ',' + HH.game.sy);
  if (room !== go.want) fail(`${name}: walking ${go.dir} did not scroll to ${go.want} (${room})`);
  await run(40);
  await shot('vault-blobs');
  if (name !== 'desktop') return;
  // shutter room with a cracked wall
  await page.evaluate(() => { const G = HH.game; const [x, y] = HH.dungeon.tableRoom(1, ...HH.quests.VAULTS_Q1[1].letters.J.split(',').map(Number)); G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 80; G.enterRoom(HH.dungeon.makeRoom(1, x, y)); });
  await run(30);
  await shot('vault-shutter');
  // boss rooms: Gorgle in vault 1, then Coilmaw and Twinheads as stand-ins
  await page.evaluate(() => { const G = HH.game; const [x, y] = HH.dungeon.tableRoom(1, ...HH.quests.VAULTS_Q1[1].letters.M.split(',').map(Number)); G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 128; G.enterRoom(HH.dungeon.makeRoom(1, x, y)); });
  await run(100);
  await shot('boss-gorgle');
  for (const b of ['coilhead', 'twin']) {
    await page.evaluate((b) => { const G = HH.game; G.ents = G.ents.filter(e => !e.isEnemy); G.spawn(new HH.Enemy(b, 0, 112, 64, { spawnT: 0 })); G.player.inv = 9999; }, b);
    await run(90);
    await shot('boss-' + b);
  }
  // push block mid-slide (the hero must stay outside it), then after
  await page.evaluate(() => { const G = HH.game; const [x, y] = HH.dungeon.tableRoom(1, ...HH.quests.VAULTS_Q1[1].letters.G.split(',').map(Number)); G.sx = x; G.sy = y; G.enterRoom(HH.dungeon.makeRoom(1, x, y)); G.ents = []; const [bx, by] = G.room.rdef.push; G.player.x = bx * 16; G.player.y = (by + 1) * 16; G.player.dir = 'up'; G.player.inv = 0; });
  await run(22, { up: true });
  await shot('push-midslide');
  await run(40, { up: true });
  await shot('push-done');
  if (await page.evaluate(() => HH.game.player.blocked(HH.game.room, HH.game.player.x, HH.game.player.y))) fail(`${name}: hero inside the pushed block`);
  // cellar
  await page.evaluate(() => { const G = HH.game; G.ents = []; HH.dungeon.openCellar('c1', { x: 3, y: 4, tx: 12, ty: 3 }); });
  await run(10);
  await shot('vault-cellar');
  // map and compass in the HUD
  await page.evaluate(() => { const s = HH.game.s; s.flags['map:1'] = 1; s.flags['compass:1'] = 1; HH.game.player.inv = 0; });
  await run(20);
  await shot('vault-map');
  await page.evaluate(() => HH.game.teleport(HH.game.Q.start.sx, HH.game.Q.start.sy));
  await run(5);
}
