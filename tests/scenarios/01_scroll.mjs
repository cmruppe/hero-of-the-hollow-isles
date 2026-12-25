// Walk out through a screen opening and check the flip-screen scroll.
export default async function ({ page, run, shot, fail, name }) {
  await shot('play');
  const setup = await page.evaluate(() => {
    const G = HH.game, o = G.room.screen.info.openings;
    const d = o.right ? 'right' : o.left ? 'left' : o.up ? 'up' : 'down';
    const sp = o[d];
    const p = G.player;
    if (d === 'right') { p.x = 200; p.y = sp.a * 16; }
    if (d === 'left') { p.x = 24; p.y = sp.a * 16; }
    if (d === 'up') { p.x = sp.a * 16; p.y = 24; }
    if (d === 'down') { p.x = sp.a * 16; p.y = 136; }
    G.ents = [];
    return { d, sx: G.sx, sy: G.sy };
  });
  await run(30, { [setup.d]: true });
  await shot('scrolling');
  await run(90, { [setup.d]: true });
  const after = await page.evaluate(() => ({ sx: HH.game.sx, sy: HH.game.sy }));
  if (after.sx === setup.sx && after.sy === setup.sy) fail(`${name}: no screen change walking ${setup.d} (${JSON.stringify(after)})`);
  await shot('after-scroll');
}
