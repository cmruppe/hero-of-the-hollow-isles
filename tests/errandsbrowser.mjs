// Side quests in the browser (Phase B): an errand cave with its gift, the Field Notes errand pages,
// the menu with tokens carried, the Sunken Forge (its door, the chasm crossed by the claw, the key
// island) and the Tide Whirl charging and spinning, in Classic, Modern and Ultra graphics.
// Fails on any console error. Screenshots go to tests/out/errands-*.png.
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
    const shot = (label) => page.screenshot({ path: path.join(outDir, `errands-${gfx}-${label}.png`) });
    await page.evaluate(() => { HH.quickStart(); const G = HH.game; G.hurtPlayer = () => {}; HH.items.give('lens'); HH.items.give('bow'); HH.setState('play'); });

    // the net-mender hands over the gull-keeper's net
    await page.evaluate(() => {
      const G = HH.game; G.msg = null;
      G.openCave(G.Q.caves.erGull, { sx: 6, sy: 5, x: 120, y: 96 }); HH.runFrames(400); G.msg = null;
      G.cave = null; G.area = 'ow';
      G.openCave(G.Q.caves.erNet, { sx: 9, sy: 7, x: 120, y: 96 }); HH.runFrames(200);
    });
    await shot('cave-gift');
    const offered = await page.evaluate(() => HH.game.ents.some(e => e.shop && e.item === 'net'));
    if (!offered) fail(gfx + ': the net is not offered');
    await page.evaluate(() => { const G = HH.game; G.buy(G.ents.find(e => e.shop && e.item === 'net')); HH.runFrames(30); });
    await shot('cave-take');

    // more errands under way, one done; then the menu and the Field Notes
    await page.evaluate(() => {
      const G = HH.game, take = (id) => { G.cave = null; G.area = 'ow'; G.openCave(G.Q.caves[id], { sx: 7, sy: 7, x: 120, y: 96 }); const w = G.ents.find(e => e.shop && !e.dead); if (w) G.buy(w); G.msg = null; };
      take('erQuarry'); take('erLamp'); take('erOil'); take('erLamp');
      G.s.items.sword = 1; take('erMaster');
      G.cave = null; G.area = 'ow'; G.enterRoom(G.makeRoom(7, 7)); G.msg = null;
      HH.items.give('spin'); HH.items.give('glove1');
      HH.setState('menu'); HH.runFrames(2);
    });
    await shot('menu');
    await page.evaluate(() => { HH.setState('book'); const b = HH.states.book; b.tab = 'q'; b.sel.q = 0; HH.runFrames(2); });
    await shot('notes-errand');
    await page.evaluate(() => { const b = HH.states.book; b.sel.q = HH.lore.errands().indexOf('lantern'); HH.runFrames(2); });
    await shot('notes-done');
    await page.evaluate(() => { const b = HH.states.book; b.sel.q = HH.lore.errands().indexOf('fins'); HH.runFrames(2); });
    await shot('notes-unmet');
    const bad = await page.evaluate(() => {
      const b = HH.states.book, out = [];
      HH.lore.errands().forEach((id, k) => { b.tab = 'q'; b.sel.q = k; try { b.update(); HH.render(); } catch (err) { out.push(id + ': ' + err); } });
      return out;
    });
    if (bad.length) fail(gfx + ': ' + bad.join('; '));

    // the Sunken Forge: its door on the overworld, then the chasm and the key island
    await page.evaluate(() => { const G = HH.game; HH.setState('play'); G.teleport(...G.Q.dungeons[10], 112, 112); G.placePlayerSafe(); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null; HH.runFrames(4); });
    await shot('forge-door');
    await page.evaluate(() => {
      const G = HH.game, D = HH.dungeon;
      D.open(10, { sx: G.Q.dungeons[10][0], sy: G.Q.dungeons[10][1], x: 120, y: 96 }); HH.runFrames(30); G.msg = null;
      const [x4, y4] = D.tableRoom(10, 3, 4); G.sx = x4; G.sy = y4; G.enterRoom(D.makeRoom(10, x4, y4)); G.ents = G.ents.filter(e => !e.isEnemy);
      HH.items.give('grapple'); G.s.bSel = 'grapple';
      const p = G.player; p.x = 160; p.y = 112; p.dir = 'up'; p.state = 'walk';
      HH.runFrames(1, { B: true }); HH.runFrames(16);
    });
    await shot('forge-chasm');
    if (!(await page.evaluate(() => HH.game.player.state === 'pull'))) fail(gfx + ': not reeled across the chasm');
    await page.evaluate(() => { HH.runFrames(40); });
    const across = await page.evaluate(() => HH.game.player.y);
    if (across !== 48) fail(gfx + ': not across the chasm, y=' + across);
    await page.evaluate(() => {
      const G = HH.game, D = HH.dungeon;
      const [x3, y3] = D.tableRoom(10, 3, 3); G.sx = x3; G.sy = y3; G.enterRoom(D.makeRoom(10, x3, y3)); G.ents = G.ents.filter(e => !e.isEnemy);
      const p = G.player, k = G.ents.find(e => e.vaultItem === 'key'); p.x = k.x; p.y = 128; p.dir = 'up'; p.state = 'walk';
      HH.runFrames(1, { B: true }); HH.runFrames(9);
    });
    await shot('forge-isle');

    // the Tide Whirl: charging (blade glowing), then mid-spin, on open ground
    await page.evaluate(() => {
      const G = HH.game; G.vault = null; G.area = 'ow'; G.teleport(G.Q.start.sx, G.Q.start.sy, G.Q.start.x, G.Q.start.y); G.ents = []; G.msg = null;
      G.s.bSel = 'bow'; G.player.dir = 'right'; G.player.state = 'walk';
      HH.runFrames(62, { A: true });
    });
    await shot('whirl-charge');
    if (!(await page.evaluate(() => HH.game.player.state === 'charge'))) fail(gfx + ': not charging');
    await page.evaluate(() => { HH.runFrames(6); });
    await shot('whirl-spin');
    if (!(await page.evaluate(() => HH.game.player.state === 'spin'))) fail(gfx + ': not spinning');

    if (errors.length) fail(gfx + ' console: ' + errors.slice(0, 5).join(' | '));
    console.log(`  ${gfx}: done`);
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(failures ? `errandsbrowser: ${failures} failure(s)` : 'errandsbrowser: all passed');
process.exit(failures ? 1 : 0);
