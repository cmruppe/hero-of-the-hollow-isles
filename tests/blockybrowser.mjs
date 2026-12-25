// Blocky graphics in the browser: the playfield is whole 8x8 blocks in the 16 colours, small solid
// things keep their own colour, sprites and text use only the 16 colours, a sprite never takes the
// colour of the block under it, fire swaps red and orange, the font is bold (7 pixels a letter) and
// wraps to fit, every hand-drawn foe fits its sprite with one colour a family (B2), switching back to Classic restores Classic, and the sound tier is 'blocky'.
// Screenshots go to tests/out/blocky-*.png.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { root } from './lib.mjs';

if (!process.env.NO_BUILD) execFileSync(process.execPath, [path.join(root, 'tools', 'build.mjs')], { stdio: 'inherit' });
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
let failed = 0;
const fail = (m) => { failed++; console.log('  FAIL ' + m); };
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 760 } })).newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + '?manual&gfx=blocky');
  await page.waitForFunction(() => window.HH && HH.booted);
  const shot = async (name) => {
    const box = await page.evaluate(() => { const r = HH.gfx.ctx.canvas.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
    await page.screenshot({ path: path.join(outDir, 'blocky-' + name + '.png'), clip: box });
  };
  await page.evaluate(() => { HH.runFrames(30); });
  await shot('title');
  const r = await page.evaluate(() => {
    const out = [], B = HH.blocky, G = HH.game, ctx = HH.gfx.ctx, PAL = new Set(Object.values(B.PAL));
    HH.quickStart(); HH.runFrames(20);
    G.s.shells = 42; G.s.bombs = 4; G.hurtPlayer = () => {};
    G.teleport(7, 7, 120, 112); HH.runFrames(30); G.msg = null;
    G.ents.forEach(e => { if (e.isEnemy) e.dead = true; }); HH.runFrames(1);
    for (const [t, x, y] of [['tusk', 48, 48], ['blob', 192, 64]]) { const e = new HH.Enemy(t, 0, x, y); e.spawnT = 0; G.spawn(e); }
    for (const [k, x, y] of [['heart', 80, 128], ['shell', 96, 128]]) G.spawn(new HH.Pickup(x, y, k));
    HH.runFrames(2);
    if (!B.on) out.push('Blocky is not on with ?gfx=blocky');
    if (HH.gfx.R !== 1) out.push('Blocky drew at R ' + HH.gfx.R + ', not the pixel canvas');
    if (HH.audio.tier() !== 'blocky') out.push('the sound tier is ' + HH.audio.tier());
    // the room: whole blocks of one palette colour
    const room = G.room.canvas(HH.frame), d = room.getContext('2d').getImageData(0, 0, 256, 176).data, hex = (i) => '#' + [0, 1, 2].map(k => d[i + k].toString(16).padStart(2, '0')).join('');
    let mixed = 0, off = 0;
    for (let by = 0; by < 22; by++) for (let bx = 0; bx < 32; bx++) {
      const c0 = hex(((by * 8) * 256 + bx * 8) * 4);
      if (!PAL.has(c0)) off++;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (hex(((by * 8 + y) * 256 + bx * 8 + x) * 4) !== c0) { mixed++; y = 8; break; }
    }
    if (mixed) out.push(mixed + ' playfield blocks are not one colour');
    if (off) out.push(off + ' playfield blocks are not in the 16 colours');
    if (!G.room.blk) out.push('the room kept no block map');
    // every pixel on screen is one of the 16 colours
    const sd = ctx.getImageData(0, 0, 256, HH.hudH + 176).data, stray = new Set();
    for (let i = 0; i < sd.length; i += 4) { if (sd[i + 3] < 255) continue; const h = '#' + [0, 1, 2].map(k => sd[i + k].toString(16).padStart(2, '0')).join(''); if (!PAL.has(h)) stray.add(h); }
    if (stray.size) out.push('colours outside the 16 on screen: ' + [...stray].slice(0, 6).join(' '));
    // a sprite on a block of its own colour takes the partner colour
    const col = B.colourOf('hero_d0', 'hero'), cv = B.sprite('hero_d0', 'hero', false, 0, col), sp = cv.getContext('2d').getImageData(0, 0, 16, 16).data;
    for (let i = 0; i < sp.length; i += 4) if (sp[i + 3] > 0 && '#' + [0, 1, 2].map(k => sp[i + k].toString(16).padStart(2, '0')).join('') === B.PAL[col]) { out.push('the hero kept ' + col + ' on a ' + col + ' block'); break; }
    // hand art: the hero is 8x8 cells of 2x2 pixels
    const hd = B.sprite('hero_d0', 'hero', false, 0, null).getContext('2d').getImageData(0, 0, 16, 16).data;
    for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) { const a = hd[(y * 16 + x) * 4 + 3]; if (hd[(y * 16 + x + 1) * 4 + 3] !== a || hd[((y + 1) * 16 + x) * 4 + 3] !== a) { out.push('hero art is not in 2x2 cells'); y = 16; break; } }
    // B2: every hand-drawn piece fits its sprite, and a family of frames keeps one colour
    for (const [n, a] of Object.entries(B.ART)) { const s = HH.gfx.SPR[n]; if (!s) out.push('art for a missing sprite: ' + n); else if (!B.fits(a, s.w, s.h)) out.push('art does not fit: ' + n); }
    for (const fam of ['tusk', 'kob', 'bulw', 'snake', 'archer', 'warden', 'brinehorn', 'cinderback', 'galebeak', 'reedmaw', 'gorgle', 'devil', 'eye', 'gast', 'hero']) {
      const cols = new Set(Object.keys(B.ART).filter(n => n.replace(/(_[dur][0-9a]|[0-9])$/, '') === fam).map(n => B.colourOf(n, 'teal')));
      if (cols.size !== 1) out.push(fam + ' frames take ' + cols.size + ' colours');
    }
    for (const w of ['brinehorn', 'cinderback', 'galebeak', 'reedmaw']) for (let f = 0; f < 4; f++) if (!B.ART[w + f]) out.push('no Blocky art for ' + w + f);
    // B3: hand art covers every sprite of 12 pixels or more (buildings are drawn as blocks; the
    // underground shaft keeps its shrunk Classic art)
    const bare = Object.keys(HH.gfx.SPR).filter(k => !B.ART[k] && HH.gfx.SPR[k].w >= 12 && HH.gfx.SPR[k].h >= 12 && !/^t[wrt]_/.test(k) && k !== 'u_shaft');
    if (bare.length) out.push('no Blocky art: ' + bare.join(' '));
    // fire: the two flame frames swap red and orange
    if (B.colourOf('flame0', 'fire') !== 'red' || B.colourOf('flame1', 'fire') !== 'orange') out.push('flames do not swap red and orange');
    // the font is bold and 7 pixels a letter, and wrapping makes room for it
    if (HH.gfx.textW('ABC') !== 21) out.push('text width ' + HH.gfx.textW('ABC') + ' for 3 letters');
    const lines = HH.gfx.wrap('THE QUICK RED FOX JUMPS OVER THE LAZY BROWN DOG AND RUNS AWAY', 40);
    if (lines.some(l => HH.gfx.textW(l) > 40 * 6)) out.push('a wrapped line is wider than its box');
    return out;
  });
  r.forEach(fail);
  await shot('overworld');
  // B3: a town's buildings are whole 8x8 blocks, with a black doorway in the bottom row
  const town = await page.evaluate(() => {
    const out = [], G = HH.game;
    G.cave = null; G.area = 'ow'; G.sx = 19; G.sy = 11; G.msg = null; G.enterRoom(G.makeRoom(19, 11)); G.placePlayerSafe(); HH.runFrames(20);
    const b = HH.towns.pieces(G.room).find(it => it.b);
    if (!b) return ['no building in Saltmere'];
    const w = HH.townArt.KINDS[b.b.kind].w * 16, x0 = b.b.x * 16, y0 = b.b.y * 16, d = G.room.canvas(HH.frame).getContext('2d').getImageData(x0, y0, w, 48).data;
    const at = (x, y) => { const i = (y * w + x) * 4; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; };
    for (let by = 0; by < 6; by++) for (let bx = 0; bx < w / 8; bx++) { const c = at(bx * 8, by * 8); for (let k = 0; k < 64; k++) if (at(bx * 8 + (k & 7), by * 8 + (k >> 3)) !== c) { out.push('building block ' + bx + ',' + by + ' is not one colour'); by = 6; bx = 99; break; } }
    if (at(w / 2, 44) !== 0) out.push('no black doorway in the middle of the bottom row');
    return out;
  });
  town.forEach(fail);
  await shot('town');
  // a vault, a shop and the pause menu
  await page.evaluate(() => {
    const G = HH.game, [sx, sy] = G.Q.dungeons[1]; G.teleport(sx, sy);
    const d = G.ow.get(sx, sy).info.doors.find(d => d.kind === 'dungeon'); G.player.x = d.x * 16 + 4; G.player.y = (d.y + 1) * 16; G.player.dir = 'up';
    G.ents = []; HH.runFrames(30, { up: true }); HH.runFrames(60); G.msg = null; HH.runFrames(1);
  });
  await shot('vault');
  await page.evaluate(() => {
    const G = HH.game, sm = HH.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell');
    G.area = 'ow'; G.cave = null; G.s.shells = 300;
    G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(62);
  });
  await shot('shop');
  await page.evaluate(() => { HH.setState('menu'); HH.runFrames(3); });
  await shot('menu');
  // back to Classic: the normal font, colours and sprites return
  const back = await page.evaluate(() => {
    const out = [];
    HH.options.gfx = 'classic'; HH.setState('play'); HH.runFrames(2);
    if (HH.blocky.on) out.push('Blocky stayed on in Classic');
    if (HH.gfx.textW('ABC') !== 18) out.push('Classic text width ' + HH.gfx.textW('ABC'));
    if (HH.gfx.col('#123456') !== '#123456') out.push('Classic colours still snap');
    if (HH.audio.tier() !== 'classic') out.push('the sound tier stayed ' + HH.audio.tier());
    return out;
  });
  back.forEach(fail);
  if (errors.length) fail('console errors: ' + errors.slice(0, 4).join(' | '));
  await page.close();
} finally {
  await browser.close();
}
console.log(failed ? `blocky browser: ${failed} failed` : 'blocky browser: all passed');
process.exit(failed ? 1 : 0);
