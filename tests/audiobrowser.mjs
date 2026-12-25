// Audio in the browser (Phase 6): the synth starts on the first tap, music follows the game
// (title, overworld and its regions, vault, cave, game over), every song and effect renders without errors,
// is not silent and does not clip. Writes listenable WAV previews to tests/out/audio/.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from '../tools/build.mjs';
import { root } from './lib.mjs';

const outDir = path.join(root, 'tests', 'out', 'audio');
fs.mkdirSync(outDir, { recursive: true });
if (!process.env.NO_BUILD) build();
const url = pathToFileURL(path.join(root, 'docs', 'index.html')).href;
let failures = 0;
const fail = (m) => { failures++; console.log('  FAIL ' + m); };

// pcm16: interleaved stereo samples
function wav(file, pcm16) {
  const n = pcm16.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(44100, 24);
  b.writeUInt32LE(176400, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(pcm16[i], 44 + i * 2);
  fs.writeFileSync(file, b);
}

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + '?manual&gfx=classic');
  await page.waitForFunction(() => window.HH && HH.booted);
  if (await page.evaluate(() => !!HH.audio.ctx)) fail('audio started before any input');
  await page.mouse.click(500, 300);
  await page.waitForFunction(() => HH.audio.ctx && HH.audio.ctx.state === 'running', null, { timeout: 5000 }).catch(() => fail('audio did not start on the first tap'));
  const trackAfter = async (fn) => { await page.evaluate(fn); await page.waitForTimeout(150); return page.evaluate(() => HH.audio.track); };
  const expect = async (label, fn, want) => { const t = await trackAfter(fn); if (t !== want) fail(`${label}: music is "${t}", wanted "${want}"`); };
  await expect('title', () => HH.setState('title'), 'title');
  await expect('overworld', () => { HH.quickStart(); HH.runFrames(4); }, 'ow');
  await expect('pause menu keeps the song', () => HH.setState('menu'), 'ow');
  await expect('the volcano plays its own theme', () => { HH.setState('play'); const G = HH.game, B = G.Q.macro.biome;
    let at = null; B.forEach((row, y) => row.forEach((b, x) => { if (!at && b === 'volcano' && G.ow.get(x, y)) at = [x, y]; }));
    G.teleport(at[0], at[1]); G.ents = []; G.hurtPlayer = () => {}; HH.audio.want(); HH.runFrames(HH.audio.REGION_HOLD + 10); }, 'ember');
  // a storm in the volcano: the drive comes in, on the theme's bar line; it lets go once calm again
  const storm = await page.evaluate(async () => {
    const A = HH.audio, WX = HH.weather, G = HH.game, B = WX.BIOME.volcano;
    G.s.frames = ((WX.STORM / 2 - B.off) % WX.CYCLE + WX.CYCLE) % WX.CYCLE;
    await new Promise(r => setTimeout(r, 400));
    const on = { layer: A.layerOn, mix: A.mix.storm };
    G.s.frames = ((WX.STORM + 600 - B.off) % WX.CYCLE + WX.CYCLE) % WX.CYCLE;
    await new Promise(r => setTimeout(r, 3600));
    return { on, off: { layer: A.layerOn, mix: A.mix.storm } };
  });
  if (!storm.on.layer || storm.on.mix !== 1) fail('the volcano storm brought no drive: ' + JSON.stringify(storm.on));
  if (storm.off.layer || storm.off.mix !== 0) fail('the drive stayed after the storm: ' + JSON.stringify(storm.off));
  await expect('back in the meadow', () => { HH.quickStart(); HH.audio.want(); HH.runFrames(HH.audio.REGION_HOLD + 10); }, 'ow');
  await expect('vault', () => { HH.setState('play'); const G = HH.game, [sx, sy] = G.Q.dungeons[1]; G.teleport(sx, sy);
    const d = G.ow.get(sx, sy).info.doors.find(d => d.kind === 'dungeon'); G.player.x = d.x * 16 + 4; G.player.y = (d.y + 1) * 16; G.player.dir = 'up';
    G.ents = []; G.hurtPlayer = () => {}; HH.runFrames(30, { up: true }); HH.runFrames(60); }, 'dungeon');
  await expect('guardian', () => { HH.game.ents.push({ def: { boss: 1 }, dead: false }); }, 'boss');
  await expect('guardian beaten', () => { HH.game.ents = HH.game.ents.filter(e => !(e.def && e.def.boss)); }, 'dungeon');
  await expect('game over', () => HH.setState('gameover'), 'gameover');
  // back from another app: the sound returns on the next tap, even if the phone left the context
  // stuck (closed, or a resume that never takes), by building a fresh one
  const back = async (label, breakIt) => {
    await page.evaluate(breakIt);
    const before = await page.evaluate(() => HH.audio.rebuilds);
    await page.mouse.click(500, 300);
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ state: HH.audio.ctx.state, n: HH.audio.rebuilds, t0: HH.audio.ctx.currentTime }));
    await page.waitForTimeout(300);
    const t1 = await page.evaluate(() => HH.audio.ctx.currentTime);
    if (r.state !== 'running' || !(t1 > r.t0)) fail(label + ': sound did not come back after a tap (' + r.state + ')');
    return r.n - before;
  };
  if ((await back('suspended while away', async () => { await HH.audio.ctx.suspend(); })) !== 0) fail('a plain suspend should resume, not rebuild');
  if ((await back('context closed while away', async () => { await HH.audio.ctx.close(); })) !== 1) fail('a closed context was not rebuilt');
  if ((await back('resume that never took', () => { HH.audio.stuck = true; })) !== 1) fail('a stuck context was not rebuilt');
  await expect('the song plays again after a rebuild', () => HH.setState('gameover'), 'gameover');
  // the iPhone app switcher: the page is hidden, then shown again. On iOS the first tap afterwards
  // always builds a fresh context (a resumed one can say 'running' yet stay silent); elsewhere the
  // old one is resumed and kept.
  const appSwitch = async (ios) => {
    await page.evaluate((ios) => {
      HH.audio.ios = ios;
      const hide = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); };
      window.dispatchEvent(new Event('blur')); hide(true); hide(false); window.dispatchEvent(new Event('focus'));
    }, ios);
    return back('app switch (' + (ios ? 'iOS' : 'other') + ')', () => {});
  };
  if ((await appSwitch(true)) !== 1) fail('iOS: the first tap after an app switch did not build a fresh context');
  if ((await back('second tap on iOS', () => {})) !== 0) fail('iOS: a later tap rebuilt again');
  if ((await appSwitch(false)) !== 0) fail('other phones: an app switch should resume, not rebuild');
  await page.evaluate(() => { HH.audio.ios = false; });
  // effects through the live synth
  const names = await page.evaluate(() => Object.keys(HH.audio.sfx));
  await page.evaluate((n) => { for (const k of n) HH.sfx(k); }, names);
  await page.waitForTimeout(300);
  // the graphics mode picks the sound: the same song restarts in the new tier
  for (const gfx of ['ultra', 'modern', 'classic']) {
    await page.evaluate((g) => { HH.options.gfx = g; HH.setState('title'); }, gfx);
    await page.waitForTimeout(150);
    if ((await page.evaluate(() => HH.audio.tier())) !== gfx) fail('tier does not follow graphics ' + gfx);
  }
  // main-thread cost of the orchestra (guardian theme, the busiest) at 4x CPU throttle
  {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => { HH.options.gfx = 'ultra'; HH.music('boss'); });
    await page.waitForFunction(() => HH.audio.samplesReady(), null, { timeout: 10000 }).catch(() => fail('the recordings did not unpack'));
    await page.waitForTimeout(300);
    if (!(await page.evaluate(() => HH.audio.playingRecordings()))) fail('Ultra is not playing the recordings');
    await page.evaluate(() => { HH.audio.cost = { n: 0, ms: 0, max: 0 }; });
    await page.waitForTimeout(4000);
    const c = await page.evaluate(() => HH.audio.cost);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const avg = c.ms / Math.max(1, c.n);
    console.log(`  ultra scheduling (4x throttle): ${avg.toFixed(2)} ms per tick, max ${c.max.toFixed(1)} ms, ${c.n} ticks`);
    // 2 ms per 30 ms tick is about 1 ms per frame at 4x throttle, beside a game frame of about 5 ms
    if (avg > 2) fail('the orchestra costs too much main-thread time: ' + avg.toFixed(2) + ' ms per tick');
  }
  // offline renders: every song in every tier, and every effect
  const levels = [];
  const songs = await page.evaluate(() => Object.keys(HH.audio.songs));
  const jobs = [];
  for (const tier of ['classic', 'modern', 'ultra', 'blocky']) { for (const n of songs) jobs.push(['song', n, tier]); for (const n of names) jobs.push(['sfx', n, tier]); }
  {
    for (const [kind, name, tier] of jobs) {
      const r = await page.evaluate(async ([name, isSfx, tier]) => {
        const s = HH.audio.songs[name];
        const secs = isSfx ? 2 : Math.min(26, s.once ? 8 : HH.audio.steps(s.p1) * 60 / s.bpm / s.div);
        const [L, R] = await HH.audio.renderOffline(name, secs, isSfx, tier);
        let peak = 0, sum = 0;
        const pcm = new Array(L.length * 2);
        for (let i = 0; i < L.length; i++) {
          for (const v of [L[i], R[i]]) { const a = Math.abs(v); if (a > peak) peak = a; sum += v * v; }
          pcm[i * 2] = Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))); pcm[i * 2 + 1] = Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767)));
        }
        return { peak, rms: Math.sqrt(sum / L.length / 2), pcm: isSfx ? null : pcm };
      }, [name, kind === 'sfx', tier]);
      levels.push(`${tier} ${kind} ${name} peak ${r.peak.toFixed(2)} rms ${r.rms.toFixed(3)}`);
      if (r.peak >= 1) fail(`${tier} ${kind} ${name} clips (peak ${r.peak.toFixed(2)})`);
      if (r.peak < (kind === 'sfx' ? 0.01 : 0.03)) fail(`${tier} ${kind} ${name} is silent`);
      if (r.pcm) wav(path.join(outDir, `${tier}-${name}.wav`), r.pcm);
    }
  }
  if (process.env.LEVELS) console.log(levels.join('\n'));
  if (errors.length) fail('console errors: ' + errors.slice(0, 5).join(' | '));
  await ctx.close();
} finally { await browser.close(); }
console.log(`audio browser: ${failures ? failures + ' failed' : 'all passed'}`);
process.exit(failures ? 1 : 0);
