// First Quest: dungeon sites and the overworld caves (all text original).
(function (HH) {
'use strict';
const QS = HH.quests;

// Dungeon entrance screens. D7 sits in a stone circle deep in the fen (ladder) and is revealed by the Gull Horn.
QS.DUNGEONS_Q1 = {
  1: [10, 6], 2: [3, 6], 3: [8, 0], 4: [22, 12], 5: [28, 0], 6: [3, 0], 7: [0, 12], 8: [23, 0], 9: [15, 0],
  10: [8, 4], // the Sunken Forge: an optional vault that holds the Grapple Claw (no shard)
};

// Caves. at: screen. hidden: how the entrance is concealed (none = open door in the top wall;
// bomb = cracked top wall, burn = bush, push = grave or boulder hiding stairs).
// type: gift | shop | tonic | money | gamble | hint | hintpay | toll | choice | warp | bombup
QS.CAVES_Q1 = {
  sword:   { at: [14, 15], type: 'gift', item: 'sword1', text: 'THE TIDE LEFT YOU HERE WITH NOTHING. THIS BLADE IS YOURS NOW. WALK CAREFULLY.' },
  shopA:   { at: [13, 15], type: 'shop', stock: [['shield2', 130], ['candle1', 60], ['bait', 60]], text: 'FINE GOODS AT FAIR PRICES. MOSTLY FAIR.' },
  cacheA:  { at: [16, 15], hidden: 'bomb', type: 'money', amount: 30, text: 'YOU FOUND MY STASH. KEEP IT BETWEEN US.' },
  hintA:   { at: [14, 13], type: 'hint', text: 'THE TIDESTONE IS WHOLE. THE ISLES OWE YOU A GOOD LONG NAP.', guide: {
    1: 'TWO STONE GUARDS WATCH THE FIRST VAULT, NORTH-WEST OF HERE.',
    2: 'THE BRAMBLE VAULT HIDES IN THE FAR WEST WOODS, LEVEL WITH THE FIRST VAULT.',
    3: 'THE HIGHCRAG VAULT SITS ON THE TOP EDGE OF THE MAP, ABOVE THE FIRST. CLIMB NORTH, THEN COME AT IT FROM THE WEST.',
    4: 'THE MIRROR LAKE VAULT LIES OVER THE WATER, EAST OF THE MEADOW. A RAFT SAILS FROM THE DOCK.',
    5: 'THE DUNE VAULT IS IN THE NORTH-EAST DESERT. FROM THE LAKE, A LADDER CROSSES THE RIVER EASTWARD.',
    6: 'THE GRAVEWARD VAULT KEEPS THE NORTH-WEST GRAVES. BRING A BOW. FIRE OPENS THE THICKET.',
    7: 'STANDING STONES WAIT IN THE FAR WEST FEN, OVER THE RIVER. PLAY THE GULL HORN AMONG THEM.',
    8: 'THE EMBER VAULT BURNS IN THE NORTH. A BOULDER BLOCKS THE CLIMB FROM THE LAKE. THE BEAR BRACER MOVES IT.',
    9: 'WITH EIGHT SHARDS, CLIMB TO THE SUMMIT VAULT AT THE TOP MIDDLE OF THE MAP.',
  } },
  satchel: { at: [5, 11], type: 'gift', item: 'satchel', text: 'BLAST PODS CRACK ANY ROCK THAT LOOKS TIRED. A SATCHEL FOR THE ROAD.' },
  cacheB:  { at: [10, 13], hidden: 'burn', type: 'money', amount: 100, text: 'SMOKE AND SHELLS. A FAIR TRADE FOR A SINGED BUSH.' },
  shopB:   { at: [8, 12], type: 'shop', stock: [['arrows1', 80], ['bombs4', 40], ['bait', 60]], text: 'ARROWS, PODS AND HONEY. EVERYTHING A WANDERER NEEDS.' },
  gambleA: { at: [16, 10], type: 'gamble', text: 'PICK A PILE. THE SEA GIVES AND THE SEA TAKES.' },
  tollA:   { at: [18, 13], hidden: 'bomb', type: 'toll', amount: 20, text: 'WHO BROKE MY WALL? THAT WILL BE 20 SHELLS FOR THE MASON.' },
  letter:  { at: [0, 7], type: 'gift', item: 'letter', text: 'SHOW THIS SEALED NOTE TO ANY HEALER. THEY WILL SELL YOU THEIR TONICS.' },
  choiceA: { at: [16, 6], hidden: 'bomb', type: 'choice', stock: [['container', 0], ['tonic2', 0]], text: 'ONE GIFT ONLY. CHOOSE WITH YOUR HEART, OR YOUR THIRST.' },
  warpA:   { at: [8, 8], hidden: 'burn', type: 'warp', text: 'THE OLD STAIRS RUN BENEATH THE SEA. PICK ONE.' },
  cacheC:  { at: [1, 10], hidden: 'burn', type: 'money', amount: 30, text: 'THE SWAMP KEEPS ITS OWN SAVINGS. NOW YOU DO.' },
  hintB:   { at: [19, 6], type: 'hint', text: 'A RAFT CAN CROSS WHERE THE DOCKS MEET THE WATER, EAST OF THE MEADOW.' },
  tonicA:  { at: [13, 9], type: 'tonic', stock: [['tonic1', 80], ['tonic2', 140]], text: 'A LETTER FROM THE HERMIT? THEN MY SHELVES ARE OPEN.' },
  shopC:   { at: [10, 5], type: 'shop', stock: [['ring1', 250], ['bombs4', 40], ['arrows1', 80]], text: 'THE RING TURNS BLOWS ASIDE. THE PRICE TURNS PEOPLE ASIDE.' },
  hintC:   { at: [6, 3], type: 'hint', text: 'THE THICKET TO THE WEST HIDES THE GRAVES. FIRE CLEARS A PATH.' },
  blade2:  { at: [17, 5], hidden: 'bomb', type: 'gift', item: 'sword2', need: { hearts: 5 }, text: 'THIS IRONWOOD BLADE WAS GROWN, NOT FORGED. IT IS YOURS.', refuse: 'COME BACK WHEN YOUR HEART HOLDS FIVE STONES.' },
  heartA:  { at: [18, 1], type: 'money', amount: 100, text: 'SHELLS FOR THE CLIMB. THE HEARTSTONE I KEPT HERE WENT TO THE RACE-KEEPER.' },
  cacheD:  { at: [12, 2], hidden: 'bomb', type: 'money', amount: 100, text: 'THE MOUNTAIN PAYS THOSE WHO KNOCK HARD ENOUGH.' },
  blade3:  { at: [1, 1], hidden: 'push', type: 'gift', item: 'sword3', need: { hearts: 12 }, text: 'STARSTEEL FELL FROM THE SKY ONCE. IT CHOSE YOU.', refuse: 'TWELVE HEARTSTONES, NO FEWER. THEN THE STAR WILL ANSWER.' },
  warpB:   { at: [4, 3], hidden: 'push', type: 'warp', text: 'THE OLD STAIRS RUN BENEATH THE SEA. PICK ONE.' },
  cacheE:  { at: [1, 2], hidden: 'push', type: 'money', amount: 100, text: 'THE DEAD HAVE NO USE FOR SHELLS.' },
  hintD:   { at: [16, 0], type: 'hint', text: 'THE SUMMIT VAULT OPENS ONLY FOR THE WHOLE RELIC. ALL EIGHT SHARDS.' },
  heartB:  { at: [13, 1], hidden: 'bomb', type: 'gift', item: 'container', text: 'COLD UP HERE. A HEARTSTONE KEEPS YOU WARM.' },
  shopD:   { at: [20, 14], type: 'shop', stock: [['shield2', 160], ['bombs4', 40], ['candle1', 70]], text: 'LAKESIDE PRICES. THE VIEW IS FREE.' },
  cacheF:  { at: [24, 14], hidden: 'bomb', type: 'money', amount: 100, text: 'THE LAKE KEEPS WHAT IT SWALLOWS. MOSTLY.' },
  gambleB: { at: [23, 8], type: 'gamble', text: 'BACK FOR MORE? THE TIDE IS TURNING, I CAN FEEL IT.' },
  tonicB:  { at: [27, 12], type: 'tonic', stock: [['tonic1', 80], ['tonic2', 140]], text: 'TONICS BREWED FROM DEEP KELP. SHOW ME THE SEAL.' },
  heartC:  { at: [21, 7], hidden: 'bomb', type: 'gift', item: 'container', text: 'A HEARTSTONE WASHED UP HERE. IT LOOKS LIKE YOURS.' },
  hintE:   { at: [25, 11], type: 'hint', text: 'STANDING STONES IN THE FAR WEST FEN LISTEN FOR A GULL CALL.' },
  warpC:   { at: [30, 14], type: 'warp', text: 'THE OLD STAIRS RUN BENEATH THE SEA. PICK ONE.' },
  cacheG:  { at: [31, 11], hidden: 'bomb', type: 'money', amount: 30, text: 'A FEW SHELLS FOR A FEW BRUISES.' },
  shopE:   { at: [26, 2], type: 'shop', stock: [['arrows1', 80], ['bombs4', 40], ['ring1', 280]], text: 'SAND IN EVERYTHING. EVEN THE PRICES.' },
  heartD:  { at: [30, 0], hidden: 'bomb', type: 'money', amount: 100, text: 'THE DESERT HID A HEARTSTONE HERE ONCE. THE BLAST COURSE HAS IT NOW. TAKE THE SHELLS.' },
  warpD:   { at: [27, 0], type: 'warp', text: 'THE OLD STAIRS RUN BENEATH THE SEA. PICK ONE.' },
  cacheH:  { at: [31, 5], hidden: 'bomb', type: 'money', amount: 100, text: 'BURIED BY A TRADER WHO NEVER CAME BACK.' },
  hintF:   { at: [27, 3], type: 'hintpay', prices: [10, 30, 50], hints: ['THE DESERT VAULT HIDES BEHIND THE DUNES, FAR NORTH-EAST.', 'PLAY THE GULL HORN INSIDE A CIRCLE OF STONES TO OPEN A HIDDEN VAULT.', 'THE BEAR BRACER MOVES BOULDERS THAT BLOCK THE VOLCANO ROAD.'], text: 'KNOWLEDGE COSTS. PAY WHAT YOU THINK IT IS WORTH.' },
  hintH:   { at: [30, 3], type: 'hint', text: 'THE BLAST COURSE BY THE EAST LAKE PAYS ITS WINNERS IN BIGGER SATCHELS.' },
  shopF:   { at: [20, 3], type: 'shop', stock: [['shield2', 150], ['bait', 70], ['arrows1', 90]], text: 'HOT GOODS. DO NOT TOUCH THE WALLS.' },
  cacheI:  { at: [24, 4], hidden: 'bomb', type: 'money', amount: 100, text: 'LAVA-WARMED SHELLS. CAREFUL, THEY BITE.' },
  hintG:   { at: [21, 0], type: 'hintpay', prices: [10, 30, 50], hints: ['THE ASH VAULT LIES TWO SCREENS EAST OF HERE.', 'GLASS ARROWS ARE NEEDED FOR THE LAST FOE.', 'THE SUMMIT VAULT WAITS ABOVE THE CLOUDS IN THE NORTH.'], text: 'THE MOUNTAIN TALKS. I LISTEN. YOU PAY.' },
  cacheJ:  { at: [25, 0], hidden: 'bomb', type: 'money', amount: 30, text: 'SOOT-BLACK SHELLS. STILL SHELLS.' },
};

// Side content. Errand people (type 'errand', see QS.ERRANDS_Q1), the Titan Gloves heart gate, the
// Dash Boots (a footrace prize from Phase C on) and small rewards behind approaches that need side gear.
// Free screens only, so the main quest's screens keep their layout.
QS.CAVES_Q1_EX = {
  erGull:   { at: [13, 11], type: 'errand', chain: 'feather', pal: 'white' },
  erNet:    { at: [18, 15], type: 'errand', chain: 'feather', pal: 'teal' },
  erQuarry: { at: [9, 3], type: 'errand', chain: 'glove', pal: 'brown' },
  erSmith:  { at: [15, 7], type: 'errand', chain: 'glove', pal: 'gray' },
  erSeal:   { at: [25, 8], type: 'errand', chain: 'fins', pal: 'blue' },
  erDiver:  { at: [23, 7], type: 'errand', chain: 'fins', pal: 'teal' },
  erLamp:   { at: [10, 10], type: 'errand', chain: 'lantern', pal: 'gold' },
  erOil:    { at: [27, 5], type: 'errand', chain: 'lantern', pal: 'orange' },
  erMaster: { at: [17, 3], type: 'errand', chain: 'spin', pal: 'red' },
  erGrave:  { at: [4, 0], type: 'errand', chain: 'spin', pal: 'purple' },
  gameRace:  { at: [19, 8], type: 'game', game: 'race', pal: 'orange' },
  gameArrow: { at: [4, 8], type: 'game', game: 'archery', pal: 'green' },
  gameBlast: { at: [28, 12], type: 'game', game: 'blast', pal: 'red' },
  exGlove2: { at: [24, 0], type: 'gift', item: 'glove2', need: { hearts: 8, item: 'glove' }, text: 'TITAN GLOVES. THE GREAT BOULDERS WILL MOVE FOR YOU NOW.', refuse: 'EIGHT HEARTSTONES FIRST. THESE GLOVES CRUSH THE WEAK.', refuseItem: 'TITAN GLOVES GO OVER GRIP GLOVES. FIND A PAIR OF THOSE FIRST. A QUARRY WORKER MIGHT HELP.' },
  exHop:    { at: [5, 4], type: 'money', approach: 'feather', amount: 100, text: 'YOU HOPPED THE GAP? THEN THESE SHELLS HOP TO YOU.' },
  exDash:   { at: [14, 5], type: 'money', approach: 'dash', amount: 100, text: 'SOMEONE RAN STRAIGHT THROUGH MY WALL. FINE. TAKE THE SHELLS.' },
  exLift:   { at: [18, 4], type: 'money', approach: 'glove', amount: 100, text: 'NOBODY LIFTS THAT BOULDER. NOBODY BUT YOU. TAKE THESE SHELLS.' },
  exSwim:   { at: [26, 6], type: 'money', approach: 'fins', amount: 100, text: 'DRY SHELLS FOR A WET VISITOR.' },
  exHook:   { at: [29, 4], type: 'money', approach: 'grapple', amount: 100, text: 'YOU CAME OVER THE PIT ON A CHAIN. SHELLS FOR THE NERVE.' },
};

// Side games (see 88_sidegames.js). kind: race | archery | blast. Each round: its goal, time (frames),
// prize and logic needs; the first clear of a round wins its prize, later clears of the last round pay shells.
QS.GAMES_Q1 = {
  race: { kind: 'race', fee: 10, payout: 30,
    text: 'THE ISLE FOOTRACE! ROUND THE ROCKS, THROUGH EVERY GATE IN ORDER.',
    replay: 'EVERY PRIZE IS WON. STILL,', need: '', well: 'WHAT LEGS!', lose: 'TOO SLOW.', again: 'TEN SHELLS FOR ANOTHER TRY.',
    rounds: [{ laps: 1, time: 720, prize: 'boots' }, { laps: 2, time: 960, prize: 'container' }] },
  archery: { kind: 'archery', fee: 10, payout: 30,
    text: 'THE ARCHERY RANGE. ARROWS ARE ON ME, THE MOAT STAYS BETWEEN YOU AND THE TARGETS.',
    replay: 'MY QUIVERS ARE ALL GONE. STILL,', need: 'NO BOW, NO SHOOTING. COME BACK WITH ONE.', well: 'A FINE EYE!', lose: 'THE TARGETS WIN THIS TIME.', again: 'TEN SHELLS FOR ANOTHER TRY.',
    rounds: [{ goal: 8, time: 1800, speed: 0.8, prize: 'quiver1', needs: ['bow'] }, { goal: 12, time: 1500, speed: 1.4, prize: 'quiver2', needs: ['bow'] }] },
  blast: { kind: 'blast', fee: 10, payout: 30,
    text: 'THE BLAST COURSE. MY PODS, YOUR AIM. BREAK EVERY JAR BEFORE THE SAND RUNS OUT.',
    replay: 'NOTHING LEFT TO WIN BUT SHELLS. STILL,', need: 'BRING A POD SATCHEL. THESE JARS ONLY BREAK FOR A BLAST.', well: 'KABOOM!', lose: 'SOME JARS STILL STAND.', again: 'TEN SHELLS FOR ANOTHER TRY.',
    rounds: [{ jars: 0, time: 1500, prize: 'bombup', needs: ['bombs'] }, { jars: 1, time: 1800, prize: 'bombup', needs: ['bombs'] }, { jars: 2, time: 1800, prize: 'container', needs: ['bombs'] }] },
};

// Errand chains. Each step happens at one cave, in order: the person who asks, someone who helps,
// then the one who asked again with the reward. want: a hand-off token the step takes; give: what it
// hands over; needs: logic tokens the step also needs (refuse is said without them). ask: said when
// it is not yet this step's turn; text: said when the step happens; after: said once the chain is
// done; note: what the Field Notes say to do next once the step is done. All text original.
QS.ERRANDS_Q1 = {
  feather: { title: 'THE GULL-KEEPER', who: 'GULL-KEEPER', reward: 'feather', find: 'THE GULL-KEEPER LIVES NORTH OF THE BEACH WHERE YOU WOKE.', steps: [
    { cave: 'erGull', text: 'MY GULLS TORE THEIR NET IN A STORM. THE NET-MENDER ON THE SOUTH SHORE HAS A NEW ONE FOR ME. WILL YOU FETCH IT?',
      note: 'FETCH THE NEW NET FROM THE NET-MENDER ON THE SOUTH SHORE, EAST OF WHERE YOU WOKE.' },
    { cave: 'erNet', give: 'net', ask: 'NETS, NETS, NETS. I MEND THEM FOR THE GULL-KEEPER, WHEN HE REMEMBERS TO SEND FOR ONE.',
      text: 'THE GULL-KEEPER SENT YOU? HERE IS HIS NET. TELL HIM HE STILL OWES ME FOR THE LAST ONE.',
      after: 'MIND THE KNOTS. THEY ARE THE ONLY PART THAT HOLDS.', note: 'BRING THE NET BACK TO THE GULL-KEEPER, NORTH OF THE BEACH.' },
    { cave: 'erGull', want: 'net', give: 'feather', ask: 'THE NET-MENDER LIVES ON THE SOUTH SHORE, EAST OF THE BEACH WHERE YOU WOKE.',
      text: 'A FINE NET! MY GULLS SHED THIS FEATHER FOR YOU. HOLD IT AND HOP.', after: 'THE GULLS LIKE YOU. THEY TOLD ME SO.' },
  ] },
  glove: { title: 'THE QUARRY WORKER', who: 'QUARRY WORKER', reward: 'glove1', find: 'THE QUARRY WORKER DIGS IN THE HIGHLANDS, NORTH OF THE FIRST VAULT.', steps: [
    { cave: 'erQuarry', give: 'oldpick', text: 'MY PICK IS CHIPPED AND MY HANDS ARE RAW. TAKE IT TO THE SMITH IN THE MEADOW. I WILL MAKE IT WORTH YOUR WHILE.',
      note: 'TAKE THE CHIPPED PICK TO THE SMITH IN THE MEADOW, SOUTH-EAST OF THE QUARRY.' },
    { cave: 'erSmith', want: 'oldpick', give: 'newpick', ask: 'A SMITH WITH NO WORK. BRING ME ANYTHING BENT OR CHIPPED.',
      text: 'A QUARRY PICK. SOMEONE HAS BEEN HITTING ROCKS WITH IT. THERE, GOOD AS NEW.',
      after: 'THE ANVIL IS COLD AGAIN. COME BACK IF ANYTHING BENDS.', note: 'BRING THE KEEN PICK BACK TO THE QUARRY WORKER IN THE HIGHLANDS.' },
    { cave: 'erQuarry', want: 'newpick', give: 'glove1', ask: 'THE SMITH IS IN THE MEADOW, SOUTH AND EAST OF HERE. TELL HER THE PICK IS MINE.',
      text: 'GOOD AS NEW! TAKE MY SPARE GLOVES. NOW YOU CAN LIFT POTS, ROCKS AND BUSHES, AND THROW THEM.', after: 'THE QUARRY IS QUIET TODAY. MY HANDS THANK YOU.' },
  ] },
  fins: { title: 'THE SEAL-WATCHER', who: 'SEAL-WATCHER', reward: 'fins', find: 'THE SEAL-WATCHER LIVES ON THE EAST SHORE OF THE LAKE.', steps: [
    { cave: 'erSeal', text: 'THE SEAL PUPS LOST THEIR SINGING PEARL. A DIVER ON THE LAKE FOUND IT, BUT WILL NOT SWIM IT BACK. WILL YOU?',
      note: 'GET THE SINGING PEARL FROM THE DIVER, NORTH-WEST ACROSS THE LAKE. A RAFT WILL GET YOU THERE.' },
    { cave: 'erDiver', give: 'pearl', ask: 'I DIVE FOR PEARLS, NOT FOR CONVERSATION.',
      text: 'THE SEAL-WATCHER WANTS IT BACK? FINE. IT HUMS ALL NIGHT ANYWAY.', after: 'QUIET AT LAST. THANK YOU.', note: 'RETURN THE PEARL TO THE SEAL-WATCHER ON THE EAST SHORE.' },
    { cave: 'erSeal', want: 'pearl', give: 'fins', ask: 'THE DIVER LIVES NORTH-WEST ACROSS THE WATER. A RAFT WILL GET YOU THERE.',
      text: 'LISTEN, THEY ARE SINGING AGAIN! THE SEALS LEFT THESE FINS FOR YOU. THE DEEP WATER IS YOURS.', after: 'LISTEN. THE PUPS ARE SINGING.' },
  ] },
  lantern: { title: 'THE LAMP-MAKER', who: 'LAMP-MAKER', reward: 'lantern', find: 'THE LAMP-MAKER LIVES IN THE MEADOW, NORTH-WEST OF THE BEACH.', steps: [
    { cave: 'erLamp', give: 'flask', text: 'I HAVE ONE LAST STORM LANTERN AND NO OIL TO TRY IT WITH. FILL THIS FLASK AT THE OIL PRESS IN THE EAST DESERT.',
      note: 'FILL THE FLASK AT THE OIL PRESS IN THE EAST DESERT, PAST THE RIVER.' },
    { cave: 'erOil', want: 'flask', give: 'oil', ask: 'THE PRESS IS FOR CUSTOMERS WITH SOMETHING TO FILL.',
      text: 'A LAMP-MAKER\'S FLASK. I KNOW IT WELL. THERE, FULL TO THE CORK.', after: 'THE PRESS NEVER STOPS. NEITHER DO I.', note: 'BRING THE LAMP OIL BACK TO THE LAMP-MAKER IN THE MEADOW.' },
    { cave: 'erLamp', want: 'oil', give: 'lantern', ask: 'THE OIL PRESS IS IN THE EAST DESERT, PAST THE RIVER. MIND THE SAND.',
      text: 'IT BURNS! NO STORM WILL PUT IT OUT. CARRY IT AND THE DARK VAULT ROOMS ARE DARK NO MORE.', after: 'A LAMP-MAKER LIVES IN THE DARK SO OTHERS DO NOT HAVE TO.' },
  ] },
  spin: { title: 'THE SWORDMASTER', who: 'SWORDMASTER', reward: 'spin', find: 'THE SWORDMASTER TRAINS IN THE HIGHLANDS, BELOW THE SUMMIT.', steps: [
    { cave: 'erMaster', needs: ['sword'], refuse: 'NO BLADE? THEN I HAVE NOTHING TO TEACH YOU. COME BACK ARMED.',
      text: 'YOU SWING LIKE A FISHER. THE OLD FORMS ARE IN A SCROLL THE GRAVE-KEEPER GUARDS, FAR TO THE NORTH-WEST. BRING IT.',
      note: 'FETCH THE OLD SCROLL FROM THE GRAVE-KEEPER AMONG THE NORTH-WEST GRAVES.' },
    { cave: 'erGrave', give: 'scroll', ask: 'THE DEAD KEEP THEIR SECRETS, AND I KEEP THEIR SCROLLS.',
      text: 'THE SWORDMASTER STILL LIVES? THEN TAKE THE OLD FORMS. THEY ARE NO USE TO THE DEAD.', after: 'SHH. THEY ARE SLEEPING.', note: 'BRING THE OLD SCROLL TO THE SWORDMASTER IN THE HIGHLANDS.' },
    { cave: 'erMaster', want: 'scroll', give: 'spin', needs: ['sword'], ask: 'THE GRAVE-KEEPER LIVES AMONG THE GRAVES, FAR TO THE NORTH-WEST. BRING THE SCROLL.',
      text: 'THE TIDE WHIRL. HOLD THE SWORD BUTTON UNTIL THE BLADE GLOWS, THEN LET GO.', after: 'KEEP YOUR FEET MOVING AND YOUR BLADE TURNING.' },
  ] },
};
QS.WARPS_Q1 = ['warpA', 'warpB', 'warpC', 'warpD'];
// The four bottles (E2, side items): bought at a town stall, given at the end of an errand, found in a
// vault room (see the vault table) and paid with a warden's bounty. Custom Quest keeps these places.
QS.BOTTLES_Q1 = { shop: 'saltmere', errand: 'lantern', warden: 'reedmaw', vault: [2, '4,4'] };

QS.makeQuest = function (def) {
  const Q = Object.assign({}, def);
  const byScreen = {};
  for (const [id, c] of Object.entries(Q.caves)) {
    c.id = id;
    const k = c.at[0] + ',' + c.at[1];
    (byScreen[k] = byScreen[k] || []).push({ cave: id, hidden: c.hidden || null, approach: c.approach || null });
  }
  for (const [n, at] of Object.entries(Q.dungeons)) {
    const k = at[0] + ',' + at[1];
    (byScreen[k] = byScreen[k] || []).unshift(Q.circle === +n ? { dungeon: +n, circle: true } : { dungeon: +n });
  }
  // ruins (R1): an archway on the screen, opening the ruin's rooms (kept with the vaults, numbered from 11)
  for (const [n, at] of Object.entries(Q.ruins || {})) { const k = at[0] + ',' + at[1]; (byScreen[k] = byScreen[k] || []).unshift({ ruin: +n }); }
  // under the map: what lies beneath each screen, and the hatches and grates that show above it
  if (HH.under) for (const [at, f] of HH.under.build(Q)) { const k = at[0] + ',' + at[1]; (byScreen[k] = byScreen[k] || []).push(f); }
  // heart pieces out on the open land (Quest 2 and Custom Quest)
  for (const [id, at] of Object.entries(Q.openPieces || {})) { const k = at[0] + ',' + at[1]; (byScreen[k] = byScreen[k] || []).push({ piece: id }); }
  // rain basins (E5b, 90_basins.js)
  for (const [id, b] of Object.entries(Q.basins || {})) { const k = b.at[0] + ',' + b.at[1]; (byScreen[k] = byScreen[k] || []).push({ basin: id, k: b.k }); }
  // towns: features of their own screens, with no foes (62_towns.js)
  if (QS.addTowns) QS.addTowns(Q, byScreen);
  // wardens: each on a lair screen of its own, with no other foes (62_wardens.js)
  if (QS.addWardens) QS.addWardens(Q, byScreen);
  Q.featuresAt = (sx, sy) => byScreen[sx + ',' + sy] || [];
  return Q;
};
// A quest's vaults laid out under the map from its fixed table (src/79_under_data.js).
QS.underground = function (vaults, table, dungeons) {
  if (HH.under && table) HH.under.applyFixed(vaults, table, dungeons);
  return vaults;
};

QS.q1 = function () {
  const caves = JSON.parse(JSON.stringify(Object.assign({}, QS.CAVES_Q1, QS.CAVES_Q1_EX, QS.WATCH_Q1))); // (watcher caves, H1)
  return QS.makeQuest({
    id: 'q1', quest: 1, seed: 'hollow-q1', terrainSeed: 'hollow-terrain', macroText: QS.MACRO_Q1,
    start: { sx: 14, sy: 15, x: 120, y: 112 },
    noEnemies: (sx, sy) => sx === 14 && sy === 15,
    dungeons: QS.DUNGEONS_Q1, circle: 7,
    caves, warps: QS.WARPS_Q1, bottles: QS.BOTTLES_Q1, errands: JSON.parse(JSON.stringify(QS.ERRANDS_Q1)), games: JSON.parse(JSON.stringify(QS.GAMES_Q1)),
    basins: JSON.parse(JSON.stringify(QS.BASINS_Q1 || {})), hollows: JSON.parse(JSON.stringify(QS.HOLLOWS_Q1 || {})),
    vaults: Object.assign(QS.minis(QS.underground(JSON.parse(JSON.stringify(QS.VAULTS_Q1 || {})), QS.UNDER_Q1, QS.DUNGEONS_Q1), QS.MINIS_Q1, 0), JSON.parse(JSON.stringify(QS.RUINS_Q1 || {}))),
    ruins: JSON.parse(JSON.stringify(QS.RUINS_Q1_AT || {})), // the six ruins (R1b, 65_ruins_q1.js)
  });
};
QS.sandbox = QS.q1;
// mini-bosses and big keys (69_minis.js), when that module is in
QS.minis = (vaults, table, v) => (QS.addMinis && table ? QS.addMinis(vaults, table, v) : vaults);

})(globalThis.HH = globalThis.HH || {});
