// Sword kills an enemy; enemy contact causes damage, knockback and invincibility frames.
export default async function ({ page, run, shot, fail, name }) {
  const r = await page.evaluate(() => {
    const G = HH.game;
    G.ents = [];
    const p = G.player; p.x = 112; p.y = 80; p.dir = 'right'; p.state = 'walk'; p.inv = 0; p.kb = null;
    // clear the area around
    for (let ty = 4; ty <= 6; ty++) for (let tx = 5; tx <= 10; tx++) G.room.set(tx, ty, '.');
    const e = new HH.Enemy('crab', 0, 128, 80, { spawnT: 0 });
    e.update = function () { this.t++; if (this.inv > 0) this.inv--; };
    G.spawn(e);
    return true;
  });
  await run(1, { A: true });
  await run(4);
  await shot('sword');
  await run(14);
  const killed = await page.evaluate(() => HH.game.ents.filter(e => e.isEnemy).length === 0);
  if (!killed) fail(`${name}: sword did not kill adjacent crab`);
  const hurt = await page.evaluate(() => {
    const G = HH.game; G.ents = [];
    const p = G.player; p.state = 'walk'; p.inv = 0; const hp = G.s.hp;
    p.x = 112; p.y = 80; G.spawn(new HH.Enemy('tusk', 0, 112, 80, { spawnT: 0 }));
    HH.runFrames(2);
    return { before: hp, after: G.s.hp, inv: p.inv, kb: !!p.kb };
  });
  if (!(hurt.after < hurt.before && hurt.inv > 60)) fail(`${name}: contact damage/invincibility wrong ${JSON.stringify(hurt)}`);
  await run(60);
  const alive = await page.evaluate(() => HH.game.s.hp > 0);
  if (!alive) fail(`${name}: died unexpectedly`);
  await page.evaluate(() => { HH.game.ents = []; HH.game.s.hp = HH.game.s.maxHp; });
}
