// Second Quest: the same isles, remixed. New vault sites and layouts, caves moved behind different
// walls, bushes and graves, the main items in a new order, stronger foes, and the side quests in new
// places with new people. Hand-placed (never shuffled); all text original.
(function (HH) {
'use strict';
const QS = HH.quests;

// Vault sites. Order of the main items: ladder (1), boomerang in the swamp (2), bow (3), raft in the
// graves (4), bracer over the lake (5), horn in the volcano (6), glass arrows in a desert stone circle (7),
// wand on the summit (8), and the Crown Vault in the far north-west graves (9). 10 is the optional forge.
QS.DUNGEONS_Q2 = {
  1: [7, 12], 2: [3, 14], 3: [10, 0], 4: [3, 3], 5: [27, 8], 6: [22, 2], 7: [30, 2], 8: [13, 0], 9: [1, 0],
  10: [21, 4],
};

QS.CAVES_Q2 = {
  sword:   { at: [14, 15], type: 'gift', item: 'sword1', text: 'BACK AGAIN, AND STILL WITH NOTHING? THE SEA REMEMBERS YOU. SO DOES THIS BLADE.' },
  shopA:   { at: [19, 14], type: 'shop', stock: [['shield2', 140], ['candle1', 60], ['bait', 60]], text: 'SAME GOODS, NEW SHELF. THE PRICES MOVED TOO.' },
  cacheA:  { at: [13, 15], hidden: 'bomb', type: 'money', amount: 30, text: 'A NEW HIDING PLACE, AND YOU FOUND IT ANYWAY.' },
  hintA:   { at: [17, 13], type: 'hint', text: 'THE TIDESTONE IS WHOLE TWICE OVER. EVEN THE GULLS ARE IMPRESSED.', guide: {
    1: 'THE FIRST VAULT HIDES IN THE WOODS WEST OF THE BEACH.',
    2: 'A LADDER CROSSES THE RIVER INTO THE SOUTH-WEST SWAMP. A VAULT SINKS THERE.',
    3: 'THE CRAGSPIRE VAULT STANDS ON THE TOP EDGE OF THE MAP, WEST OF THE SUMMIT.',
    4: 'FIRE OPENS THE THICKET TO THE NORTH-WEST GRAVES. BRING A BOW AND ARROWS.',
    5: 'RAFT EAST OVER THE LAKE, THEN LADDER OVER THE RIVER. A VAULT LIES IN THE WATER.',
    6: 'THE BEAR BRACER MOVES THE BOULDER NORTH OF THE LAKE. A VAULT BURNS RIGHT BEHIND IT.',
    7: 'STANDING STONES WAIT IN THE NORTH-EAST DESERT. PLAY THE GULL HORN AMONG THEM.',
    8: 'BLAST THE CRACKED ROCK BELOW THE SUMMIT. A VAULT WAITS IN THE CLOUDS.',
    9: 'WITH EIGHT SHARDS, SEEK THE CROWN VAULT IN THE FAR NORTH-WEST CORNER.',
  } },
  satchel: { at: [10, 10], type: 'gift', item: 'satchel', text: 'PODS FOR THE ROAD. THE ROCKS HERE CRACK IN NEW PLACES.' },
  cacheB:  { at: [5, 9], hidden: 'burn', type: 'money', amount: 100, text: 'A BUSH THAT HID SHELLS. NOW IT HIDES NOTHING.' },
  shopB:   { at: [9, 9], type: 'shop', stock: [['arrows1', 80], ['bombs4', 40], ['bait', 60]], text: 'ARROWS AND PODS. BUY BOTH, YOU WILL NEED BOTH.' },
  gambleA: { at: [14, 11], type: 'gamble', text: 'THE PILES MOVED BUT THE GAME DID NOT. PICK ONE.' },
  tollA:   { at: [9, 12], hidden: 'bomb', type: 'toll', amount: 20, text: 'MY WALL AGAIN? 20 SHELLS. THE MASON KNOWS YOUR FACE NOW.' },
  letter:  { at: [5, 4], type: 'gift', item: 'letter', text: 'THE HERMIT MOVED, BUT THE NOTE STILL WORKS. HEALERS WILL SELL TO YOU.' },
  choiceA: { at: [12, 5], hidden: 'bomb', type: 'choice', stock: [['container', 0], ['tonic2', 0]], text: 'ONE GIFT ONLY. THE HEART OR THE FLASK. QUICKLY NOW.' },
  warpA:   { at: [6, 7], hidden: 'burn', type: 'warp', text: 'THE OLD STAIRS STILL RUN BENEATH THE SEA. PICK ONE.' },
  cacheC:  { at: [1, 11], hidden: 'burn', type: 'money', amount: 30, text: 'SWAMP SHELLS. A LITTLE DAMP.' },
  hintB:   { at: [18, 8], type: 'hint', text: 'THE RAFT SLEEPS AMONG THE GRAVES THIS TIME. THE DOCK EAST OF THE MEADOW WAITS FOR IT.' },
  tonicA:  { at: [13, 8], type: 'tonic', stock: [['tonic1', 90], ['tonic2', 150]], text: 'THE HERMIT\'S LETTER? THEN TAKE YOUR PICK.' },
  shopC:   { at: [8, 5], type: 'shop', stock: [['ring1', 260], ['bombs4', 40], ['arrows1', 80]], text: 'THE RING IS STILL HERE. SO IS THE PRICE.' },
  hintC:   { at: [7, 3], type: 'hint', text: 'THE THICKET WEST OF HERE HIDES THE GRAVES. FIRE CLEARS A PATH.' },
  blade2:  { at: [19, 4], hidden: 'bomb', type: 'gift', item: 'sword2', need: { hearts: 5 }, text: 'THE IRONWOOD BLADE GREW BACK. IT KNEW YOU WOULD RETURN.', refuse: 'FIVE HEARTSTONES. THE IRONWOOD WILL NOT BEND FOR LESS.' },
  heartA:  { at: [18, 0], type: 'money', amount: 100, text: 'SHELLS FOR THE CLIMB. THE RACE-KEEPER HAS MY HEARTSTONE.' },
  cacheD:  { at: [11, 2], hidden: 'bomb', type: 'money', amount: 100, text: 'THE CLIFFS PAY THOSE WHO KNOCK.' },
  blade3:  { at: [4, 1], hidden: 'push', type: 'gift', item: 'sword3', need: { hearts: 12 }, text: 'THE STAR FELL AGAIN, AMONG THE GRAVES. IT STILL CHOOSES YOU.', refuse: 'TWELVE HEARTSTONES. THE STAR DOES NOT ANSWER THE WEAK.' },
  warpB:   { at: [4, 3], hidden: 'push', type: 'warp', text: 'THE OLD STAIRS STILL RUN BENEATH THE SEA. PICK ONE.' },
  cacheE:  { at: [5, 2], hidden: 'push', type: 'money', amount: 100, text: 'THE DEAD STILL HAVE NO USE FOR SHELLS.' },
  hintD:   { at: [14, 0], type: 'hint', text: 'THE CROWN VAULT IN THE NORTH-WEST CORNER OPENS ONLY FOR ALL EIGHT SHARDS.' },
  heartB:  { at: [16, 1], hidden: 'bomb', type: 'gift', item: 'container', text: 'COLDER UP HERE THAN LAST TIME. A HEARTSTONE HELPS.' },
  shopD:   { at: [23, 14], type: 'shop', stock: [['shield2', 160], ['bombs4', 40], ['candle1', 70]], text: 'LAKESIDE PRICES. THE VIEW IS STILL FREE.' },
  cacheF:  { at: [28, 15], hidden: 'bomb', type: 'money', amount: 100, text: 'THE LAKE GAVE THESE BACK.' },
  gambleB: { at: [24, 11], type: 'gamble', text: 'THE TIDE TURNED, I TOLD YOU. PICK A PILE.' },
  tonicB:  { at: [21, 13], type: 'tonic', stock: [['tonic1', 90], ['tonic2', 150]], text: 'KELP TONICS. SHOW ME THE SEAL.' },
  heartC:  { at: [24, 7], hidden: 'bomb', type: 'gift', item: 'container', text: 'A HEARTSTONE IN THE ROCK. IT HAS BEEN WAITING.' },
  hintE:   { at: [22, 8], type: 'hint', text: 'STANDING STONES IN THE NORTH-EAST DESERT LISTEN FOR A GULL CALL.' },
  warpC:   { at: [30, 13], type: 'warp', text: 'THE OLD STAIRS STILL RUN BENEATH THE SEA. PICK ONE.' },
  cacheG:  { at: [27, 15], hidden: 'bomb', type: 'money', amount: 30, text: 'A FEW SHELLS. THE LAKE KEEPS THE REST.' },
  shopE:   { at: [28, 3], type: 'shop', stock: [['arrows1', 80], ['bombs4', 40], ['ring1', 280]], text: 'STILL SAND IN EVERYTHING.' },
  heartD:  { at: [27, 1], hidden: 'bomb', type: 'money', amount: 100, text: 'THE BLAST COURSE TOOK MY HEARTSTONE. HAVE THE SHELLS.' },
  warpD:   { at: [30, 1], type: 'warp', text: 'THE OLD STAIRS STILL RUN BENEATH THE SEA. PICK ONE.' },
  cacheH:  { at: [27, 5], hidden: 'bomb', type: 'money', amount: 100, text: 'A TRADER\'S STASH. THE TRADER STILL HAS NOT COME BACK.' },
  hintF:   { at: [29, 0], type: 'hintpay', prices: [10, 30, 50], hints: ['THE SANDGLASS VAULT HIDES IN A STONE CIRCLE JUST SOUTH-EAST OF HERE.', 'PLAY THE GULL HORN INSIDE A CIRCLE OF STONES TO OPEN A HIDDEN VAULT.', 'THE BEAR BRACER MOVES THE BOULDER THAT BLOCKS THE VOLCANO ROAD.'], text: 'KNOWLEDGE STILL COSTS. PAY WHAT YOU THINK IT IS WORTH.' },
  hintH:   { at: [31, 6], type: 'hint', text: 'THE BLAST COURSE IN THE WEST WOODS PAYS ITS WINNERS IN BIGGER SATCHELS.' },
  shopF:   { at: [23, 1], type: 'shop', stock: [['shield2', 150], ['bait', 70], ['arrows1', 90]], text: 'HOT GOODS. THE WALLS ARE STILL HOT TOO.' },
  cacheI:  { at: [22, 3], hidden: 'bomb', type: 'money', amount: 100, text: 'LAVA-WARMED SHELLS.' },
  hintG:   { at: [25, 1], type: 'hintpay', prices: [10, 30, 50], hints: ['THE CINDERDEEP VAULT LIES A FEW SCREENS SOUTH-WEST OF HERE.', 'GLASS ARROWS ARE NEEDED FOR THE LAST FOE.', 'THE CROWN VAULT WAITS AMONG THE NORTH-WEST GRAVES.'], text: 'THE MOUNTAIN TALKS AGAIN. I LISTEN. YOU PAY.' },
  cacheJ:  { at: [25, 5], hidden: 'bomb', type: 'money', amount: 30, text: 'SOOT AND SHELLS.' },
};

// Side content: new people for the errands, the side games and heart gate in new places.
QS.CAVES_Q2_EX = {
  erBird:    { at: [5, 6], type: 'errand', chain: 'feather', pal: 'white' },
  erFisher:  { at: [2, 10], type: 'errand', chain: 'feather', pal: 'teal' },
  erStone:   { at: [6, 0], type: 'errand', chain: 'glove', pal: 'brown' },
  erTinker:  { at: [16, 7], type: 'errand', chain: 'glove', pal: 'gray' },
  erKeeper:  { at: [31, 10], type: 'errand', chain: 'fins', pal: 'blue' },
  erOyster:  { at: [22, 7], type: 'errand', chain: 'fins', pal: 'teal' },
  erWatch:   { at: [14, 7], type: 'errand', chain: 'lantern', pal: 'gold' },
  erWhaler:  { at: [28, 13], type: 'errand', chain: 'lantern', pal: 'orange' },
  erDuelist: { at: [17, 3], type: 'errand', chain: 'spin', pal: 'red' },
  erArchive: { at: [3, 1], type: 'errand', chain: 'spin', pal: 'purple' },
  gameRace:  { at: [10, 6], type: 'game', game: 'race', pal: 'orange' },
  gameArrow: { at: [27, 13], type: 'game', game: 'archery', pal: 'green' },
  gameBlast: { at: [7, 10], type: 'game', game: 'blast', pal: 'red' },
  exGlove2: { at: [21, 0], type: 'gift', item: 'glove2', need: { hearts: 8, item: 'glove' }, text: 'TITAN GLOVES. THE GREAT BOULDERS ARE YOURS TO MOVE.', refuse: 'EIGHT HEARTSTONES FIRST. THESE GLOVES CRUSH THE WEAK.', refuseItem: 'TITAN GLOVES GO OVER GRIP GLOVES. THE STONECUTTER ON THE NORTH CLIFFS HAS A PAIR.' },
  exHop:    { at: [10, 12], type: 'money', approach: 'feather', amount: 100, text: 'A HOP AND A SKIP. SHELLS FOR BOTH.' },
  exDash:   { at: [8, 7], type: 'money', approach: 'dash', amount: 100, text: 'STRAIGHT THROUGH THE WALL AGAIN. FINE. SHELLS.' },
  exLift:   { at: [17, 4], type: 'money', approach: 'glove', amount: 100, text: 'YOU MOVED THE BOULDER. I NEVER COULD. TAKE THESE.' },
  exSwim:   { at: [29, 6], type: 'money', approach: 'fins', amount: 100, text: 'A SWIMMER! DRY SHELLS FOR YOU.' },
  exHook:   { at: [28, 4], type: 'money', approach: 'grapple', amount: 100, text: 'OVER THE PIT ON A CHAIN. BRAVE, OR SILLY. SHELLS EITHER WAY.' },
};

// The side games keep their rules and prizes; the hosts moved.
QS.GAMES_Q2 = function () {
  const G = JSON.parse(JSON.stringify(QS.GAMES_Q1));
  G.race.text = 'THE FOOTRACE MOVED TO THE MEADOW. ROUND THE ROCKS, THROUGH EVERY GATE IN ORDER.';
  G.archery.text = 'THE RANGE MOVED TO THE LAKE. ARROWS ON ME, THE MOAT BETWEEN YOU AND THE TARGETS.';
  G.blast.text = 'THE BLAST COURSE MOVED TO THE WOODS. BREAK EVERY JAR BEFORE THE SAND RUNS OUT.';
  return G;
};

// Errand chains with new people (format as QS.ERRANDS_Q1).
QS.ERRANDS_Q2 = {
  feather: { title: 'THE BIRD-WATCHER', who: 'BIRD-WATCHER', reward: 'feather', find: 'THE BIRD-WATCHER LIVES IN THE WEST WOODS, NEAR THE MEADOW.', steps: [
    { cave: 'erBird', text: 'MY GULLS FLED THE STORM AND WILL NOT COME HOME TO A TORN NET. A FISHER IN THE SOUTH-WEST SWAMP KNOTS GOOD ONES.',
      note: 'FETCH A NEW NET FROM THE FISHER IN THE SOUTH-WEST SWAMP. THE RIVER NEEDS A LADDER.' },
    { cave: 'erFisher', give: 'net', ask: 'FISH BITE, NETS TEAR, I MEND. THAT IS THE WHOLE STORY.',
      text: 'FOR THE BIRD-WATCHER? TAKE IT. TELL HER THE GULLS STILL OWE ME A FISH.',
      after: 'THE SWAMP IS QUIET. THE FISH ARE NOT.', note: 'TAKE THE NET TO THE BIRD-WATCHER IN THE WEST WOODS.' },
    { cave: 'erBird', want: 'net', give: 'feather', ask: 'THE FISHER LIVES IN THE SOUTH-WEST SWAMP, ACROSS THE RIVER.',
      text: 'THEY CAME BACK! ONE LEFT THIS FEATHER FOR YOU. HOLD IT AND HOP.', after: 'LISTEN. THE GULLS ARE HOME.' },
  ] },
  glove: { title: 'THE STONECUTTER', who: 'STONECUTTER', reward: 'glove1', find: 'THE STONECUTTER WORKS ON THE NORTH CLIFFS, ABOVE THE WEST WOODS.', steps: [
    { cave: 'erStone', give: 'oldpick', text: 'THIS PICK HAS CUT MORE STONE THAN ANY. NOW IT CUTS NOTHING. THE TINKER IN THE MEADOW CAN SAVE IT.',
      note: 'TAKE THE CHIPPED PICK TO THE TINKER IN THE EAST MEADOW.' },
    { cave: 'erTinker', want: 'oldpick', give: 'newpick', ask: 'POTS, HINGES, PICKS. IF IT IS BROKEN, BRING IT.',
      text: 'A STONECUTTER\'S PICK. A WHETSTONE, A WEDGE, AND THERE. SHARP AS SPITE.',
      after: 'THE TINKER IS IN. THE TINKER IS ALWAYS IN.', note: 'BRING THE KEEN PICK BACK TO THE STONECUTTER ON THE NORTH CLIFFS.' },
    { cave: 'erStone', want: 'newpick', give: 'glove1', ask: 'THE TINKER WORKS IN THE EAST MEADOW, NORTH OF THE BEACH.',
      text: 'IT BITES THE STONE AGAIN! TAKE MY OLD GRIP GLOVES. LIFT ROCKS, POTS AND BUSHES, AND THROW THEM.', after: 'LISTEN TO THAT PICK SING.' },
  ] },
  fins: { title: 'THE LIGHTHOUSE KEEPER', who: 'LIGHTHOUSE KEEPER', reward: 'fins', find: 'THE LIGHTHOUSE KEEPER LIVES ON THE FAR EAST SHORE OF THE LAKE.', steps: [
    { cave: 'erKeeper', text: 'MY BELL IS A SINGING PEARL, AND THE OYSTER-PICKER ON THE NORTH SHORE BORROWED IT. WILL YOU BRING IT HOME?',
      note: 'GET THE SINGING PEARL FROM THE OYSTER-PICKER ON THE NORTH SHORE OF THE LAKE.' },
    { cave: 'erOyster', give: 'pearl', ask: 'OYSTERS DO NOT PICK THEMSELVES. MORE IS THE PITY.',
      text: 'THE KEEPER WANTS IT BACK? IT KEPT ME UP ALL NIGHT ANYWAY. HERE.', after: 'SLEEP AT LAST.',
      note: 'RETURN THE PEARL TO THE LIGHTHOUSE KEEPER ON THE FAR EAST SHORE.' },
    { cave: 'erKeeper', want: 'pearl', give: 'fins', ask: 'THE OYSTER-PICKER WORKS THE NORTH SHORE OF THE LAKE.',
      text: 'MY BELL SINGS AGAIN! TAKE THESE OLD SEAL FINS. THE DEEP WATER IS YOURS.', after: 'HEAR IT? THE SHIPS DO.' },
  ] },
  lantern: { title: 'THE NIGHT-WATCH', who: 'NIGHT-WATCH', reward: 'lantern', find: 'THE NIGHT-WATCH KEEPS THE MIDDLE MEADOW, NORTH OF THE BEACH.', steps: [
    { cave: 'erWatch', give: 'flask', text: 'THE NIGHTS ARE LONG AND MY LAMP IS DRY. THE WHALER ON THE SOUTH-EAST LAKE SELLS OIL. FILL THIS FLASK?',
      note: 'FILL THE FLASK WITH THE WHALER ON THE SOUTH-EAST SHORE OF THE LAKE.' },
    { cave: 'erWhaler', want: 'flask', give: 'oil', ask: 'OIL FOR SALE. FLASKS NOT INCLUDED.',
      text: 'FOR THE NIGHT-WATCH? NO CHARGE. THEY KEEP MY BOATS SAFE.', after: 'MIND THE HARPOONS.',
      note: 'BRING THE LAMP OIL TO THE NIGHT-WATCH IN THE MEADOW.' },
    { cave: 'erWatch', want: 'oil', give: 'lantern', ask: 'THE WHALER WORKS THE SOUTH-EAST SHORE OF THE LAKE. A RAFT WILL GET YOU THERE.',
      text: 'LIGHT AT LAST! TAKE MY SPARE STORM LANTERN. THE DARK VAULT ROOMS ARE DARK NO MORE.', after: 'I WATCH. YOU WANDER.' },
  ] },
  spin: { title: 'THE DUELIST', who: 'DUELIST', reward: 'spin', find: 'THE DUELIST TRAINS IN THE NORTH-EAST HIGHLANDS, BELOW THE SUMMIT.', steps: [
    { cave: 'erDuelist', needs: ['sword'], refuse: 'NO BLADE, NO LESSON. COME BACK ARMED.',
      text: 'GOOD FEET, POOR WRISTS. THE ARCHIVIST AMONG THE NORTH-WEST GRAVES KEEPS MY OLD FORMS. FETCH THEM.',
      note: 'FETCH THE OLD SCROLL FROM THE ARCHIVIST AMONG THE NORTH-WEST GRAVES.' },
    { cave: 'erArchive', give: 'scroll', ask: 'EVERY SCROLL HERE BELONGS TO SOMEONE DEAD. NEARLY EVERY.',
      text: 'THE DUELIST? STILL ALIVE? THEN THESE FORMS ARE HIS. TAKE THEM.', after: 'QUIET, PLEASE. THEY ARE READING.',
      note: 'BRING THE OLD SCROLL TO THE DUELIST IN THE NORTH-EAST HIGHLANDS.' },
    { cave: 'erDuelist', want: 'scroll', give: 'spin', needs: ['sword'], ask: 'THE ARCHIVIST KEEPS THE GRAVES, FAR TO THE NORTH-WEST.',
      text: 'THE TIDE WHIRL. HOLD THE SWORD BUTTON UNTIL THE BLADE GLOWS, THEN LET GO.', after: 'TURN, AND TURN AGAIN.' },
  ] },
};
QS.WARPS_Q2 = ['warpA', 'warpB', 'warpC', 'warpD'];
// Quest 2 moves the four bottles: a Palmrest stall, the seal-keeper's errand, Vault 3 and Brinehorn's bounty.
QS.BOTTLES_Q2 = { shop: 'palmrest', errand: 'fins', warden: 'brinehorn', vault: [3, '3,3'] };

// Element gates (E4b): twelve, three of each kind. Six on open edges of the land, three in front of
// cave doors and three in vault doorways (each before a dead-end room with a prize). Arrows come
// from the towns once the bow is found in the Cragspire Vault: Saltmere frost, Cragwell fire and
// shock, Palmrest poison. Two stand on the main road: the channel to the Skyward Vault (8) and
// the thorns before the Mire Vault (2).
QS.EL_EDGES_Q2 = {
  '6,6,down': 'thorn',     // the west woods, before the warp stairs
  '2,14,right': 'thorn',   // the swamp road to the Mire Vault
  '1,9,down': 'channel',   // the swamp, south to Reedmaw's water and a heart piece
  '13,1,right': 'channel', // the summit, to the Skyward Vault
  '14,0,down': 'shock',    // the summit's north rim, to the hint-giver
  '24,3,right': 'fire',    // the volcano's east door, to the desert cache
};
QS.EL_CAVES_Q2 = { warpC: 'shock', heartA: 'fire', gambleB: 'channel' };
// [vault, the dead-end room behind the gate, the room the gate stands in, its doorway there, kind]; rooms by
// their letter on the vault's map (67_vaults_q2.js)
QS.EL_VAULTS_Q2 = [[2, 'H', 'I', 'left', 'thorn'], [5, 'F', 'G', 'left', 'fire'], [8, 'I', 'J', 'left', 'shock']];
QS.elGatesQ2 = function (def) {
  def.elEdges = Object.assign({}, QS.EL_EDGES_Q2);
  for (const [id, k] of Object.entries(QS.EL_CAVES_Q2)) if (def.caves[id]) def.caves[id].elGate = k;
  for (const [n, behind, at, door, k] of QS.EL_VAULTS_Q2) {
    const V = def.vaults[n], drawn = QS.VAULTS_Q2[n], room = (ch) => V && drawn && V.under && V.rooms[V.under.remap[drawn.letters[ch]]];
    if (!room(behind) || !room(at)) continue;
    room(behind).gate = HH.ow.EL_NEEDS[k]; room(behind).gateKind = k;
    room(at).elGates = [{ k, door }];
  }
  return def;
};

QS.q2 = function () {
  const caves = JSON.parse(JSON.stringify(Object.assign({}, QS.CAVES_Q2, QS.CAVES_Q2_EX, QS.WATCH_Q2))); // (watcher caves, H1)
  return QS.makeQuest(QS.q2basins(QS.q2pieces(QS.elGatesQ2({
    id: 'q2', quest: 2, seed: 'hollow-q2', terrainSeed: 'hollow-terrain', macroText: QS.MACRO_Q1,
    start: { sx: 14, sy: 15, x: 120, y: 112 }, harder: true,
    noEnemies: (sx, sy) => sx === 14 && sy === 15,
    dungeons: QS.DUNGEONS_Q2, circle: 7,
    caves, warps: QS.WARPS_Q2, bottles: QS.BOTTLES_Q2, errands: JSON.parse(JSON.stringify(QS.ERRANDS_Q2)), games: QS.GAMES_Q2(),
    hollows: JSON.parse(JSON.stringify(QS.HOLLOWS_Q2 || {})),
    vaults: Object.assign(QS.minis(QS.underground(JSON.parse(JSON.stringify(QS.VAULTS_Q2 || {})), QS.UNDER_Q2, QS.DUNGEONS_Q2), QS.MINIS_Q2, 1), JSON.parse(JSON.stringify(QS.RUINS_Q2 || {}))),
    ruins: JSON.parse(JSON.stringify(QS.RUINS_Q2_AT || {})), // the six ruins (R1c, 65_ruins_q2.js)
  }))));
};
// Quest 2's heartstones in pieces, at the places in its fixed table (src/67_pieces_q2.js)
QS.q2basins = (def) => (QS.addBasins ? QS.addBasins(def, QS.BASINS_Q2, QS.BASIN_DROP_Q2) : def);
QS.q2pieces = (def) => (QS.addPieces && QS.PIECES_Q2 ? QS.addPieces(def, QS.PIECES_Q2) : def);

})(globalThis.HH = globalThis.HH || {});
