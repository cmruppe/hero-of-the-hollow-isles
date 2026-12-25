// Towns (original): Saltmere, Cragwell and Palmrest. Each is 2 or 3 overworld screens with no foes,
// buildings you can enter, props, townsfolk who walk set paths, a notice board and a signpost.
// Nothing in a town is needed for the ending: the shops sell only supplies (refills of what you
// already carry), the inns rest and save, and the rumours are true hints. The gameplay is in
// 87_towns.js; this file holds the layouts and words, and stamps a town onto its screens.
(function (HH) {
'use strict';
const QS = HH.quests;

// A screen: b buildings [kind, x, y, roof, awning, who] (x, y: the footprint's top left tile; a
// building is 3 tiles wide, an inn 4, and 3 tall, with its door in the middle of the bottom row);
// p props [kind, x, y]; d decoration [tile, x, y, w, h]; f walkers {k: folk kind, path: [[x, y]...], say}.
// Every text is at most 3 lines of 40 letters (tests check). A rumour marked h is a true hint for
// its quest; Custom Quest swaps hints for a line that promises nothing.
QS.TOWNS = {
  saltmere: {
    name: 'SALTMERE', style: 'timber', ground: 'meadow',
    sign: 'SALTMERE, THE HARBOUR TOWN. THE INN IS NORTH, THE SHOP SOUTH, AND THE DOCK EAST.',
    shop: [['arrows10', 30], ['bombs4', 40], ['tonic1', 85]],
    screens: {
      '19,10': {
        b: [['inn', 8, 1, 'red', null, 'innkeeper'], ['house', 1, 1, 'blue', null, 'elder'], ['house', 12, 5, 'green', null, 'child']],
        p: [['fence', 2, 8], ['fence', 3, 8], ['fence', 4, 8], ['barrel', 12, 2], ['crate', 13, 2]],
        d: [['*', 5, 8, 2, 1], ['*', 2, 9, 3, 1], ['T', 14, 1, 1, 2]],
        f: [{ k: 'elder', path: [[5, 5], [11, 5]], say: [
          'WELCOME TO SALTMERE. MIND THE NETS ON THE PATH. THEY BITE HARDER THAN THE FISH.',
          'THE INN IS UNDER THE RED ROOF. 25 SHELLS BUYS A BED, A MEAL AND A SAVED TALE.',
          'A TOAD AS BIG AS A BOAT SITS IN THE WESTERN SWAMP. THE BOARD HAS A PRICE ON ITS HEAD.'] }],
      },
      '19,11': {
        b: [['house', 9, 5, 'red', null, 'fisher']],
        p: [['well', 7, 5], ['board', 5, 2], ['post', 2, 2], ['barrel', 11, 2], ['crate', 13, 7], ['fence', 1, 7], ['fence', 2, 7], ['ferry', 13, 6]],
        d: [['*', 6, 6, 1, 1], ['*', 8, 6, 1, 1], ['*', 1, 8, 2, 1], ['T', 14, 8, 1, 2], ['T', 13, 9, 1, 1]],
        late: [['W', 13, 6, 2, 1], ['L', 12, 6, 1, 1], ['X', 14, 7, 1, 1]], // the ferry's slip below the raft lane (T1), laid after the lane is carved; no tree in front of it
        f: [{ k: 'fisher', path: [[9, 4], [11, 4], [11, 3]], say: [
          'NOTHING IS BITING TODAY. EVEN THE FISH HAVE GONE ON HOLIDAY.',
          'A RAFT CAN PUSH OFF FROM THIS DOCK, IF YOU HAVE ONE. EAST OF HERE LIES THE LAKE COUNTRY.'] },
            { k: 'merchant', ferry: 'saltmere', path: [[12, 6], [12, 6]], say: ['THE FERRY CROSSES THE LAKE, AND THE CARAVANS MEET IT. WHERE TO?'] },
            { k: 'child', path: [[3, 6], [7, 6], [7, 8], [3, 8]], say: [
          'THE WELL ECHOES IF YOU SHOUT INTO IT. HELLO! ...HELLO!',
          'THE BOARD SAYS WHO NEEDS HELP. I CAN NOT READ IT YET, BUT I LIKE THE PICTURES.'] }],
      },
      '19,12': {
        b: [['shop', 9, 1, 'green', null, 'merchant'], ['house', 1, 5, 'blue', null, 'elder'], ['house', 11, 5, 'red', null, 'sage']],
        p: [['barrel', 8, 2], ['crate', 12, 2], ['fence', 5, 8], ['fence', 9, 8]],
        d: [['T', 14, 1, 1, 3], ['*', 3, 9, 2, 1]],
        f: [{ k: 'merchant', path: [[5, 4], [12, 4]], say: [
          'THE SHOP IS UNDER THE GREEN ROOF. TELL THEM I SENT YOU. THEY WILL NOT CARE, BUT TELL THEM.',
          'ARROWS AND PODS ARE CHEAPER BY THE SEA. EVERYTHING IS, EXCEPT FISH.'] }],
      },
    },
    homes: {
      // a tune teacher (H1): the tune taught on the first visit, the after line from then on
      '19,10:1': [{ tune: 'rain', teach: 'WHEN THE NETS DRY OUT, THE OLD FISHERS WHISTLE FOR RAIN. LIKE THIS. A HORN WOULD CARRY IT FURTHER.',
        after: 'MY GRANDFATHER BUILT THE DOCK. HE SAID A RAFT FROM IT REACHES THE FAR SHORE OF THE LAKE.' }],
      '19,10:2': ['I SAW A CRAB AS BIG AS A CART! WELL. AS BIG AS A BUCKET. A BIG BUCKET.'],
      '19,11:0': [{ h: 1, q1: 'THE REED RAFT? THE HIGHCRAG FOLK LOCKED THEIRS IN THEIR VAULT, FAR TO THE NORTH-WEST.',
        q2: 'THE ROPE LADDER WAS LOCKED IN THE ROOTHOLD VAULT, OUT IN THE WESTERN WOODS.' }],
      '19,12:1': ['YOUR FIELD NOTES TELL YOU WHO WANTS WHAT. THE BOARD BY THE WELL TELLS EVERYONE ELSE.'],
      '19,12:2': [{ h: 1, q1: 'BURN A THICKET AND THE WAY BEHIND IT OPENS. FIRE FORGETS NOTHING BUT THE ASH.',
        q2: 'THE RAFT LIES IN THE BARROW VAULT AMONG THE NORTH-WEST GRAVES. ITS DOORS ASK FOR ARROWS.' }],
    },
  },
  cragwell: {
    name: 'CRAGWELL', style: 'stone', ground: 'highland',
    sign: 'CRAGWELL. THE SMITHY IS WEST, THE INN IS HERE, AND THE SHOP IS SOUTH.',
    shop: [['bombs4', 36], ['arrows10', 30], ['tonic1', 80]],
    screens: {
      '17,6': {
        b: [['smithy', 2, 1, 'slate', null, 'smith'], ['house', 11, 1, 'moss', null, 'elder']],
        p: [['barrel', 5, 2], ['crate', 5, 3], ['fence', 2, 7], ['fence', 3, 7]],
        d: [['R', 2, 8, 2, 1], ['R', 12, 8, 2, 1]],
        f: [{ k: 'child', path: [[5, 6], [12, 6]], say: [
          'RACE YOU TO THE SMITHY! ...YOU WIN. YOU ALWAYS WIN.',
          'THE SMITH SAYS HIS FORGE WANTS BETTER ORE. I GAVE HIM A PEBBLE. HE SAID THANK YOU.'] }],
      },
      '18,6': {
        b: [['inn', 2, 1, 'moss', null, 'innkeeper'], ['house', 10, 1, 'slate', null, 'child']],
        p: [['well', 9, 5], ['board', 6, 5], ['post', 13, 4], ['cart_mule', 4, 7]],
        d: [['R', 2, 8, 1, 1], ['R', 13, 8, 1, 1]],
        f: [{ k: 'merchant', ferry: 'cragwell', path: [[3, 7], [3, 7]], say: ['THE CARAVAN RUNS DOWN TO THE LAKE AND OUT TO THE SANDS. WHERE TO?'] },
          { k: 'sage', path: [[8, 8], [12, 8]], say: [
          'CRAGWELL WAS BUILT FROM THE STONE IT STANDS ON. SO WAS ITS STUBBORNNESS.',
          'THE WIND UP HERE CARRIES NEWS FROM THE SUMMIT. TODAY IT SAYS: COLD.'] }],
      },
      '18,7': {
        b: [['shop', 2, 1, 'slate', null, 'merchant'], ['house', 5, 6, 'moss', null, 'sage'], ['house', 11, 6, 'slate', null, 'fisher']],
        p: [['barrel', 5, 2], ['crate', 13, 2], ['fence', 9, 8]],
        d: [['R', 13, 1, 1, 1], ['R', 9, 3, 1, 1]],
        f: [{ k: 'merchant', path: [[4, 5], [11, 5]], say: [
          'MOUNTAIN PRICES, MOUNTAIN QUALITY. THE PODS KEEP DRY UP HERE.',
          'IF YOU HEAD FOR THE SUMMIT, BUY ARROWS FIRST. THE THINGS UP THERE DO NOT COME DOWN TO FIGHT.'] }],
      },
    },
    homes: {
      '17,6:1': [{ h: 1, q1: 'THE ROCK FACE JUST NORTH OF TOWN RINGS HOLLOW. SOMETHING WAITS IN THERE FOR A STRONG HEART.',
        q2: 'THE IRONWOOD BLADE GREW BACK NORTH-EAST OF HERE, BEHIND A TIRED ROCK. IT WANTS A STRONG HEART.' }],
      '18,6:1': ['I CLIMBED TO THE SUMMIT ONCE. HALFWAY. WELL, A LITTLE BIT OF HALFWAY.'],
      '18,7:1': [{ h: 1, q1: 'A VAULT OF BRAMBLES LIES FAR WEST OF HERE, PAST THE WOODS. A BOW SLEEPS INSIDE IT.',
        q2: 'THE CRAGSPIRE VAULT IS FAR NORTH-WEST, AT THE TOP OF THE ISLES. A BOW WAITS THERE.' }],
      '18,7:2': ['EVEN UP HERE WE EAT FISH. SALTMERE SENDS IT UP BY CART, AND THE CART COMES DOWN BY ITSELF.'],
    },
  },
  palmrest: {
    name: 'PALMREST', style: 'adobe', ground: 'desert',
    sign: 'PALMREST, THE OASIS TOWN. THE INN IS BY THE WATER. THE SHOP AND HOMES ARE SOUTH.',
    shop: [['arrows10', 35], ['bombs4', 45], ['tonic1', 90]],
    screens: {
      '26,0': {
        b: [['inn', 1, 1, null, 'red', 'innkeeper'], ['house', 10, 1, null, 'teal', 'child']],
        p: [['palm', 4, 5], ['palm', 9, 5], ['palm', 4, 8], ['post', 11, 7], ['barrel', 5, 2], ['cart_camel', 12, 9]],
        d: [['W', 5, 5, 4, 3]],
        f: [{ k: 'merchant', ferry: 'palmrest', path: [[11, 8], [11, 8]], say: ['THE CARAVANS RUN AGAIN, TO THE HILLS AND THE LAKE. WHERE TO?'] },
          { k: 'gambler', path: [[5, 8], [8, 8]], say: [
          'CARE FOR A WAGER? NO? WISE. THE SAND TAKES ALL BETS IN THE END.',
          'I ONCE WON A CAMEL. THEN THE CAMEL WON ME BACK.'] }],
      },
      '26,1': {
        b: [['shop', 2, 1, null, 'gold', 'merchant'], ['house', 11, 2, null, 'teal', 'elder'], ['house', 2, 6, null, 'red', 'sage']],
        p: [['board', 6, 4], ['palm', 8, 2], ['barrel', 5, 2], ['crate', 10, 8]],
        d: [],
        f: [{ k: 'elder', path: [[6, 6], [12, 6]], say: [
          'PALMREST WAS A CARAVAN STOP. THE CARAVANS STOPPED FOR YEARS. NOW THEY RUN AGAIN.',
          'THE OASIS NEVER DRIES. MY MOTHER SAID IT IS THE SEA, VISITING.'] }],
      },
    },
    homes: {
      '26,0:1': [{ tune: 'calm', teach: 'WHEN THE SAND RISES, WE SING IT BACK DOWN. LOW AND SLOW, LIKE THIS. ON A HORN IT STILLS ANY STORM.',
        after: 'THE PALMS DROP DATES ON PEOPLE WHO WALK TOO SLOWLY. KEEP MOVING.' }],
      '26,1:1': [{ h: 1, q1: 'TWO DUNES EAST, THE DUNE VAULT SLEEPS UNDER THE SAND. A HORN THAT CALLS THE GULLS LIES INSIDE.',
        q2: 'THE SANDGLASS VAULT LIES FAR EAST ALONG THE DUNES. BRING EVERY ARROW YOU OWN.' }],
      '26,1:2': [{ h: 1, q1: 'THE SUMMIT VAULT OPENS ONLY FOR ONE WHO CARRIES EIGHT SHARDS. COUNT YOURS.',
        q2: 'THE CROWN VAULT OPENS FOR EIGHT SHARDS AND NOT ONE FEWER. THE SEA IS STRICT.' }],
    },
  },
};
// What the indoor people say.
QS.TOWN_TALK = {
  inn: { saltmere: 'A WARM BED AND A HOT MEAL FOR 25 SHELLS. YOUR HEARTS MEND AND YOUR TALE IS WRITTEN DOWN.',
    cragwell: 'STONE WALLS AND THICK BLANKETS. 25 SHELLS FOR A NIGHT BY THE FIRE, AND I WRITE YOUR TALE DOWN.',
    palmrest: 'SAND IN THE SHEETS IS FREE. THE BED IS 25 SHELLS, AND YOUR TALE IS KEPT SAFE.' },
  rested: 'YOU SLEEP SOUNDLY. YOUR HEARTS ARE MENDED, AND YOUR TALE IS WRITTEN DOWN.',
  restedNoSave: 'YOU SLEEP SOUNDLY, AND YOUR HEARTS ARE MENDED.',
  shop: { saltmere: 'NETS, PODS AND ARROWS. THE HARBOUR HAS EVERYTHING EXCEPT QUIET.',
    cragwell: 'MOUNTAIN GOODS. EVERYTHING HERE HAS BEEN CARRIED UPHILL, SO MIND THE PRICES.',
    palmrest: 'WATER IS DEAR OUT HERE. LUCKILY FOR YOU, I DO NOT SELL WATER.' },
  shopNone: 'I SELL ARROWS, PODS AND TONICS TO THOSE WHO CAN USE THEM. COME BACK WHEN YOU CAN.',
  smithy: 'MY FORGE IS COLD UNTIL I FIND BETTER ORE. THEY SAY GREAT BEASTS OUT IN THE WILDS SIT ON IT.', // (with a blade: 87_wardens.js)
  board: 'THE BOARD IS EMPTY. NOBODY NEEDS ANYTHING, OR NOBODY WILL SAY.',
  vague: 'THEY SAY THE ISLES SHIFTED THIS TIME. NOTHING IS WHERE THE OLD STORIES PUT IT.',
};

// The towns' screens for a quest (the same land in every quest).
QS.townScreens = function () {
  const out = new Map();
  for (const [id, T] of Object.entries(QS.TOWNS)) for (const k of Object.keys(T.screens)) out.set(k, id);
  return out;
};
// The words a rumour says in this quest.
QS.townLine = function (Q, line) {
  if (typeof line === 'string') return line;
  if (line.tune) return line.after;
  if (Q && Q.custom) return QS.TOWN_TALK.vague;
  return (Q && Q.quest === 2 ? line.q2 : line.q1) || line.q1;
};
// Every building with its id: 'town:<town>:<screen>:<index>'.
QS.townBuildings = function () {
  const out = [];
  for (const [id, T] of Object.entries(QS.TOWNS)) for (const [k, S] of Object.entries(T.screens))
    S.b.forEach(([kind, x, y, roof, awn, who], i) => out.push({ id: 'town:' + id + ':' + k + ':' + i, town: id, screen: k, i, kind, x, y, roof, awn, who }));
  return out;
};
QS.townBuilding = (ref) => QS.townBuildings().find(b => b.id === ref) || null;

// ---------- on the overworld ----------
// The ground of a town screen: a plain ring of the biome's wall, then its decoration.
QS.townGround = function (f, set, groundCh, wallCh) {
  const S = QS.TOWNS[f.town].screens[f.screen];
  for (let y = 0; y < 11; y++) for (let x = 0; x < 16; x++) set(x, y, (x === 0 || y === 0 || x === 15 || y === 10) ? wallCh : groundCh);
  for (const [ch, x, y, w, h] of S.d) for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, ch, 2);
};
// Buildings and props: solid footprints with the art drawn over them, doors that work like cave doors.
QS.TOWN_PROPS = { well: 1, board: 1, post: 1, fence: 1, barrel: 1, crate: 1, palm: 1, ferry: 1, cart_mule: 1, cart_camel: 1 };
QS.TOWN_PROP_W = { ferry: 2, cart_mule: 3, cart_camel: 3 };
QS.TOWN_PROP_WATER = { ferry: 1 };
QS.stampTown = function (f, set, info, groundCh) {
  const T = QS.TOWNS[f.town], S = T.screens[f.screen];
  const solid = groundCh === ',' ? 'M' : 'X', door = groundCh === ',' ? 'e' : 'N';
  const art = info.town = { id: f.town, screen: f.screen, style: T.style, b: [], p: [] };
  S.b.forEach(([kind, x, y, roof, awn], i) => {
    const w = kind === 'inn' ? 4 : 3;
    for (let yy = y; yy < y + 3; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, solid, 2);
    const dx = x + 1, dw = w === 4 ? 2 : 1;
    for (let k = 0; k < dw; k++) { set(dx + k, y + 2, door, 2); set(dx + k, y + 3, groundCh, 1); }
    const ref = 'town:' + f.town + ':' + f.screen + ':' + i;
    info.doors.push({ x: dx, y: y + 2, w: dw, kind: 'cave', ref, town: true });
    art.b.push({ kind, x, y, w, roof, awn, ref });
  });
  for (const [ch, x, y, w, h] of S.late || []) for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, ch, 2);
  for (const [kind, x, y] of S.p) {
    const W = QS.TOWN_PROP_W[kind] || 1; // a ferry or a cart is wider (T1); the ferry rides on water
    if (!QS.TOWN_PROP_WATER[kind]) for (let k = 0; k < W; k++) set(x + k, y, solid, 2);
    art.p.push({ kind, x, y, w: W });
  }
};

// ---------- the quest hooks ----------
// Called by makeQuest: towns are features of their screens (so caves, hatches and heart pieces stay
// off them) and town screens have no foes.
QS.addTowns = function (Q, byScreen) {
  const screens = QS.townScreens();
  for (const [k, town] of screens) (byScreen[k] = byScreen[k] || []).unshift({ town, screen: k });
  const ne = Q.noEnemies;
  Q.noEnemies = (sx, sy) => screens.has(sx + ',' + sy) || !!(ne && ne(sx, sy));
  Q.townAt = (sx, sy) => screens.get(sx + ',' + sy) || null;
};

})(globalThis.HH = globalThis.HH || {});
