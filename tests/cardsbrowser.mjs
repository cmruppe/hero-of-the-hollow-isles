// The card duel prototype (?cardtest) in the browser: Classic, Modern and Ultra on a phone (portrait
// and landscape) and a desktop. Touch plays by tapping a card, then a square; the desktop plays with
// the arrow keys and Space. Checks: moves land, the AI answers, a whole duel ends with the take
// screen, the page never scrolls or selects text, and no console errors.
// Mid-duel screenshots go to plans/cards-<mode>-<layout>.png; the end screens to tests/out/.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { root } from './lib.mjs';

if (!process.env.NO_BUILD) execFileSync(process.execPath, [path.join(root, 'tools', 'build.mjs')], { stdio: 'inherit' });
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
const outDir = path.join(root, 'tests', 'out'), planDir = path.join(root, 'plans');
fs.mkdirSync(outDir, { recursive: true });
const devices = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  land: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};
// C1b: a duel from a real Saltmere townsperson, and the deck builder, in this mode and layout.
// Screenshots: plans/cards-c1b-deck-<mode>-<layout>.png, and offer, duel, end and inn on the phone
async function townFlow(page, mode, lay, dev, run) {
  // a slow software GPU can miss one screenshot (Ultra at 3x); try again before calling it a failure
  const shot = async (what) => { if (what !== 'deck' && lay !== 'phone') return; for (let k = 0; k < 3; k++) { try { await page.screenshot({ path: path.join(planDir, `cards-c1b-${what}-${mode}-${lay}.png`), timeout: 30000 }); return; } catch (e) { if (k === 2) fail(`${mode}/${lay}: screenshot ${what}: ${e.message.split('\n')[0]}`); } } };
  const tapAt = async (x, y) => { const [px, py] = await page.evaluate(([x, y]) => HH.cards.ui.toPage(x, y), [x, y]); await page.touchscreen.tap(px, py); await run(2); };
  const key = async (k, n) => { for (let j = 0; j < (n || 1); j++) { await page.keyboard.press(k); await run(2); } };
  const state = () => page.evaluate(() => HH.stateName);
  // a new game, then walk into the fisher on Saltmere's dock screen
  await page.evaluate(() => {
    HH.quickStart(); HH.runFrames(10);
    const G = HH.game; G.cave = null; G.area = 'ow'; G.sx = 19; G.sy = 11; G.enterRoom(G.makeRoom(19, 11));
    G.player.x = 168; G.player.y = 64; G.player.dir = 'left'; G.msg = null;
    for (let f = 0; f < 300 && HH.stateName === 'play'; f++) HH.runFrames(1, { left: f < 10 });
    HH.runFrames(6);
  });
  if ((await state()) !== 'cardask') { fail(`${mode}/${lay}: the fisher offered no duel (${await state()})`); return; }
  await shot('offer');
  // CARDS: the deck builder
  if (dev.hasTouch) { const r = await page.evaluate(() => HH.cardtowns.askRects().opts[1]); await tapAt(r.x + r.w / 2, r.y + r.h / 2); }
  else { await key('ArrowLeft'); await key('Enter'); }
  if ((await state()) !== 'cardsdeck') { fail(`${mode}/${lay}: CARDS did not open the deck builder (${await state()})`); return; }
  // a bigger collection, so the grid has pages
  await page.evaluate(() => { HH.game.s.cards.c.push('tyrant', 'm_saltmere', 'wailer', 'gulper', 'hexmage', 'seed', 'kobold', 'gazer', 'rockfall', 'spid', 'bone', 'archer', 'lurk', 'devil', 'storm', 'seed', 'wraith'); HH.setState('cardsdeck', { back: () => HH.setState('cardask', { opp: 's_fisher', sel: 0 }) }); });
  await run(4);
  const deck0 = await page.evaluate(() => HH.states.cardsdeck.picks.length);
  if (dev.hasTouch) {
    // take one out of the column, bring the strongest card from the grid
    const L = await page.evaluate(() => HH.cards.deckUi.layout());
    await tapAt(L.deck[0].x + 8, L.deck[0].y + 8);
    await tapAt(L.grid[0].x + 10, L.grid[0].y + 10);
    await tapAt(L.down.x + 5, L.down.y + 10);
  } else {
    await key('ArrowLeft'); await key('ArrowUp', 5); await key('Space'); await key('ArrowRight'); await key('ArrowUp', 6); await key('Space'); await key('ArrowDown', 4);
  }
  const ds = await page.evaluate(() => { const D = HH.states.cardsdeck; return { picks: D.picks.length, first: D.picks.includes(0), top: D.top, zone: D.zone, cur: D.cur }; });
  if (deck0 !== 5 || ds.picks !== 5 || !ds.first) fail(`${mode}/${lay}: deck builder picks ${deck0} -> ${JSON.stringify(ds)}`);
  if (dev.hasTouch && !ds.top) fail(`${mode}/${lay}: the page arrow did not scroll`);
  await run(1); await shot('deck');
  // DONE, back to the offer, then DUEL
  if (dev.hasTouch) { const L = await page.evaluate(() => HH.cards.deckUi.layout()); await tapAt(L.done.x + 10, L.done.y + 5); }
  else await key('Escape');
  if ((await state()) !== 'cardask') { fail(`${mode}/${lay}: DONE did not go back to the offer (${await state()})`); return; }
  const saved = await page.evaluate(() => HH.game.s.cards.d.includes(HH.cards.strongest(HH.game.s.cards.c)[0]));
  if (!saved) fail(`${mode}/${lay}: the chosen deck was not saved`);
  if (dev.hasTouch) { const r = await page.evaluate(() => HH.cardtowns.askRects().opts[0]); await tapAt(r.x + r.w / 2, r.y + r.h / 2); }
  else { await run(4); await key('Enter'); }
  const du = await page.evaluate(() => { const S = HH.states.cards; return { st: HH.stateName, opp: S.oppId, real: !!(S.store && S.store.done), hand: S.d.hands[0].join(), deck: HH.game.s.cards.d.join() }; });
  if (du.st !== 'cards' || du.opp !== 's_fisher' || !du.real || du.hand !== du.deck) { fail(`${mode}/${lay}: no duel from the town ${JSON.stringify(du)}`); return; }
  // one move, a screenshot, then the AI finishes it and the player goes on
  await page.evaluate(() => { const S = HH.states.cards, C = HH.cards; for (let k = 0; k < 400 && !(S.d.turn === 0 && !S.anim.length && S.phase === 'play'); k++) HH.runFrames(1); const m = C.choose(S.d, { strength: 3, rng: HH.rng(1) }); S.play(m[0], m[1]); HH.runFrames(50); });
  await shot('duel');
  await page.evaluate(() => {
    const S = HH.states.cards, C = HH.cards;
    for (let k = 0; k < 4000 && S.phase !== 'end'; k++) { if (S.phase === 'play' && S.d.turn === 0 && !S.anim.length) { const m = C.choose(S.d, { strength: 3, rng: HH.rng(k) }); S.play(m[0], m[1]); } HH.runFrames(1); }
    HH.runFrames(80);
  });
  const res = await page.evaluate(() => HH.states.cards.result);
  if (res === 0) { if (dev.hasTouch) { await run(30); const r = await page.evaluate(() => HH.cards.ui.takeRects(HH.cards.ui.layout(), HH.states.cards.d.brought[1].length)[0]); await tapAt(r.x + 5, r.y + 5); await tapAt(r.x + 5, r.y + 5); } else { await run(30); await key('Space'); } }
  await run(70);
  await shot('end');
  if (dev.hasTouch) await tapAt(128, 100); else await key('Space');
  await run(4);
  // a first win: the fisher's gift is shown, then the town
  if ((await state()) === 'cardreveal') { await run(25); if (dev.hasTouch) await tapAt(128, 100); else await key('Space'); await run(4); }
  const after = await page.evaluate(() => ({ st: HH.stateName, n: HH.game.s.cards.n, msg: !!HH.game.msg }));
  if (after.st !== 'play' || after.n !== 1) fail(`${mode}/${lay}: the duel did not hand back to the town ${JSON.stringify(after)}`);
  // Tessaly and the rule board in the inn (desktop and phone)
  if (lay === 'phone') {
    await page.evaluate(() => { const G = HH.game; G.cave = null; G.openCave(G.caveDef('town:saltmere:19,10:0'), { sx: 19, sy: 10, x: 144, y: 64 }); HH.runFrames(200); G.msg = null; G.player.x = 96; G.player.y = 48; G.player.dir = 'up'; HH.runFrames(14); });
    await shot('inn');
  }
}
// C2: Cragwell's rule board opens the deck builder, Brannock's offer, a Palmrest duel (Shifting Sands
// and Mirage), a card pack from the shop, a cave hermit's offer and a Field Notes page with a card.
// Screenshots: plans/cards-c2-<what>-<mode>-<layout>.png (the pack reveal in every layout, the rest on the phone)
async function c2Flow(page, mode, lay, dev, run) {
  const shot = async (what, all) => { if (!all && lay !== 'phone') return; for (let k = 0; k < 3; k++) { try { await page.screenshot({ path: path.join(planDir, `cards-c2-${what}-${mode}-${lay}.png`), timeout: 30000 }); return; } catch (e) { if (k === 2) fail(`${mode}/${lay}: screenshot ${what}: ${e.message.split('\n')[0]}`); } } };
  const tapAt = async (x, y) => { const [px, py] = await page.evaluate(([x, y]) => HH.cards.ui.toPage(x, y), [x, y]); await page.touchscreen.tap(px, py); await run(2); };
  const key = async (k, n) => { for (let j = 0; j < (n || 1); j++) { await page.keyboard.press(k); await run(2); } };
  const state = () => page.evaluate(() => HH.stateName);
  // Cragwell's inn: the board, then CARDS
  await page.evaluate(() => {
    HH.setState('play'); const G = HH.game, CT = HH.cardtowns; G.cave = null;
    G.openCave(G.caveDef('town:cragwell:18,6:0'), { sx: 18, sy: 6, x: 48, y: 64 }); HH.runFrames(200); G.msg = null;
    G.player.x = CT.BOARD[0] * 16; G.player.y = (CT.BOARD[1] + 1) * 16; G.player.dir = 'up';
    for (let f = 0; f < 400 && HH.stateName === 'play'; f++) HH.runFrames(1);
    HH.runFrames(6);
  });
  if ((await state()) !== 'cardask') { fail(`${mode}/${lay}: the Cragwell board offered nothing (${await state()})`); return; }
  await shot('board');
  if (dev.hasTouch) { const r = await page.evaluate(() => HH.cardtowns.askRects(null).opts[0]); await tapAt(r.x + r.w / 2, r.y + r.h / 2); }
  else { await key('ArrowLeft'); await key('Enter'); }
  if ((await state()) !== 'cardsdeck') fail(`${mode}/${lay}: the board did not open the deck builder (${await state()})`);
  await run(5); if (dev.hasTouch) { const L = await page.evaluate(() => HH.cards.deckUi.layout()); await tapAt(L.done.x + 10, L.done.y + 5); } else await key('Escape');
  await run(4);
  if ((await state()) !== 'play') fail(`${mode}/${lay}: the deck builder did not go back to the inn (${await state()})`);
  // Old Brannock at the table
  await page.evaluate(() => {
    const G = HH.game, CT = HH.cardtowns; G.msg = null;
    for (let f = 0; f < 40; f++) HH.runFrames(1, { down: true });
    G.player.x = (CT.SEAT[0] + 1) * 16 + 2; G.player.y = CT.SEAT[1] * 16; G.player.dir = 'left';
    for (let f = 0; f < 300 && HH.stateName === 'play'; f++) HH.runFrames(1, { left: f < 8 });
    HH.runFrames(6);
  });
  const br = await page.evaluate(() => ({ st: HH.stateName, opp: HH.state.opp }));
  if (br.st !== 'cardask' || br.opp !== 'c_master') fail(`${mode}/${lay}: no offer from Brannock ${JSON.stringify(br)}`);
  else await shot('brannock');
  // a Palmrest duel: Shifting Sands and Mirage
  await page.evaluate(() => { HH.setState('play'); HH.cardtowns.duel('p_gambler'); HH.runFrames(4); const S = HH.states.cards, C = HH.cards; for (let k = 0; k < 400 && !(S.d.turn === 0 && !S.anim.length && S.phase === 'play'); k++) HH.runFrames(1); const m = C.choose(S.d, { strength: 3, rng: HH.rng(2) }); S.play(m[0], m[1]); HH.runFrames(50); });
  const pd = await page.evaluate(() => ({ st: HH.stateName, rules: Object.keys(HH.states.cards.rules).join() }));
  if (pd.st !== 'cards' || pd.rules !== 'sands,mirage') fail(`${mode}/${lay}: Palmrest duel ${JSON.stringify(pd)}`);
  await shot('palmrest');
  // a card pack from the Cragwell shop
  await page.evaluate(() => {
    HH.setState('play'); const G = HH.game; G.cave = null; G.s.shells = 100;
    G.openCave(G.caveDef('town:cragwell:18,7:0'), { sx: 18, sy: 7, x: 48, y: 64 }); HH.runFrames(200); G.msg = null;
  });
  await shot('shop');
  await page.evaluate(() => { const G = HH.game, pk = G.ents.find(e => e.item === 'cardpack'); G.player.x = pk.x; G.player.y = pk.y + 20; G.player.dir = 'up'; for (let f = 0; f < 60 && HH.stateName === 'play'; f++) HH.runFrames(1, { up: true }); HH.runFrames(30); });
  const pk = await page.evaluate(() => ({ st: HH.stateName, p: HH.game.s.cards.p, shells: HH.game.s.shells, n: (HH.state.cards || []).length }));
  if (pk.st !== 'cardreveal' || pk.p !== 1 || pk.shells !== 70 || pk.n !== 3) fail(`${mode}/${lay}: the pack did not open ${JSON.stringify(pk)}`);
  else await shot('pack', true);
  if (dev.hasTouch) await tapAt(128, 120); else await key('Space');
  await run(4);
  if ((await state()) !== 'play') fail(`${mode}/${lay}: the reveal did not go back to play (${await state()})`);
  // the lake hermit's cave
  await page.evaluate(() => {
    const G = HH.game, def = G.Q.caves.hintE; G.cave = null; G.s.items.lens = 1;
    G.openCave(def, { sx: def.at[0], sy: def.at[1], x: 120, y: 80 }); HH.runFrames(120); G.msg = null;
    G.player.x = 120; G.player.y = 96; G.player.dir = 'up';
    for (let f = 0; f < 400 && HH.stateName === 'play'; f++) HH.runFrames(1, { up: f < 20 });
    HH.runFrames(6);
  });
  const hm = await page.evaluate(() => ({ st: HH.stateName, opp: HH.state.opp }));
  if (hm.st !== 'cardask' || hm.opp !== 'k_lake') fail(`${mode}/${lay}: no offer from the lake hermit ${JSON.stringify(hm)}`);
  else await shot('hermit');
  // the Field Notes: a Bone card held
  await page.evaluate(() => {
    HH.setState('play'); HH.cardcollect.give(['bone_g']);
    const B = HH.states.book; HH.setState('book'); const i = B.listOf('e').indexOf('bone'); B.tab = 'e'; B.sel.e = i; B.top.e = Math.max(0, i - 4); HH.runFrames(4);
  });
  const nb = await page.evaluate(() => ({ st: HH.stateName, has: HH.lore.pageLines('e', 'bone').some(l => l.text && l.text.startsWith('CARDS HELD: ')) }));
  if (nb.st !== 'book' || !nb.has) fail(`${mode}/${lay}: Field Notes ${JSON.stringify(nb)}`);
  await shot('notes');
  await page.evaluate(() => HH.setState('play'));
}
// C3: the shop row with the pack, long names on the reveal, the inn offer, a warden's card, Quest 2's
// board and a Quest 2 duel (Tally), and a Custom Quest hermit and board.
// Screenshots: plans/cards-c3-<what>-<mode>-<layout>.png (the reveal in every layout, the rest on the phone)
async function c3Flow(page, mode, lay, dev, run) {
  const shot = async (what, all) => { if (!all && lay !== 'phone') return; for (let k = 0; k < 3; k++) { try { await page.screenshot({ path: path.join(planDir, `cards-c3-${what}-${mode}-${lay}.png`), timeout: 30000 }); return; } catch (e) { if (k === 2) fail(`${mode}/${lay}: screenshot ${what}: ${e.message.split('\n')[0]}`); } } };
  const ev = (f, a) => page.evaluate(f, a);
  // a fresh Quest 1: the Saltmere shop with nothing else to sell, then with pods
  await ev(() => { HH.setState('play'); HH.quickStart(); HH.runFrames(10); const G = HH.game; G.s.flags['bt:shop'] = 1; /* Saltmere's bottle, sold once: statuses.mjs */ G.cave = null; G.openCave(G.caveDef('town:saltmere:19,12:0'), { sx: 19, sy: 12, x: 160, y: 64 }); HH.runFrames(200); G.msg = null; HH.runFrames(2); });
  const row = await ev(() => HH.game.ents.filter(e => e.shop && !e.dead).map(e => e.item + '@' + (e.x + 8) + ',' + (e.y + 16)).join());
  if (row !== 'cardpack@120,104') fail(`${mode}/${lay}: the pack is not on the row: ${row}`);
  await shot('shop-alone');
  await ev(() => { const G = HH.game, s = G.s; Object.assign(s.items, { bombs: 1, bow: 1, arrows: 1, letter: 1 }); s.bombs = 0; s.shells = 300; G.cave = null; const sm = HH.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell'); G.openCave(G.caveDef(sm.id), { sx: 18, sy: 7, x: 48, y: 64 }); HH.runFrames(200); G.msg = null; HH.runFrames(2); });
  await shot('shop-full');
  // long names on the reveal
  await ev(() => { HH.setState('cardreveal', { title: 'THE PACK HOLDS', cards: ['spid', 'sleep_b', 'kobold_r'] }); HH.runFrames(40); });
  await shot('names', true);
  await ev(() => HH.setState('play'));
  // Tessaly's offer beside the inn's bed
  await ev(() => {
    const G = HH.game, CT = HH.cardtowns; G.cave = null; G.openCave(G.caveDef('town:saltmere:19,10:0'), { sx: 19, sy: 10, x: 144, y: 64 }); HH.runFrames(200); G.msg = null;
    G.player.x = (CT.SEAT[0] + 1) * 16 + 2; G.player.y = CT.SEAT[1] * 16; G.player.dir = 'left';
    for (let f = 0; f < 300 && HH.stateName === 'play'; f++) HH.runFrames(1, { left: f < 8 });
    HH.runFrames(6);
  });
  if ((await ev(() => HH.stateName)) !== 'cardask') fail(`${mode}/${lay}: no offer from Tessaly`);
  await shot('inn-offer');
  // a warden's card on the lair screen
  await ev(() => {
    HH.setState('play'); const G = HH.game, [sx, sy] = HH.wardens.sites().reedmaw; G.cave = null; G.area = 'ow'; G.sx = sx; G.sy = sy; G.enterRoom(G.makeRoom(sx, sy));
    G.player.x = 120; G.player.y = 136; for (const e of G.ents) if (e.isEnemy) e.dead = true;
    G.onWardenDown({ warden: 'reedmaw', type: HH.quests.WARDENS.reedmaw.enemy }); HH.runFrames(80);
  });
  if (!(await ev(() => HH.game.ents.some(e => e.kind === 'card' && e.card === 'reedmaw' && !e.dead)))) fail(`${mode}/${lay}: no warden card`);
  await shot('warden');
  // Quest 2: Cragwell's board, then a duel with Brannock's Quest 2 deck
  await ev(() => {
    HH.setState('play'); HH.quickStart({ quest: 2 }); HH.runFrames(10); const G = HH.game, CT = HH.cardtowns; G.cave = null;
    G.openCave(G.caveDef('town:cragwell:18,6:0'), { sx: 18, sy: 6, x: 48, y: 64 }); HH.runFrames(200); G.msg = null;
    G.player.x = CT.BOARD[0] * 16; G.player.y = (CT.BOARD[1] + 1) * 16; G.player.dir = 'up';
    for (let f = 0; f < 400 && HH.stateName === 'play'; f++) HH.runFrames(1);
    HH.runFrames(6);
  });
  const b2 = await ev(() => ({ st: HH.stateName, msg: HH.game.msg ? HH.game.msg.lines.join(' ') : '' }));
  if (b2.st !== 'cardask' || !b2.msg.includes('TALLY')) fail(`${mode}/${lay}: Quest 2 board ${JSON.stringify(b2)}`);
  await shot('q2-board');
  await ev(() => { HH.setState('play'); HH.cardtowns.duel('c_master2'); HH.runFrames(4); const S = HH.states.cards, C = HH.cards; for (let k = 0; k < 400 && !(S.d.turn === 0 && !S.anim.length && S.phase === 'play'); k++) HH.runFrames(1); const m = C.choose(S.d, { strength: 3, rng: HH.rng(3) }); S.play(m[0], m[1]); HH.runFrames(50); });
  const d2 = await ev(() => Object.keys(HH.states.cards.rules).join());
  if (d2 !== 'stonecount,landslide,tally') fail(`${mode}/${lay}: Quest 2 duel rules ${d2}`);
  await shot('q2-duel');
  // Custom Quest: a dealt hermit, and Palmrest's dealt rules
  await ev(() => {
    HH.setState('play'); const code = HH.custom.encode(HH.custom.defaults(), 'CARDSEED'); HH.saves.startFrom(HH.custom.newSave('WREN', code)); HH.runFrames(10);
    const G = HH.game, [cid] = Object.keys(HH.cardtowns.caves()), def = G.Q.caves[cid]; G.s.items.lens = 1; G.cave = null;
    G.openCave(def, { sx: def.at[0], sy: def.at[1], x: 120, y: 80 }); HH.runFrames(120); G.msg = null;
    G.player.x = 120; G.player.y = 96; G.player.dir = 'up';
    for (let f = 0; f < 400 && HH.stateName === 'play'; f++) HH.runFrames(1, { up: f < 20 });
    HH.runFrames(6);
  });
  const ch = await ev(() => ({ st: HH.stateName, opp: HH.state.opp }));
  if (ch.st !== 'cardask' || !/^x_k_/.test(ch.opp || '')) fail(`${mode}/${lay}: Custom Quest hermit ${JSON.stringify(ch)}`);
  await shot('custom-hermit');
  await ev(() => HH.setState('play'));
}
let failed = 0;
const fail = (m) => { failed++; console.log('  FAIL ' + m); };
const only = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const mode of ['classic', 'modern', 'ultra', 'blocky']) for (const [lay, dev] of Object.entries(devices)) {
    if (only.length && !only.includes(mode) && !only.includes(lay)) continue;
    const ctx = await browser.newContext(dev);
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error' && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url + `?manual&gfx=${mode}&cardtest=s_fisher,3`);
    await page.waitForFunction(() => window.HH && HH.booted);
    const run = (n) => page.evaluate((n) => HH.runFrames(n), n);
    const st = () => page.evaluate(() => { const S = HH.states.cards, d = S.d; return { state: HH.stateName, moves: d.moves, turn: d.turn, phase: S.phase, zone: S.zone, hand: d.hands[0].length, board: d.board.map(c => c ? c.owner : -1) }; });
    await run(4);
    if ((await st()).state !== 'cards') { fail(`${mode}/${lay}: not on the duel screen`); await ctx.close(); continue; }
    // wait for the opponent if they go first
    const settle = async () => { for (let k = 0; k < 20; k++) { const s = await st(); if (s.phase !== 'play' || (s.turn === 0 && !(await page.evaluate(() => HH.states.cards.anim.length)))) return s; await run(10); } return st(); };
    // one move by the player: touch taps a hand card then a square; keys move the cursor
    const myMove = async (k) => {
      const s0 = await settle();
      if (s0.phase !== 'play') return false;
      const cell = s0.board.indexOf(-1);
      if (dev.hasTouch) {
        const [hx, hy] = await page.evaluate((k) => { const U = HH.cards.ui, L = U.layout(), S = HH.states.cards, r = U.handRects(L, S.d.hands[0].length, 0, S.sel)[k]; return U.toPage(r.x + r.w / 2, r.y + 6); }, k);
        await page.touchscreen.tap(hx, hy); await run(2);
        const [cx, cy] = await page.evaluate((c) => { const U = HH.cards.ui, r = U.layout().cells[c]; return U.toPage(r.x + r.w / 2, r.y + r.h / 2); }, cell);
        await page.touchscreen.tap(cx, cy); await run(2);
      } else {
        for (let j = 0; j < 6; j++) { await page.keyboard.press('ArrowUp'); await run(2); }
        for (let j = 0; j < k; j++) { await page.keyboard.press('ArrowDown'); await run(2); }
        await page.keyboard.press('Space'); await run(2);
        // walk the cursor to the cell
        const cur = await page.evaluate(() => HH.states.cards.cur);
        const [r0, c0, r1, c1] = [(cur / 3) | 0, cur % 3, (cell / 3) | 0, cell % 3];
        for (let j = r0; j < r1; j++) { await page.keyboard.press('ArrowDown'); await run(2); }
        for (let j = r0; j > r1; j--) { await page.keyboard.press('ArrowUp'); await run(2); }
        for (let j = c0; j < c1; j++) { await page.keyboard.press('ArrowRight'); await run(2); }
        for (let j = c0; j > c1; j--) { await page.keyboard.press('ArrowLeft'); await run(2); }
        await page.keyboard.press('Space'); await run(2);
      }
      const s1 = await st();
      if (s1.moves !== s0.moves + 1 || s1.board[cell] !== 0 && s1.board[cell] !== 1) { fail(`${mode}/${lay}: move did not land (${JSON.stringify(s0)} -> ${JSON.stringify(s1)})`); return false; }
      return true;
    };
    await myMove(1);
    await settle();
    await myMove(0);
    await settle();
    // mid-duel: a card picked, the cursor on the board
    if (dev.hasTouch) {
      const [hx, hy] = await page.evaluate(() => { const U = HH.cards.ui, L = U.layout(), S = HH.states.cards, r = U.handRects(L, S.d.hands[0].length, 0, S.sel)[1]; return U.toPage(r.x + r.w / 2, r.y + 6); });
      await page.touchscreen.tap(hx, hy); await run(2);
    } else { await page.keyboard.press('Space'); await run(2); }
    const mid = await st();
    if (mid.zone !== 'board') fail(`${mode}/${lay}: picking a card did not move to the board`);
    await run(1);
    await page.screenshot({ path: path.join(planDir, `cards-${mode}-${lay}.png`) });
    // finish the duel
    await page.keyboard.press('Escape'); await run(2);
    for (let k = 0; k < 6; k++) { const s = await settle(); if (s.phase !== 'play') break; await myMove(0); }
    await run(60);
    const end = await st();
    if (end.phase !== 'end' || end.moves !== 9) fail(`${mode}/${lay}: duel did not end ${JSON.stringify(end)}`);
    let res = await page.evaluate(() => HH.states.cards.result);
    await page.screenshot({ path: path.join(outDir, `cards-${mode}-${lay}-end.png`) });
    if (res !== 0) {
      // play a duel the player wins (a strong player AI against the child) to reach the take screen
      res = await page.evaluate(() => {
        const C = HH.cards, S = HH.states.cards;
        for (let seed = 1; seed < 40; seed++) {
          HH.setState('cards', { opp: 's_child', seed });
          for (let k = 0; k < 400 && S.phase === 'play'; k++) {
            if (S.d.turn === 0 && !S.anim.length) { const m = C.choose(S.d, { strength: 3, rng: HH.rng(seed + k) }); S.play(m[0], m[1]); }
            HH.runFrames(5);
          }
          HH.runFrames(40);
          if (S.result === 0) return 0;
        }
        return S.result;
      });
      if (res !== 0) fail(`${mode}/${lay}: no winning duel to test the take screen`);
    }
    // the take screen: tap (or Space) twice on a card to take it
    if (res === 0) {
      if (dev.hasTouch) {
        for (let k = 0; k < 2; k++) { const [x, y] = await page.evaluate(() => { const U = HH.cards.ui, r = U.takeRects(U.layout(), 5)[2]; return U.toPage(r.x + r.w / 2, r.y + r.h / 2); }); await page.touchscreen.tap(x, y); await run(3); }
      } else { await run(30); await page.keyboard.press('Space'); await run(3); }
      const tk = await page.evaluate(() => HH.states.cards.taken);
      if (!tk || !tk.id || tk.id === 'none') fail(`${mode}/${lay}: no card taken after a win`);
      await page.screenshot({ path: path.join(outDir, `cards-${mode}-${lay}-taken.png`) });
    } else await run(60);
    // other towns' rules, for review: Palmrest (element squares, hidden hands) and Cragwell in Quest 2
    if (lay === 'phone') for (const q of ['s_fisher,4,palmrest', 's_merchant,2,cragwell,2']) {
      await page.evaluate((q) => { HH.cards.debug(q); HH.runFrames(4); }, q);
      for (let k = 0; k < 3; k++) { await settle(); await myMove(0); }
      await settle(); await run(2);
      await page.screenshot({ path: path.join(outDir, `cards-${mode}-${q.split(',')[2]}.png`) });
    }
    await townFlow(page, mode, lay, dev, run);
    await c2Flow(page, mode, lay, dev, run);
    await c3Flow(page, mode, lay, dev, run);
    // the page never scrolled, zoomed or selected text
    const pg = await page.evaluate(() => ({ sx: scrollX, sy: scrollY, sel: String(getSelection()), vv: window.visualViewport ? visualViewport.scale : 1 }));
    if (pg.sx || pg.sy || pg.sel || pg.vv !== 1) fail(`${mode}/${lay}: page moved ${JSON.stringify(pg)}`);
    if (errors.length) fail(`${mode}/${lay}: console: ` + errors.slice(0, 4).join(' | '));
    console.log(`  ${mode}/${lay}: result ${res}, score ${JSON.stringify(await page.evaluate(() => HH.cards.score(HH.states.cards.d)))}`);
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(failed ? `cards browser: ${failed} failed` : 'cards browser: all passed');
process.exit(failed ? 1 : 0);
