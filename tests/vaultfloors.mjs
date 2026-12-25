// V2c: floors for generated vaults in Custom Quest (setting VAULT FLOORS, on by default). A branch of a
// generated vault moves to a basement or a tower with stairs where its door was; sometimes a hole and a
// water switch. Codes from before the setting (8 settings) read as off and make what they made.
import { loadHH, test, eq, ok } from './lib.mjs';
import crypto from 'node:crypto';

const HH = loadHH();
const C = HH.custom, F = HH.floors, WA = HH.water, L = HH.logic, VF = HH.vaultfloors;
const gen = (code) => { const g = C.generate(code); if (g.error) throw new Error(code + ': ' + g.error); return g; };
const vaultsJSON = (Q) => JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => Q.vaults[n]));
// default settings over many seeds, made once and shared
let many = null;
const seeds = () => { if (!many) { many = []; for (let i = 0; i < 80; i++) many.push(gen(C.encode(C.defaults(), 'VF' + i.toString(36).toUpperCase()))); } return many; };

export function run() {
  test('vault floors: the setting, new codes and old ones', () => {
    const s = C.SETTINGS.find(x => x.k === 'floors');
    ok(s && s.def === 1 && s.opts.join() === 'OFF,ON', 'VAULT FLOORS, on by default');
    eq(C.SETTINGS[C.SETTINGS.length - 1].k, 'floors');
    const code = C.encode(C.defaults(), 'ABC');
    ok(/^CQ[0-9A-Z]{9}-ABC$/.test(code), code);
    eq(C.parse(code).set.floors, 1);
    eq(C.parse('CQ11311107-BOTAAA').set.floors, 0, 'an old code reads as off');
    eq(C.parse('CQ11311107-BOTAAA').code, 'CQ11311107-BOTAAA', 'and keeps its own spelling');
    ok(C.parse('CQ113111072-X').error, 'a setting out of range is a typo');
    // the setup screen shows an old code with its new 0: the same quest
    eq(vaultsJSON(gen('CQ113111070-BOTAAA').Q), vaultsJSON(gen('CQ11311107-BOTAAA').Q), 'an old code and its 9-character form');
  });

  test('vault floors: an old code reads as floors off: no floors added, and the same quest every time', () => {
    // fingerprints of the whole quest (vaults, caves, vault sites, item places). Set in V2c to what the
    // code made before floors (a6b8703); moved in V3a, which redrew the Quest 1 layouts (OLD2 uses them)
    // and keeps the shortcut ladder out of mini-boss and sealing rooms (it moved in BOTAAA and OLD1)
    const BEFORE = { 'CQ11311107-BOTAAA': 'b7277de8796013b9', 'CQ11311107-OLD1': '085f8fd56b07e52d', 'CQ00010000-OLD2': '3922a0f08f4214f2' };
    for (const [code, want] of Object.entries(BEFORE)) {
      const Q = gen(code).Q;
      const fp = crypto.createHash('sha1').update(JSON.stringify({ v: Object.fromEntries(Object.entries(Q.vaults).filter(([, d]) => !d.ruin)), c: Object.fromEntries(Object.entries(Q.caves).filter(([, c]) => !c.watch)), /* (watcher caves, H1, come after) */ d: Q.dungeons, s: Q.slots.map(s => [s.id, s.item]) })).digest('hex').slice(0, 16);
      eq(fp, want, code);
      // (no floors but the ones drawn: OLD2 lays out Quest 1's vaults, drawn with floors in V3a)
      for (let n = 1; n <= 9; n++) eq(F.count(Q.vaults[n]), code.includes('OLD2') ? F.count(HH.quests.VAULTS_Q1[n]) : 1);
    }
  });

  test('vault floors: the same code makes the same floors', () => {
    const code = C.encode(C.defaults(), 'SAMEAGAIN');
    C.questFor('CQ11311107-X'); // clear the one-quest cache
    eq(vaultsJSON(gen(code).Q), vaultsJSON(gen(code).Q));
  });

  test('vault floors: only generated layouts get floors added; drawn ones keep the floors drawn', () => {
    const QS = HH.quests;
    for (const lay of [0, 1, 2]) {
      const set = Object.assign(C.defaults(), { lay });
      for (const seed of ['L1', 'L2']) {
        const Q = gen(C.encode(set, seed)).Q;
        for (let n = 1; n <= 9; n++) {
          const d = Q.vaults[n], drawn = [QS.VAULTS_Q1[n], QS.VAULTS_Q2[n]].find(v => v.name === d.name);
          ok(drawn, 'layouts ' + lay + ' vault ' + n + ' is a drawn one');
          eq(F.count(d), F.count(drawn), 'layouts ' + lay + ' vault ' + n + ' floors');
          eq(F.check(d).join('; '), '', 'layouts ' + lay + ' vault ' + n + ' sound');
        }
      }
    }
  });

  test('vault floors: 80 seeds: every vault sound, floors where they belong', () => {
    const st = { byN: {}, three: 0, holes: 0, water: 0, seedsWater: 0, off: 0, maxTries: 0 };
    for (const g of seeds()) {
      st.maxTries = Math.max(st.maxTries, g.tries);
      let w = 0;
      for (let n = 1; n <= 9; n++) {
        const d = g.Q.vaults[n], nf = F.count(d);
        if (n <= 3) eq(nf, 1, 'vault ' + n + ' keeps one floor');
        ok(nf <= 3);
        st.byN[n] = (st.byN[n] || 0) + (nf > 1 ? 1 : 0);
        if (nf === 3) { st.three++; eq(d.floors.map(f => f.level).sort().join(), '-1,0,1', 'a basement and a tower'); }
        st.holes += F.links(d).filter(l => l.kind === 'hole').length;
        if (d.water) { st.water++; w = 1; }
        eq(F.check(d).join('; '), '', g.code + ' vault ' + n);
        if (d.water) eq(WA.check(d).join('; '), '', g.code + ' vault ' + n + ' water');
        // the guardian without pods, every treasure with them
        // (element gates in vaults need their tokens: the quest solver gives them; a drop-in room is
        // reached from the hatch above it, not from the vault)
        const tok = new Set(Object.values(d.rooms).map(r => r.gate).filter(Boolean));
        ok(L.vault(d, { tok }).boss, g.code + ' vault ' + n + ' guardian');
        const all = L.vault(d, { bombs: true, tok });
        for (const k of Object.keys(d.rooms)) if ((d.rooms[k].item || d.rooms[k].cellar || d.rooms[k].mini) && !d.rooms[k].drop) ok(all.reach.has(k), g.code + ' vault ' + n + ' ' + k);
        const bk = Object.keys(d.rooms).find(k => d.rooms[k].boss);
        if (!F.main(bk)) st.off++;
      }
      st.seedsWater += w;
    }
    const share = (ns) => ns.reduce((a, n) => a + st.byN[n], 0) / (ns.length * 80);
    ok(share([4, 5, 6]) > 0.35 && share([4, 5, 6]) < 0.8, 'vaults 4-6 sometimes: ' + share([4, 5, 6]));
    ok(share([7, 8, 9]) > 0.85, 'vaults 7-9 nearly always: ' + share([7, 8, 9]));
    ok(st.three > 30, 'three floors in some: ' + st.three);
    ok(st.holes > 20, 'holes: ' + st.holes);
    ok(st.seedsWater / 80 > 0.6, 'most seeds have a water switch: ' + st.seedsWater);
    ok(st.off > 10, 'the guardian is sometimes on another floor: ' + st.off);
    ok(st.maxTries <= 50, 'tries ' + st.maxTries);
  });

  test('vault floors: stairs, holes, bands and levers keep their rooms whole', () => {
    for (const g of seeds().slice(0, 30)) for (let n = 4; n <= 9; n++) {
      const d = g.Q.vaults[n];
      const byRoom = {};
      for (const k of Object.keys(d.rooms)) byRoom[k] = new Set(F.tiles(d, k).map(t => t.tx + ',' + t.ty));
      for (const [k, b] of Object.entries(byRoom)) if (b.size) ok(VF.roomOk(d, k, b), g.code + ' ' + n + ' ' + k);
      if (d.water) {
        for (const [x, y, dir] of d.water.doors) ok(VF.bandOk(d, x + ',' + y, dir), 'band ' + x + ',' + y);
        ok(VF.roomOk(d, d.water.lever, new Set([d.water.at.join(',')])), 'lever');
      }
    }
  });

  test('vault floors: only the main floor lies under the map', () => {
    for (const g of seeds().slice(0, 20)) {
      const Q = g.Q, U = HH.under;
      for (let n = 1; n <= 9; n++) {
        const d = Q.vaults[n];
        const screens = new Set(Object.keys(d.rooms).filter(F.main).map(k => U.screenOf(d, k).join(',')));
        eq(screens.size, Object.keys(d.rooms).filter(F.main).length, 'one screen a room');
        for (const k of Object.keys(d.rooms).filter(F.main)) { const u = U.at(Q, ...U.screenOf(d, k)); ok(u && +u.n === n && u.k === k, g.code + ' ' + n + ' ' + k); }
      }
    }
  });

  test('vault floors: the spoiler log names the floors', () => {
    const g = seeds()[0];
    const log = [].concat(C.spoiler(g.code)).join('\n');
    ok(/VAULT FLOORS: ON/.test(log));
    ok(/\nVAULT FLOORS\n/.test(log), 'the section');
    for (let n = 1; n <= 9; n++) {
      const d = g.Q.vaults[n];
      if (F.count(d) > 1) ok(log.includes('  ' + n + '. ' + d.name + ': ' + d.floors.map(f => f.name).join(', ')), 'vault ' + n);
    }
  });

  test('vault floors: a generated vault plays: stairs, a hole and the lever', () => {
    let code = null, vn = null;
    for (const g of seeds()) { for (let n = 4; n <= 9 && !code; n++) { const d = g.Q.vaults[n]; if (d.water && F.links(d).some(l => l.kind === 'hole')) { code = g.code; vn = n; } } if (code) break; }
    ok(code, 'a vault with stairs, a hole and a water switch');
    const H2 = loadHH(), C2 = H2.custom;
    H2.saves.startFrom(C2.newSave('TEST', code));
    const G = H2.game, D = H2.dungeon, p = G.player; G.hurtPlayer = () => {}; G.say = () => {};
    const def = G.Q.vaults[vn];
    D.open(vn, { sx: G.sx, sy: G.sy, x: 120, y: 120 }); H2.runFrames(30); G.msg = null;
    const go = (k) => { const [x, y] = k.split(',').map(Number); G.sx = x; G.sy = y; p.x = 120; p.y = 120; G.enterRoom(D.makeRoom(vn, x, y)); H2.runFrames(3); G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null; };
    for (const l of def.links) {
      go(l.a);
      const [tx, ty] = l.kind === 'stairs' ? l.at : l.at[0];
      const above = !G.room.solidAt(tx, ty - 1);
      p.x = tx * 16 + (above ? 0 : -16); p.y = ty * 16 + (above ? -16 : 0); p.dir = above ? 'down' : 'right'; p.state = 'walk';
      for (let i = 0; i < 15 && p.state === 'walk'; i++) H2.runFrames(2, above ? { down: true } : { right: true });
      H2.runFrames(90); G.msg = null;
      eq(G.sx + ',' + G.sy, l.b, l.kind + ' ' + l.a);
      eq(p.state, 'walk');
    }
    const w = def.water, lv = H2.water.now(vn);
    go(w.lever);
    const side = [[-1, 0, 'right'], [1, 0, 'left'], [0, 1, 'up'], [0, -1, 'down']].find(([dx, dy]) => !G.room.solidAt(w.at[0] + dx, w.at[1] + dy));
    p.x = (w.at[0] + side[0]) * 16; p.y = (w.at[1] + side[1]) * 16; p.dir = side[2]; p.state = 'walk';
    p.startAttack(); H2.runFrames(20);
    eq(H2.water.now(vn), WA.other(lv), 'the lever turned the water');
  });
}
