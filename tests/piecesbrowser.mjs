// Heart pieces in the browser (Phase 12): a piece lying on the open land in Quest 2, the HUD's
// part-filled heart at one, two and three pieces, the hold-up and its message, and the fourth piece
// making a whole heart, in Classic, Modern and Ultra graphics. Fails on any console error.
// Screenshots go to tests/out/pieces-*.png.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from '../tools/build.mjs';
import { root } from './lib.mjs';

const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
if (!process.env.NO_BUILD) build();
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
let failures = 0;
const fail = (m) => { failures++; console.log('  FAIL ' + m); };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const gfx of ['classic', 'modern', 'ultra', 'blocky']) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + '?manual&gfx=' + gfx);
    await page.waitForFunction(() => window.HH && HH.booted);
    const shot = (label) => page.screenshot({ path: path.join(outDir, `pieces-${gfx}-${label}.png`) });
    await page.evaluate(() => { HH.quickStart({ quest: 2 }); const G = HH.game; G.hurtPlayer = () => {}; HH.setState('play'); });

    // a piece out on the land, with the hero a few steps away
    const at = await page.evaluate(() => {
      const G = HH.game, [id, at] = Object.entries(G.Q.openPieces)[1];
      G.teleport(...at); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null;
      const p = G.room.screen.info.piece; HH.__piece = p;
      G.player.x = p.x * 16 + (p.x > 7 ? -40 : 40); G.player.y = p.y * 16;
      HH.runFrames(30);
      return { id, at, lying: G.ents.some(e => e.pieceId === id) };
    });
    if (!at.lying) fail(gfx + ': no piece lying at ' + at.at);
    await shot('open');

    // walk onto it: hold-up, then one piece in the HUD
    const took = await page.evaluate(() => {
      const G = HH.game, p = HH.__piece;
      G.player.x = p.x * 16; G.player.y = p.y * 16; HH.runFrames(20);
      return G.s.pieces;
    });
    if (took !== 1) fail(gfx + ': walking onto it gave ' + took + ' pieces');
    await shot('holdup');
    await page.evaluate(() => HH.runFrames(80));
    await shot('one');
    const hp0 = await page.evaluate(() => { const G = HH.game; G.msg = null; HH.items.give('piece'); HH.items.give('piece'); G.s.hp = G.s.maxHp - 20; HH.runFrames(200); G.msg = null; HH.runFrames(4); return G.s.maxHp; });
    await shot('three');
    const hp1 = await page.evaluate(() => { HH.items.give('piece'); HH.runFrames(80); return HH.game.s.maxHp; });
    await shot('whole');
    if (hp1 !== hp0 + 16) fail(gfx + ': the fourth piece gave ' + (hp1 - hp0) + ' max hp');

    if (errors.length) fail(gfx + ': console errors: ' + errors.slice(0, 4).join(' | '));
    console.log('  ' + gfx + ': heart pieces drawn');
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failures ? failures + ' failures' : 'heart pieces browser test passed');
process.exit(failures ? 1 : 0);
