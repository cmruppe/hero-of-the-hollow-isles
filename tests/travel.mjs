// T1: ferries and caravans (87_travel.js): the three posts (Saltmere's ferry, Cragwell's and Palmrest's
// caravans), the WHERE TO? box listing only towns walked into, the prices, and the trip itself.
import { loadHH, test, eq, ok } from './lib.mjs';

function game(quest) { const HH = loadHH(); HH.quickStart(quest ? { quest } : undefined); HH.setState('play'); const G = HH.game; G.msg = null; G.hurtPlayer = () => {}; return { HH, G, TR: HH.travel }; }
function goTo(HH, k, tx, ty) {
  const G = HH.game, [x, y] = k.split(',').map(Number);
  G.teleport(x, y, tx * 16, ty * 16); G.player.dir = 'down'; G.player.state = 'walk'; G.msg = null;
}
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');

export function run() {
  test('travel: prices are 20 near and 30 for Saltmere to Palmrest, both ways', () => {
    const { TR } = game();
    eq(TR.LIST.join(','), 'saltmere,cragwell,palmrest');
    eq(TR.price('saltmere', 'cragwell'), 20); eq(TR.price('cragwell', 'saltmere'), 20);
    eq(TR.price('cragwell', 'palmrest'), 20); eq(TR.price('palmrest', 'cragwell'), 20);
    eq(TR.price('saltmere', 'palmrest'), 30); eq(TR.price('palmrest', 'saltmere'), 30);
  });

  for (const quest of [1, 2]) test(`travel: quest ${quest}: each post has its boat or cart and its driver, and the stop is open ground reached from the screen's edges`, () => {
    const { HH, G, TR } = game(quest);
    const QS = HH.quests, W = HH.world, ow = QS.overworld(G.Q);
    const kinds = { saltmere: 'ferry', cragwell: 'cart_mule', palmrest: 'cart_camel' };
    for (const t of TR.LIST) {
      const S = TR.STOPS[t], [x, y] = S.screen.split(',').map(Number), s = ow.get(x, y);
      eq(s.info.town && s.info.town.id, t, t + ' screen');
      const def = QS.TOWNS[t].screens[S.screen];
      ok(def.p.some(p => p[0] === kinds[t]), t + ': ' + kinds[t]);
      ok(def.f.some(f => f.ferry === t), t + ': a driver');
      const walk = (tx, ty) => { const ch = s.rows[ty] && s.rows[ty][tx]; return ch !== undefined && !W.tt(ch).solid; };
      const seen = new Set(), st = [];
      for (const [d, o] of Object.entries(s.info.openings)) for (let i = o.a; i <= o.b; i++) st.push(d === 'up' ? [i, 0] : d === 'down' ? [i, 10] : d === 'left' ? [0, i] : [15, i]);
      while (st.length) { const [a, b] = st.pop(), kk = a + ',' + b; if (seen.has(kk) || !walk(a, b)) continue; seen.add(kk); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
      ok(seen.has(S.at.join(',')), t + ': the stop ' + S.at + ' is reached');
      goTo(HH, S.screen, S.at[0], S.at[1]);
      ok(G.ents.some(e => e.ferry === t), t + ': the driver stands there');
    }
  });

  test('travel: a town is walked into once you stand on one of its screens, and the flag saves', () => {
    const { HH, G, TR } = game();
    ok(!TR.visited('cragwell'));
    goTo(HH, '18,7', 8, 9);
    ok(TR.visited('cragwell'), 'Cragwell walked into');
    ok(!TR.visited('palmrest'));
    ok(HH.saves.snapshot().flags['town:cragwell'], 'kept in the save');
  });

  test('travel: before another town is walked into, the driver says how it works; after, the box lists only those towns', () => {
    const { HH, G, TR } = game();
    goTo(HH, '19,11', 12, 8);
    TR.talk('saltmere');
    ok(/WALK TO CRAGWELL OR PALMREST ONCE/.test(said(G)), said(G));
    eq(HH.stateName, 'play');
    G.s.flags['town:palmrest'] = 1;
    eq(JSON.stringify(TR.offer('saltmere')), '[{"town":"palmrest","price":30},{"town":null}]');
    G.s.flags['town:cragwell'] = 1;
    eq(TR.offer('saltmere').map(o => o.town + ':' + o.price).join(','), 'cragwell:20,palmrest:30,null:undefined');
    eq(TR.offer('cragwell').map(o => o.town).join(','), 'saltmere,palmrest,');
  });

  test('travel: facing the ferryman and pressing A opens WHERE TO?, and NO closes it', () => {
    const { HH, G } = game();
    G.s.flags['town:cragwell'] = 1;
    goTo(HH, '19,11', 12, 8); G.player.dir = 'up';
    for (const e of G.ents) if (e.ferry) e.armed = true;
    const fm = G.ents.find(e => e.ferry);
    for (let f = 0; f < 60 && G.player.y > fm.y + 14; f++) HH.runFrames(1, { up: true });
    HH.runFrames(2);
    eq(HH.stateName, 'play', 'walking up opens nothing');
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    eq(HH.stateName, 'travel', 'A: the box is open');
    HH.runFrames(6, {});
    HH.runFrames(1, { down: true }); HH.runFrames(1, {}); // to NO
    HH.runFrames(1, { A: true }); HH.runFrames(1, {});
    eq(HH.stateName, 'play');
    eq(G.sx + ',' + G.sy, '19,11', 'still in Saltmere');
  });

  test('travel: a trip takes the shells, fades, and leaves the hero by the other post facing down, not asked again', () => {
    const { HH, G, TR } = game();
    G.s.flags['town:palmrest'] = 1; G.s.flags['town:cragwell'] = 1;
    goTo(HH, '19,11', 12, 8); G.s.shells = 50;
    HH.setState('travel', { from: 'saltmere' });
    HH.runFrames(6, {});
    HH.runFrames(1, { down: true }); HH.runFrames(1, {}); // Palmrest, 30
    HH.runFrames(1, { A: true }); HH.runFrames(1, {});
    eq(HH.stateName, 'play');
    eq(G.s.shells, 20, '30 shells paid');
    ok(G.transition, 'fading');
    HH.runFrames(60, {});
    const S = TR.STOPS.palmrest;
    eq(G.sx + ',' + G.sy, S.screen, 'in Palmrest');
    eq(Math.round(G.player.x / 16) + ',' + Math.round(G.player.y / 16), S.at.join(','), 'at the post');
    eq(G.player.dir, 'down');
    ok(!G.transition, 'faded back in');
    ok(/THE FERRY BRINGS YOU TO PALMREST/.test(said(G)), said(G));
    G.msg = null; HH.runFrames(30, {});
    eq(HH.stateName, 'play', 'the driver does not ask at once');
  });

  test('travel: too few shells is refused and nothing moves', () => {
    const { HH, G, TR } = game();
    G.s.flags['town:saltmere'] = 1;
    goTo(HH, '18,6', 3, 8); G.s.shells = 19;
    eq(TR.go('cragwell', 'saltmere', 20), false);
    eq(G.s.shells, 19);
    ok(/NOT ENOUGH SHELLS/.test(said(G)), said(G));
    HH.runFrames(60, {});
    eq(G.sx + ',' + G.sy, '18,6', 'still in Cragwell');
    G.s.shells = 20; G.msg = null;
    eq(TR.go('cragwell', 'saltmere', 20), true);
    eq(G.s.shells, 0, 'exactly enough');
    HH.runFrames(60, {});
    eq(G.sx + ',' + G.sy, TR.STOPS.saltmere.screen, 'in Saltmere');
  });

  test('travel: every new line fits the message box', () => {
    const { HH, G, TR } = game();
    const lines = [];
    for (const t of TR.LIST) {
      for (const f of Object.values(HH.quests.TOWNS[t].screens).flatMap(s => s.f)) lines.push(...f.say);
      lines.push('THE ' + TR.STOPS[t].post + ' BRINGS YOU TO ' + HH.quests.TOWNS[t].name + '.');
      const o = TR.LIST.filter(x => x !== t);
      lines.push('WALK TO ' + HH.quests.TOWNS[o[0]].name + ' OR ' + HH.quests.TOWNS[o[1]].name + ' ONCE, AND AFTER THAT I CAN TAKE YOU THERE. FOR SHELLS.');
    }
    for (const l of lines) { ok(l === l.toUpperCase(), l); ok(HH.gfx.wrap(l, 40).length <= 3, l); }
  });
}
