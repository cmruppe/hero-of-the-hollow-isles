// Phase 3 UI: file select, name entry, inventory, shop cave, save code dialog, saves surviving a reload.
export default async function ({ page, run, shot, fail, name, url }) {
  const tap = async (k, n) => { for (let i = 0; i < (n || 1); i++) { await run(1, { [k]: true }); await run(2); } };
  await page.evaluate(() => { localStorage.clear(); HH.setState('title'); });
  await run(12);
  await tap('A');
  if (await page.evaluate(() => HH.stateName) !== 'files') fail(`${name}: title did not open file select`);
  await run(8);
  await tap('A');
  if (await page.evaluate(() => HH.stateName) !== 'name') { fail(`${name}: empty slot did not open name entry`); return; }
  await run(8);
  // type T I D E: T is row 1 col 9, I row 0 col 8, D row 0 col 3, E row 0 col 4
  await tap('down'); await tap('right', 9); await tap('A');       // T (the cursor stops at the edges, so walk right)
  await tap('up'); await tap('left'); await tap('A');             // I
  await tap('left', 5); await tap('A');                           // D
  await tap('right'); await tap('A');                             // E
  await shot('name');
  const typed = await page.evaluate(() => HH.state.name);
  if (typed !== 'TIDE') fail(`${name}: name entry typed ${typed}`);
  await tap('down', 6); await tap('left'); await tap('A');         // down to the bottom row (stops there, on BACK), left to END
  const st = await page.evaluate(() => ({ s: HH.stateName, n: HH.game.s && HH.game.s.name, sword: HH.game.s && HH.game.s.items.sword, slot: HH.saves.slot }));
  if (st.s !== 'play' || st.n !== 'TIDE' || st.sword !== 0 || st.slot !== 0) fail(`${name}: new file did not start ${JSON.stringify(st)}`);
  await run(4);
  await shot('newgame');

  // inventory with some items
  await page.evaluate(() => {
    const s = HH.game.s;
    Object.assign(s.items, { sword: 2, boom: 1, bombs: 1, bow: 1, arrows: 1, candle: 1, raft: 1, ladder: 1, shield: 2, ring: 1, letter: 1 });
    s.bombs = 6; s.shells = 212; s.shards = 3; s.maxHp = 7 * 16; s.hp = 90; s.bSel = 'boom';
  });
  await tap('start');
  if (await page.evaluate(() => HH.stateName) !== 'menu') fail(`${name}: start did not open the inventory`);
  await tap('right');
  await shot('inventory');
  const bsel = await page.evaluate(() => HH.game.s.bSel);
  if (bsel !== 'boom') fail(`${name}: moving the cursor changed the B item (${bsel})`);
  await tap('A'); // A equips the highlighted item and resumes
  const eq = await page.evaluate(() => ({ b: HH.game.s.bSel, st: HH.stateName }));
  if (eq.b !== 'bombs' || eq.st !== 'play') fail(`${name}: A did not equip bombs ${JSON.stringify(eq)}`);
  await tap('start');
  // save from the menu
  await tap('down', 2); await tap('A');
  const saved = await page.evaluate(() => !!localStorage.getItem('hh.slot.0'));
  if (!saved) fail(`${name}: menu SAVE did not write slot 1`);
  await tap('start');

  // a shop cave
  await page.evaluate(() => {
    const G = HH.game;
    G.teleport(...G.Q.caves.shopA.at);
    G.openCave(G.Q.caves.shopA, { sx: 6, sy: 7, x: 64, y: 32 });
  });
  await run(120);
  await shot('shop');
  await page.evaluate(() => HH.game.exitCave());
  await run(40);

  // save code dialog
  await page.evaluate(() => HH.ui.openCode('export', HH.saves.encode(HH.saves.snapshot())));
  await shot('code');
  const code = await page.$eval('#dlgText', el => el.value);
  await page.click('#dlgClose');
  if (!/^HH1\./.test(code)) fail(`${name}: export dialog has no code`);

  // saves survive a reload; the code imports into a free slot
  await page.goto(url + '?manual');
  await page.waitForFunction(() => window.HH && HH.booted);
  const slots = await page.evaluate(() => HH.saves.list().map(s => s && s.name));
  if (slots[0] !== 'TIDE') fail(`${name}: slot lost after reload ${JSON.stringify(slots)}`);
  const imp = await page.evaluate((c) => { const r = HH.ui.importCode(c); return typeof r === 'string' ? r : r.slot; }, code);
  if (imp !== 1) fail(`${name}: code import went to ${imp}`);
  const s1 = await page.evaluate(() => HH.saves.read(1));
  if (!s1 || s1.shells !== 212 || s1.items.raft !== 1) fail(`${name}: imported save wrong`);
  await page.evaluate(() => HH.setState('files'));
  await run(2);
  await shot('files2');
  await page.evaluate(() => HH.saves.load(1));
  await run(2);
  if (await page.evaluate(() => HH.stateName) !== 'play') fail(`${name}: imported file did not load`);
}
