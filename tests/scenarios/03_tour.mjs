// Visit one screen per biome (desktop only) and save screenshots for review.
export default async function ({ page, run, shot, name }) {
  if (name !== 'desktop') return;
  const stops = [[2, 3], [4, 1], [1, 0], [11, 5], [14, 1], [11, 0], [7, 0], [0, 6], [13, 4], [9, 5], [10, 5]];
  for (const [sx, sy] of stops) {
    await page.evaluate(([sx, sy]) => { HH.game.teleport(sx, sy); HH.game.player.inv = 9999; }, [sx, sy]);
    await run(70);
    await shot(`tour-${sx}-${sy}`);
  }
  await page.evaluate(() => { HH.game.player.inv = 0; HH.game.teleport(HH.game.Q.start.sx, HH.game.Q.start.sy); });
}
