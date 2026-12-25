// Heart pieces (Phase 12): in Quest 2 and Custom Quest every heartstone is split into four pieces.
// Each old heartstone spot (guardians, caves, side-game prizes) now gives one piece, and three more
// pieces per heartstone are found in new places: hidden caves, pieces lying out on the open land,
// extra side-game rounds, and a thank-you from each errand's helper once the errand is done.
// Four pieces make a whole heartstone. Rewards that ask for hearts still count whole hearts.
// Quest 2's new places are a fixed table (src/67_pieces_q2.js, made by tools/pieces.mjs); Custom
// Quest picks its own from the seed with the same rules. Quest 1 keeps whole heartstones.
(function (HH) {
'use strict';
const QS = HH.quests;

// what the people in the new caves say (all original)
QS.PIECE_TEXTS = [
  'A QUARTER OF A HEARTSTONE. THE REST IS OUT THERE SOMEWHERE.',
  'I FOUND THIS IN A GULL NEST. THE GULL DID NOT MIND. MUCH.',
  'FOUR OF THESE MAKE A WHOLE ONE. OR SO MY GRANDMOTHER SAID.',
  'IT HUMS WHEN YOU HOLD IT. TAKE IT BEFORE IT HUMS AT ME AGAIN.',
  'A SLIVER OF HEART. IT WAS KEEPING MY TEA WARM.',
  'YOU FOUND MY HIDING HOLE. FAIR IS FAIR. TAKE THE PIECE.',
  'THE TIDE BROUGHT IT IN. THE TIDE CAN HAVE IT BACK THROUGH YOU.',
  'I MEANT TO FIND THE OTHER THREE. MY KNEES DISAGREED.',
  'WARM, RED, AND NOT QUITE WHOLE. LIKE MOST OF US.',
  'A PEDLAR SWAPPED IT FOR A SANDWICH. I THINK I WON.',
  'DO NOT ASK WHERE IT CAME FROM. I DO NOT KNOW EITHER.',
  'IT GLOWS AT NIGHT. I PREFER THE DARK. GO ON.',
  'ROCK, ROCK, ROCK, HEART. THEN MORE ROCK. KEEP IT.',
  'THE OLD SHRINE CRUMBLED AND THIS ROLLED OUT. A SIGN, SURELY.',
  'FINDERS KEEPERS. YOU FOUND ME, SO YOU KEEP IT.',
  'SOMEONE BROKE A HEARTSTONE INTO FOUR. HERE IS ONE OF THEM.',
];

// a fourth step for each errand: the helper's thank-you, once the errand is done
QS.PIECE_ERRANDS = {
  1: {
    feather: { cave: 'erNet', note: 'THANK THE NET-MENDER ON THE SOUTH SHORE.', text: 'THE GULL-KEEPER SENT WORD. HE IS HAPPY. I AM HAPPY. HAVE THIS FOR YOUR TROUBLE.', after: 'NETS, NETS, NETS.' },
    glove: { cave: 'erSmith', note: 'THANK THE SMITH IN THE MEADOW.', text: 'THE QUARRY RINGS AGAIN, I HEAR IT FROM HERE. THIS TURNED UP IN THE ASHES. IT IS YOURS.', after: 'BRING ME ANYTHING BENT.' },
    fins: { cave: 'erDiver', note: 'THANK THE PEARL DIVER ACROSS THE LAKE.', text: 'THE SEAL-WATCHER WROTE ME A LETTER. NOBODY WRITES ME LETTERS. HERE, FROM THE DEEP.', after: 'BACK TO THE PEARLS.' },
    lantern: { cave: 'erOil', note: 'THANK THE OIL PRESSER IN THE EAST DESERT.', text: 'THE LAMP-MAKER\'S LIGHT REACHES ALL THE WAY HERE. I FOUND THIS UNDER THE PRESS. YOURS.', after: 'THE PRESS GROANS ON.' },
    spin: { cave: 'erGrave', note: 'THANK THE GRAVE-KEEPER AMONG THE GRAVES.', text: 'THE SWORDMASTER LEFT FLOWERS ON A GRAVE TODAY. HE NEVER DOES THAT. FOR YOU.', after: 'HUSH. THEY SLEEP.' },
  },
  2: {
    feather: { cave: 'erFisher', note: 'THANK THE FISHER IN THE SOUTH-WEST SWAMP.', text: 'THE GULLS FLEW OVER MY HUT, ALL OF THEM. ONE DROPPED THIS. NOT A FISH, BUT IT WILL DO.', after: 'THE FISH ARE STILL OWED.' },
    glove: { cave: 'erTinker', note: 'THANK THE TINKER IN THE EAST MEADOW.', text: 'THE STONECUTTER PAID ME IN GOSSIP. YOU GET THIS INSTEAD. BETTER DEAL.', after: 'THE TINKER IS IN.' },
    fins: { cave: 'erOyster', note: 'THANK THE OYSTER-PICKER ON THE NORTH SHORE.', text: 'I SLEPT ALL NIGHT FOR ONCE. FOUND THIS IN AN OYSTER WHEN I WOKE. FOR YOU.', after: 'SLEEP IS GOOD.' },
    lantern: { cave: 'erWhaler', note: 'THANK THE WHALER ON THE SOUTH-EAST SHORE.', text: 'THE NIGHT-WATCH LIGHT GUIDES MY BOATS HOME. A GIFT FOR THE ONE WHO LIT IT.', after: 'MIND THE HARPOONS.' },
    spin: { cave: 'erArchive', note: 'THANK THE ARCHIVIST AMONG THE NORTH-WEST GRAVES.', text: 'THE DUELIST CAME TO READ, IF YOU CAN BELIEVE IT. THIS WAS FILED UNDER HEARTS.', after: 'QUIET, PLEASE.' },
  },
};
// extra side-game rounds, each worth a piece (blast course jars: layouts 3 and 4 in 88_sidegames.js)
QS.PIECE_ROUNDS = {
  race: [{ laps: 3, time: 1260 }, { laps: 3, time: 1100 }],
  archery: [{ goal: 15, time: 1500, speed: 1.8, needs: ['bow'] }, { goal: 18, time: 1440, speed: 2.2, needs: ['bow'] }],
  blast: [{ jars: 3, time: 1800, needs: ['bombs'] }, { jars: 4, time: 1800, needs: ['bombs'] }],
};
QS.PIECE_COUNTS = { caves: 14, open: 14 };
const HIDES = ['bomb', 'bomb', 'bomb', 'bomb', 'bomb', 'burn', 'burn', 'burn', 'burn', 'push', 'push', 'push', 'push', 'bomb'];

// Turn a quest definition's heartstones into pieces and add the new places. Works on the plain
// definition (before or after QS.makeQuest; call makeQuest afterwards to stamp the new places).
// table: { caves: {id: {at, hidden, text}}, open: {id: [sx, sy]} }.
QS.addPieces = function (Q, table) {
  Q.pieces = true;
  const swap = (it) => (it === 'container' ? 'piece' : it);
  for (const c of Object.values(Q.caves)) {
    if (c.item) c.item = swap(c.item);
    if (c.stock) for (const row of c.stock) row[0] = swap(row[0]);
  }
  for (const g of Object.values(Q.games || {})) for (const rd of g.rounds) rd.prize = swap(rd.prize);
  for (const def of Object.values(Q.vaults || {})) if (!def.final && !def.side && !def.ruin) def.heart = 'piece';
  // extra side-game rounds
  for (const g of Object.values(Q.games || {})) {
    if (g.pieced) continue;
    g.pieced = true;
    for (const rd of QS.PIECE_ROUNDS[g.kind] || []) g.rounds.push(Object.assign({ prize: 'piece' }, JSON.parse(JSON.stringify(rd))));
  }
  // the errand helpers' thank-yous
  const thanks = QS.PIECE_ERRANDS[Q.quest] || {};
  for (const [ch, E] of Object.entries(Q.errands || {})) {
    const t = thanks[ch];
    if (!t || E.steps.some(s => s.give === 'piece')) continue;
    const last = E.steps[E.steps.length - 1];
    const who = Q.caves[t.cave] && E.steps.find(s => s.cave === t.cave);
    if (!who) continue;
    last.note = last.note || t.note;
    E.steps.push({ cave: t.cave, give: 'piece', text: t.text, after: t.after, ask: who.ask || t.after });
  }
  for (const [id, c] of Object.entries(table.caves)) Q.caves[id] = { at: c.at.slice(), hidden: c.hidden, type: 'gift', item: 'piece', text: c.text };
  Q.openPieces = {};
  for (const [id, at] of Object.entries(table.open)) Q.openPieces[id] = at.slice();
  return Q;
};

// Choose new places for pieces on a laid-out quest (QS.makeQuest done): screens with nothing on
// them, reachable on foot from the start by some route, spread far from everything else. A cave never
// goes over a vault room (each cave is one room under its own screen). r: HH.rng.
QS.pieceSpots = function (Q, r, counts) {
  counts = counts || QS.PIECE_COUNTS;
  const M = Q.macro || (Q.macro = HH.ow.parseMacro(Q.macroText)), key = (x, y) => x + ',' + y;
  // screens joined to the start by any open or gated edge
  const reach = new Set([key(Q.start.sx, Q.start.sy)]), st = [[Q.start.sx, Q.start.sy]];
  while (st.length) {
    const [x, y] = st.pop();
    for (const d of HH.DIR_LIST) {
      const e = HH.ow.edge(M, x, y, d);
      if (e === null || e === '#') continue;
      const [dx, dy] = HH.DIRS[d], k = key(x + dx, y + dy);
      if (!reach.has(k)) { reach.add(k); st.push([x + dx, y + dy]); }
    }
  }
  const taken = [];
  for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) if (Q.featuresAt(x, y).length) taken.push([x, y]);
  taken.push([Q.start.sx, Q.start.sy]);
  const cand = [];
  for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) {
    if (!reach.has(key(x, y)) || Q.featuresAt(x, y).length || (x === Q.start.sx && y === Q.start.sy)) continue;
    cand.push([x, y, (r() * 1000) | 0]);
  }
  // each candidate's distance to the nearest taken screen, kept up to date as places are picked
  for (const c of cand) c.d = taken.reduce((m, [tx, ty]) => Math.min(m, Math.abs(tx - c[0]) + Math.abs(ty - c[1])), 99);
  const pick = (ok) => {
    let best = null, bs = -1;
    for (const c of cand) { if (c.used || !ok(c)) continue; const s = c.d * 1000 + c[2]; if (s > bs) { bs = s; best = c; } }
    if (!best) return null;
    best.used = true;
    for (const c of cand) c.d = Math.min(c.d, Math.abs(best[0] - c[0]) + Math.abs(best[1] - c[1]));
    return [best[0], best[1]];
  };
  const out = { caves: {}, open: {} };
  const hides = r.shuffle(HIDES.slice(0, counts.caves)), texts = r.shuffle(QS.PIECE_TEXTS.slice());
  for (let i = 0; i < counts.caves; i++) {
    const at = pick(([x, y]) => { const u = Q.under && Q.under[key(x, y)]; return !u; });
    if (!at) return null;
    out.caves['pieceC' + (i + 1)] = { at, hidden: hides[i] || 'bomb', text: texts[i % texts.length] };
  }
  for (let i = 0; i < counts.open; i++) {
    const at = pick(() => true);
    if (!at) return null;
    out.open['pieceO' + (i + 1)] = at;
  }
  return out;
};

})(globalThis.HH = globalThis.HH || {});
