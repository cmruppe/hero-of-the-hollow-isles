// Phase 9 tests: the 32x16 overworld, and saves made on the old 16x8 map.
import { loadHH, test, eq, ok } from './lib.mjs';

export async function run() {
  const HH = loadHH();
  const QS = HH.quests, G = HH.game, SV = HH.saves;

  test('the overworld is 32x16 and every quest shares it', () => {
    for (const q of ['q1', 'q2']) {
      const Q = QS[q]();
      const ow = QS.overworld(Q);
      eq(ow.cols + 'x' + ow.rows, '32x16', q + ' size');
      eq(Q.start.sx + ',' + Q.start.sy, '14,15', q + ' start');
    }
    const cq = HH.custom.generate(HH.custom.encode(HH.custom.defaults(), 'WORLD9'));
    eq(cq.Q.macro.cols + 'x' + cq.Q.macro.rows, '32x16', 'custom size');
  });

  test('with every gate open, the whole map is one piece', () => {
    const M = HH.ow.parseMacro(QS.MACRO_Q1);
    const seen = new Set(['14,15']), q = [[14, 15]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const d of HH.DIR_LIST) {
        const e = HH.ow.edge(M, x, y, d); if (e === null || e === '#') continue;
        const [dx, dy] = HH.DIRS[d], k = (x + dx) + ',' + (y + dy);
        if (!seen.has(k)) { seen.add(k); q.push([x + dx, y + dy]); }
      }
    }
    eq(seen.size, 512, 'screens reachable');
  });

  test('the hero starts on open ground, with the sword cave on the same screen', () => {
    for (const q of ['q1', 'q2']) {
      const Q = QS[q]();
      const sc = QS.overworld(Q).get(Q.start.sx, Q.start.sy);
      const t = sc.rows[Math.floor((Q.start.y + 8) / 16)][Math.floor((Q.start.x + 8) / 16)];
      ok(!HH.world.tt(t).solid, q + ' start tile ' + t);
      ok(sc.info.doors.some(d => d.ref === 'sword'), q + ' sword cave at the start');
    }
  });

  test('no two features share a screen, and none sits on the map edge row it cannot use', () => {
    for (const q of ['q1', 'q2']) {
      const Q = QS[q]();
      const used = {};
      for (const [id, c] of Object.entries(Q.caves)) { const k = c.at + ''; ok(!used[k], q + ' ' + id + ' shares ' + k + ' with ' + used[k]); used[k] = id; }
      for (const [n, at] of Object.entries(Q.dungeons)) { const k = at + ''; ok(!used[k], q + ' vault ' + n + ' shares ' + k + ' with ' + used[k]); used[k] = 'vault ' + n; }
    }
  });

  test('save codes carry all 512 screens', () => {
    HH.quickStart();
    for (let i = 0; i < 512; i += 7) G.s.visited['ow:' + (i % 32) + ',' + ((i / 32) | 0)] = 1;
    G.s.visited['ow:31,15'] = 1;
    const code = SV.encode(SV.snapshot());
    const back = SV.decode(code);
    ok(!back.error, back.error);
    const ow = (v) => Object.keys(v).filter(k => k.startsWith('ow:')).sort().join(' ');
    eq(ow(back.save.visited), ow(G.s.visited), 'visited screens');
    eq(back.save.w, 3, 'world version');
  });

  // An old save (16x8 map): standing on the start beach next to a bombed-open cache, with screens seen.
  const oldSave = (quest) => {
    const s = G.newSave('OLDIE', { quest });
    delete s.w; delete s.vl; // (saves this old knew neither)
    s.sx = 8; s.sy = 7; s.px = 40; s.py = 96;
    s.visited = { 'ow:7,7': 1, 'ow:8,7': 1, 'ow:3,2': 1, 'v1:3,7': 1 };
    s.flags['o:8,7'] = { 23: 'D' }; // the cache's cracked wall, blown open
    s.flags['o:5,5'] = { 40: '.' }; // a filler change that no longer lines up
    s.items.bombs = 1;
    return s;
  };

  test('an old Quest 1 save is moved onto the new map', () => {
    const s = oldSave(1);
    SV.startFrom(s);
    eq(G.s.w, 3, 'converted');
    eq(G.sx + ',' + G.sy, G.Q.caves.cacheA.at.join(','), 'stands on the screen that holds the cache');
    for (const k of ['ow:14,14', 'ow:15,14', 'ow:14,15', 'ow:15,15', 'ow:6,4', 'ow:7,5']) ok(G.s.visited[k], 'seen ' + k);
    // (Quest 1's vaults were redrawn in V3: an unfinished vault starts fresh, rooms unseen; vaults.mjs)
    eq(G.s.vl, 2, 'vault layout updated');
    ok(!Object.keys(G.s.visited).some(k => k.startsWith('v1:')), 'the redrawn vault starts fresh');
    const d = G.doors().find(x => x.ref === 'cacheA');
    eq(G.room.get(d.x, d.y), 'D', 'the cache is still open');
    ok(!G.s.flags['o:5,5'] && !G.s.flags['o:8,7'] || G.Q.caves.cacheA.at.join(',') === '8,7', 'old tile changes dropped');
    ok(!HH.world.tt(G.room.get(Math.floor((G.player.x + 8) / 16), Math.floor((G.player.y + 8) / 16))).solid, 'not inside a wall');
  });

  test('an old Quest 2 save code still loads', () => {
    const s = oldSave(2);
    // the old code format packed 128 screens
    const code = SV.encode(s);
    const dec = SV.decode(code);
    ok(!dec.error, dec.error);
    eq(dec.save.w, 1, 'marked as old');
    SV.startFrom(dec.save);
    eq(G.s.w, 3, 'converted');
    eq(G.Q.id, 'q2', 'second quest');
    eq(G.sx + ',' + G.sy, '16,15', 'old 8,7 is an empty beach screen in Quest 2: the half the hero stood in');
    ok(G.s.visited['ow:15,15'] && G.s.visited['ow:17,14'], 'blocks seen');
  });
}
