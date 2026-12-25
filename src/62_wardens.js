// Wardens: big optional foes that each live on one overworld screen of their own biome (original
// designs; see PLAN_TOWNS_WARDENS.md). This file holds their data and the quest hooks: a warden's
// screen is a feature of the map (caves, hatches and heart pieces stay off it), it has no other foes,
// and the solver lists each warden as a side location. Gameplay is in 87_wardens.js.
(function (HH) {
'use strict';
const QS = HH.quests = HH.quests || {};

// at: the lair screen in Quest 1 and Quest 2 (Custom Quest picks one in the biome by the seed).
QS.WARDENS = {
  reedmaw: {
    name: 'REEDMAW', what: 'A MARSH TOAD AS BIG AS A BOAT', biome: 'swamp', enemy: 'reedmaw',
    at: { q1: [2, 14], q2: [1, 9] }, bounty: 150, charm: 'marshcharm', needs: ['sword'],
    where: { q1: 'THE SOUTH OF THE WESTERN SWAMP', q2: 'THE NORTH OF THE WESTERN SWAMP', cq: 'THE SWAMP' },
    poster: 'WANTED: REEDMAW, A MARSH TOAD AS BIG AS A BOAT. IT LAIRS IN ',
    warn: 'THE REEDS ARE FLATTENED IN A TRAIL AS WIDE AS A CART. SOMETHING HUGE LIVES NEAR.',
    enter: 'THE MARSH GOES SILENT. THE WATER STIRS...',
    down: 'REEDMAW SINKS INTO THE MUD AND IS STILL. THE SWAMP BREATHES AGAIN.',
  },
  galebeak: {
    name: 'GALEBEAK', what: 'A STORM ROC THAT RIDES THE WIND', biome: 'summit', enemy: 'galebeak',
    at: { q1: [15, 1], q2: [14, 1] }, bounty: 200, charm: 'galecharm', needs: ['sword', 'bow', 'arrows'],
    where: { q1: 'THE HEART OF THE SUMMIT', q2: 'THE WEST OF THE SUMMIT', cq: 'THE SUMMIT' },
    poster: 'WANTED: GALEBEAK, A STORM ROC. ARROWS BRING IT DOWN. IT NESTS IN ',
    warn: 'GREAT FEATHERS LITTER THE ROCKS, CRACKLING WITH STATIC. SOMETHING HUGE NESTS NEAR.',
    enter: 'THE WIND RISES TO A SHRIEK...',
    down: 'GALEBEAK CRASHES TO THE ROCK AND STIRS NO MORE. THE WIND FALLS STILL.',
  },
  brinehorn: {
    name: 'BRINEHORN', what: 'A HORNED SERPENT OF THE DEEP', biome: 'lake', enemy: 'brinehorn',
    at: { q1: [23, 6], q2: [28, 9] }, bounty: 200, charm: 'brinecharm', needs: ['sword'],
    where: { q1: 'THE MIDDLE OF THE GREAT LAKE', q2: 'THE SOUTH-EAST OF THE GREAT LAKE', cq: 'THE LAKE' },
    poster: 'WANTED: BRINEHORN, A HORNED SERPENT OF THE DEEP. IT HUNTS ',
    warn: 'SHED SCALES AS BIG AS SHIELDS FLOAT HERE. SOMETHING HUGE SWIMS NEAR.',
    enter: 'BUBBLES RISE ALL AROUND THE DOCKS...',
    down: 'BRINEHORN SINKS INTO THE DEEP, NEVER TO RISE. THE LAKE GOES CALM.',
  },
  cinderback: {
    name: 'CINDERBACK', what: 'A TORTOISE WITH A SHELL OF LAVA ROCK', biome: 'volcano', enemy: 'cinderback',
    at: { q1: [21, 1], q2: [24, 1] }, bounty: 250, charm: 'cindercharm', needs: ['sword', 'bombs'],
    where: { q1: 'THE NORTH-WEST OF THE VOLCANO', q2: 'THE NORTH OF THE VOLCANO', cq: 'THE VOLCANO' },
    poster: 'WANTED: CINDERBACK, A TORTOISE OF LAVA ROCK. PODS TIP IT. IT ROAMS ',
    warn: 'THE ASH IS SCORED BY GREAT CLAWED FEET, STILL SMOKING. SOMETHING HUGE ROAMS NEAR.',
    enter: 'THE GROUND GROWS HOT UNDERFOOT...',
    down: 'THE FIRES IN CINDERBACK GUTTER OUT. IT IS ONLY STONE NOW.',
  },
  // the last warden: it sleeps until the other four have fallen (after: 'all')
  dunecoil: {
    name: 'DUNECOIL', what: 'A SAND WYRM THAT HUNTS FROM BELOW', biome: 'desert', enemy: 'dunecoil', after: 'all',
    at: { q1: [29, 3], q2: [30, 4] }, bounty: 250, charm: 'suncharm', needs: ['sword', 'bow', 'arrows'],
    where: { q1: 'THE DEEP DESERT', q2: 'THE EAST OF THE DESERT', cq: 'THE DESERT' },
    poster: 'WANTED: DUNECOIL, A SAND WYRM. PLAIN BLOWS BARELY SCRATCH IT. IT HUNTS IN ',
    sleepPoster: 'WANTED: DUNECOIL, A SAND WYRM ASLEEP IN ',
    warn: 'THE SAND IS PLOUGHED INTO FURROWS AND THE GROUND TREMBLES. SOMETHING HUGE HUNTS NEAR.',
    enter: 'THE SAND SHIFTS UNDER YOUR FEET...',
    sleep: 'A SHED SKIN AS LONG AS A CARAVAN. UNDER THE SEALED HOLLOW, SOMETHING SLEEPS.',
    wake: 'FAR AWAY, THE DESERT SHAKES. SOMETHING UNDER THE SAND HAS WOKEN.',
    rumour: 'THE GROUND SHOOK ALL NIGHT. THEY SAY THE WYRM UNDER THE DESERT HAS WOKEN AT LAST.',
    down: 'DUNECOIL SINKS INTO THE SAND FOR GOOD. THE DESERT LIES STILL.',
  },
};
QS.WARDEN_IDS = Object.keys(QS.WARDENS);

// The lair screens of a quest: { id: [x, y] }. Fixed in Quests 1 and 2; Custom Quest picks a screen
// of the warden's biome with nothing else on it, once, and keeps it through later restamps.
QS.wardenSites = function (Q, byScreen) {
  if (Q.wardenSites) return Q.wardenSites;
  const out = {};
  const which = Q.custom ? null : Q.id === 'q2' ? 'q2' : 'q1';
  for (const id of QS.WARDEN_IDS) {
    const W = QS.WARDENS[id];
    if (which) { out[id] = W.at[which].slice(); continue; }
    const M = Q.macro || (Q.macro = HH.ow.parseMacro(Q.macroText));
    const taken = new Set(Object.values(out).map(a => a.join(',')));
    const spots = [];
    for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) {
      const k = x + ',' + y;
      if (M.biome[y][x] !== W.biome || taken.has(k) || (byScreen && byScreen[k] && byScreen[k].length)) continue;
      if (Q.start && Math.abs(x - Q.start.sx) + Math.abs(y - Q.start.sy) < 3) continue;
      if (QS.townScreens && QS.townScreens().has(k)) continue;
      spots.push([x, y]);
    }
    const r = HH.rng(HH.hash(Q.seed + ':warden:' + id));
    if (spots.length) out[id] = spots[r.int(spots.length)];
  }
  return out;
};
// Called by makeQuest after every other feature is known.
QS.addWardens = function (Q, byScreen) {
  const sites = Q.wardenSites = QS.wardenSites(Q, byScreen);
  const at = new Map(Object.entries(sites).map(([id, a]) => [a.join(','), id]));
  for (const [k, id] of at) (byScreen[k] = byScreen[k] || []).unshift({ warden: id });
  const ne = Q.noEnemies;
  Q.noEnemies = (sx, sy) => at.has(sx + ',' + sy) || !!(ne && ne(sx, sy));
  Q.wardenAt = (sx, sy) => at.get(sx + ',' + sy) || null;
};
// The screens a quest definition will give its wardens, before makeQuest runs (the underground
// layout keeps caves off them). Fixed quests only; Custom Quest's are picked after layout.
QS.wardenScreens = function (Q) {
  if (Q && Q.wardenSites) return new Set(Object.values(Q.wardenSites).map(a => a.join(',')));
  if (!Q || Q.custom) return new Set();
  const which = Q.id === 'q2' ? 'q2' : 'q1';
  return new Set(QS.WARDEN_IDS.map(id => QS.WARDENS[id].at[which].join(',')));
};

// A lair: the border ring and open ground, so the fight has room, plus a little of the biome.
QS.LAIRS = {
  // [tile, x, y, w, h]
  reedmaw: [['W', 2, 2, 2, 2], ['W', 12, 7, 2, 2], ['b', 12, 2, 1, 1], ['b', 2, 8, 1, 1]],
  galebeak: [['R', 2, 2, 1, 1], ['R', 13, 2, 1, 1], ['R', 2, 8, 1, 1], ['R', 13, 8, 1, 1]],
  // a lake crossed by docks: the serpent surfaces in the water beside them
  brinehorn: [['W', 2, 2, 12, 7], ['L', 2, 5, 12, 1], ['L', 7, 2, 2, 7]], // plank walkways, not raft docks: a dock facing water would launch the raft mid-fight
  cinderback: [['W', 2, 2, 2, 1], ['W', 12, 8, 2, 1], ['R', 13, 2, 1, 1], ['R', 2, 8, 1, 1]],
  dunecoil: [['R', 2, 2, 1, 1], ['R', 13, 8, 1, 1]], // open sand: it hunts across the whole screen
};
QS.wardenGround = function (f, set, groundCh, wallCh) {
  for (let y = 0; y < 11; y++) for (let x = 0; x < 16; x++) set(x, y, (x === 0 || y === 0 || x === 15 || y === 10) ? wallCh : groundCh);
  for (const [ch, x, y, w, h] of QS.LAIRS[f.warden] || []) for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, ch, 1);
};

})(globalThis.HH = globalThis.HH || {});
