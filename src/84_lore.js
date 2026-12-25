// Lore Lens and Field Notes (Expanded mode). The lens is a key item used with C: it casts a short
// scanning beam, and the first foe or item it touches is recorded in the Field Notes, a book of
// beasts and items read from the menu. Key items are recorded when picked up. Original text.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, g = () => HH.gfx;
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);

// ---------- art ----------
P('i_lens', (p) => {
  p.line(10, 10, 14, 14, 2); p.line(11, 10, 14, 13, 2);
  p.disc(7, 7, 5.5, 2); p.disc(7, 7, 4, 3); p.px(5, 5, 2); p.px(5, 6, 2);
  p.outline(1);
});
P('scanbeam', (p) => { p.disc(4, 4, 2.6, 2); p.outline(1); p.px(4, 4, 3); p.px(3, 3, 3); }, 8, 8);
P('scanmark', (p) => {
  for (const [x, y, dx, dy] of [[0, 0, 1, 1], [15, 0, -1, 1], [0, 15, 1, -1], [15, 15, -1, -1]]) for (let i = 0; i < 4; i++) { p.px(x + dx * i, y, 3); p.px(x, y + dy * i, 3); }
});

IT.DEF.lens = { tiers: ['LORE LENS'], icon: ['i_lens', ['teal']] };
IT.PASSIVE.push('lens');

// ---------- the book's contents ----------
const L = HH.lore = {};
// beasts in rough order of meeting them; parts of a boss share its page
L.BEASTS = ['crab', 'tusk', 'archer', 'spid', 'bat', 'seed', 'lurk', 'sleep', 'peek', 'snake', 'blob', 'blobs', 'bone', 'kobold', 'wraith', 'wailer', 'wrap',
  'bulwark', 'gulper', 'hexmage', 'grasp', 'cinder', 'slider', 'boing', 'rockfall', 'gazer',
  'kchief', 'tchief', 'cragjaw', 'bcapt', 'wmatron', 'mirewhorl', 'gqueen', 'ehex', 'lampwing',
  'gorgle', 'coilhead', 'twin', 'tyrant', 'devil', 'eyestalk', 'storm', 'warden', 'gast'];
L.PART = { wshade: 'wmatron', coilseg: 'coilhead', twinhead: 'twin', claw: 'tyrant', dstone: 'devil', sfeather: 'storm' };
L.BOSS = { gorgle: 1, coilhead: 1, twin: 1, tyrant: 1, devil: 1, eyestalk: 1, storm: 1, warden: 1, gast: 1 };
L.BEAST_TEXT = {
  kchief: ['A KOBOLD CHIEF WHO KEEPS A VAULT\'S BIG KEY. IT CIRCLES AT A DISTANCE.', 'IT THROWS THREE CRESCENTS AT ONCE. STEP BETWEEN THEM, THEN CLOSE IN.'],
  tchief: ['A TUSKER CHIEF THAT PAWS THE GROUND, THEN STAMPEDES.', 'A STAMPEDE STUNS YOU. DODGE IT, AND STRIKE WHILE IT REELS FROM THE WALL.'],
  bcapt: ['A BULWARK CAPTAIN BEHIND A TOWER SHIELD. IT BASHES WHEN LINED UP.', 'ITS SHIELD STOPS BLOWS FROM THE FRONT. GET BESIDE OR BEHIND IT.'],
  wmatron: ['A WRAITH MATRON THAT DRIFTS AFTER YOU ON WIDE WINGS.', 'HURT HER HALFWAY AND SHE SPLITS INTO TWO QUICK SHADES.'],
  gqueen: ['A GULPER QUEEN. SHE SWALLOWS WHOLE AND SPITS ACROSS THE ROOM.', 'PRESS BUTTONS TO GET OUT SOONER. KEEP AWAY FROM HER MOUTH.'],
  ehex: ['AN ELDER HEXMAGE THAT BLINKS ABOUT THE ROOM.', 'IT CASTS THREE HEX BOLTS AT ONCE. STRIKE AS IT APPEARS.'],
  cragjaw: ['A STONE BEETLE WHOSE SHELL TURNS EVERY BLADE.', 'LET IT CHARGE INTO A WALL. ON ITS BACK IT CAN BE HURT.'],
  mirewhorl: ['A POOL EEL THAT SINKS AND RISES FROM POOL TO POOL.', 'CLOSE BY IT BITES, FAR OFF IT SPITS MUD. FREEZE ITS POOL.'],
  lampwing: ['A GREAT MOTH, ITS ROOM\'S ONLY LIGHT. IT SMOTHERS LANTERNS.', 'IT SWOOPS AND DROPS EMBERS. ARROWS FIND IT IN THE DARK.'],
  crab: ['SCUTTLES SIDEWAYS AND SPITS PEBBLES AT ANYONE IN FRONT OF IT.', 'A SHIELD STOPS ITS PEBBLES. ANY BLADE FINISHES IT.'],
  tusk: ['A BOAR-HEADED BRUTE THAT HURLS SPEARS FROM AFAR.', 'SPEARS FLY STRAIGHT. STEP ASIDE, THEN STRIKE.'],
  archer: ['A HOODED ARCHER. WHEN YOU SHARE ITS ROW OR COLUMN, IT TURNS AND LOOSES AN ARROW.', 'A SHIELD STOPS ITS ARROWS. IT OFTEN DROPS ARROWS OF ITS OWN.'],
  spid: ['A LEAPING SPIDER THAT NEVER LANDS WHERE YOU EXPECT.', 'HIT IT AS IT LANDS, WHILE IT CROUCHES FOR THE NEXT LEAP.'],
  bat: ['FLUTTERS IN LOOSE CURVES AND RESTS NOW AND THEN.', 'FRAIL. A THROWN WINGSTONE DOWNS IT AT ONCE.'],
  seed: ['SPINS ON THE WIND. BLADES GLANCE OFF WHILE IT WHIRLS.', 'ONLY HURT WHILE IT RESTS ON THE GROUND.'],
  lurk: ['BURROWS UNDER SAND AND BURSTS UP NEAR YOU.', 'HARMLESS WHILE THE MOUND RISES. WAIT, THEN STRIKE.'],
  sleep: ['A CARVED GUARDIAN THAT WAKES WHEN DISTURBED.', 'SLOW TO WAKE AND CANNOT BE KNOCKED BACK. KEEP HITTING.'],
  peek: ['RISES FROM THE WATER, SPITS FIRE, THEN SINKS AGAIN.', 'ONLY HURT WHILE SURFACED. ARROWS REACH IT FROM THE SHORE.'],
  snake: ['WANDERS SLOWLY, THEN CHARGES WHEN YOU SHARE ITS ROW OR COLUMN.', 'STAY OFF ITS LINE. ONE OR TWO HITS END IT.'],
  blob: ['A HOPPING JELLY. STRONG ONES SPLIT IN TWO WHEN STRUCK DOWN.', 'WEAK TO EVERYTHING. MIND THE MIRELINGS IT LEAVES.'],
  blobs: ['A TINY JELLY SPLIT FROM A MIREBLOB.', 'FAST BUT FRAIL. ONE HIT.'],
  bone: ['A RESTLESS SKELETON WITH A RUSTY BLADE.', 'IT NEVER STOPS COMING. KNOCK IT BACK AND PRESS ON.'],
  kobold: ['HOODED LIZARD FOLK WHO THROW CURVED CRESCENTS.', 'THE CRESCENTS COME BACK. CLOSE IN BETWEEN THROWS.'],
  wraith: ['A GLOWING BAT, FASTER AND FIERCER THAN A FLITTER.', 'FRAIL. A THROWN WINGSTONE DOWNS IT AT ONCE.'],
  wailer: ['DRIFTS THROUGH WALLS TOWARD YOU AND CALLS OTHERS OF ITS KIND.', 'DESTROY IT QUICKLY, BEFORE MORE ARRIVE.'],
  wrap: ['A BANDAGED SHAMBLER. SLOW, BUT IT TAKES A BEATING.', 'FIRE BURNS IT FOR TRIPLE DAMAGE.'],
  bulwark: ['A KNIGHT WHOSE TOWER SHIELD STOPS BLADES AND ARROWS.', 'STRIKE FROM THE SIDE OR BEHIND. BLASTS AND FIRE GET PAST.'],
  gulper: ['A LUMBERING MAW THAT SWALLOWS YOU WHOLE, THEN SPITS YOU OUT.', 'PRESS A AND B QUICKLY TO BREAK FREE SOONER.'],
  hexmage: ['BLINKS INTO LINE WITH YOU, FIRES A BOLT, THEN VANISHES.', 'STRIKE IN THE MOMENT IT APPEARS, BEFORE IT CASTS.'],
  grasp: ['A HAND FROM THE WALL. ITS GRIP DRAGS YOU BACK TO THE ENTRANCE.', 'KEEP CLEAR OF THE WALLS. HIT IT AS IT REACHES.'],
  cinder: ['A HOPPING COAL IMP, OFTEN CALLED UP BY SOMETHING WORSE.', 'STRIKE AS IT LANDS.'],
  slider: ['A SPIKED BLOCK THAT CHARGES ALONG ITS ROW AND COLUMN.', 'CANNOT BE HARMED. TEMPT IT, THEN SLIP PAST AS IT RETURNS.'],
  boing: ['A BOUNCING SPARK BALL. ITS TOUCH JINXES YOUR SWORD FOR A WHILE.', 'CANNOT BE HARMED. KEEP AWAY FROM IT.'],
  rockfall: ['BOULDERS THAT TUMBLE DOWN THE SCREEN, ONE AFTER ANOTHER.', 'CANNOT BE HARMED. WATCH THE TOP EDGE.'],
  gazer: ['A CARVED EYE IN THE FLOOR THAT FIRES AT YOU.', 'CANNOT BE HARMED. A SHIELD BLOCKS ITS SHOTS. KEEP MOVING.'],
  gorgle: ['A CRYSTAL-BACKED ROCK TOAD THAT SPITS FANS OF FIRE.', 'STRIKE ITS BODY BETWEEN VOLLEYS. ITS THROAT GLOWS FIRST.'],
  coilhead: ['AN ARMOURED RINGWORM. ITS HEAD IS SAFE WHILE ANY RING REMAINS.', 'BREAK EVERY RING, THEN THE HEAD. IT SPEEDS UP AS IT SHRINKS.'],
  twin: ['A SHELL THAT CANNOT BE HURT, WITH TWO FIRE-SPITTING HEADS.', 'CUT EACH HEAD LOOSE, THEN STRIKE IT AGAIN AS IT FLIES.'],
  tyrant: ['A GIANT CRAB. ITS SHELL IS HARD WHILE BOTH CLAWS LIVE.', 'BREAK BOTH CLAWS, THEN THE SHELL. THEN IT RUSHES.'],
  devil: ['A WHIRLWIND GUARDED BY ORBITING STONES. ITS WIND PULLS AT YOU.', 'SMASH THE STONES, THEN STRIKE THE FUNNEL.'],
  eyestalk: ['A GREAT EYE ON A STALK. IT OPENS NOW AND THEN TO FIRE.', 'ONLY AN ARROW INTO THE OPEN EYE HURTS IT.'],
  storm: ['A STORM BIRD THAT CIRCLES INSIDE A RING OF FEATHERS.', 'CUT DOWN THE FEATHERS. THEN IT SWOOPS: DODGE, THEN STRIKE.'],
  warden: ['A TOWERING KNIGHT WITH A FRONT SHIELD. IT CALLS CINDERLINGS.', 'STRIKE FROM THE SIDE OR BEHIND. BLASTS GET PAST.'],
  gast: ['UNSEEN UNLESS STRUCK. BLADE BLOWS WEAR IT DOWN UNTIL IT REELS.', 'WHILE IT REELS, ONLY A GLASS ARROW ENDS IT.'],
};
L.ITEMS = ['sword', 'shield', 'boom', 'bombs', 'bow', 'arrows', 'candle', 'wand', 'horn', 'bait', 'tonic', 'letter', 'raft', 'ladder', 'bracer', 'ring',
  'mkey', 'lens', 'feather', 'grapple', 'boots', 'glove', 'fins', 'lantern', 'spin', 'map', 'compass', 'key', 'container', 'shard', 'bombup', 'heart', 'shell', 'wisp'];
L.ITEM_TEXT = {
  sword: ['YOUR BLADE. PRESS A TO STRIKE.', 'FINER BLADES HIT HARDER. SOME WAIT IN CAVES FOR THE STRONG OF HEART.'],
  shield: ['BLOCKS PEBBLES, SPEARS AND ARROWS FROM THE FRONT WHILE YOU WALK.', 'THE SHELLBACK SHIELD ALSO STOPS FIERCER SHOTS.'],
  boom: ['A THROWN STONE THAT CURVES BACK TO YOU.', 'STUNS MOST FOES, DOWNS FRAIL FLIERS AND FETCHES PICKUPS.'],
  bombs: ['BLAST PODS. SET ONE DOWN AND STAND BACK.', 'CRACKS TIRED ROCK WALLS AND HURTS EVERYTHING NEARBY.'],
  bow: ['FIRES ARROWS STRAIGHT AHEAD. EACH SHOT USES ONE ARROW.', 'REACHES FOES ACROSS WATER. KEEP A STOCK OF ARROWS.'],
  arrows: ['ARROWS FOR THE BOW. CARRY UP TO 30, EVEN WITHOUT A BOW.', 'THORNBOWS DROP THEM AND SHOPS SELL BUNDLES. GLASS ONES HIT TWICE AS HARD.'],
  candle: ['THROWS A FLAME THAT BURNS BUSHES AND FOES.', 'THE EMBER LAMP WORKS ONCE PER SCREEN. THE SUN LAMP AS OFTEN AS YOU LIKE.'],
  wand: ['CASTS A BOLT OF TIDE MAGIC STRAIGHT AHEAD.', 'A GOOD REACH FOR FOES YOU WOULD RATHER NOT TOUCH.'],
  horn: ['ITS CALL ECHOES ACROSS THE ISLES.', 'OPENS HIDDEN WAYS WHERE STONES LISTEN, AND CARRIES YOU TO VAULTS YOU HAVE FINISHED.'],
  bait: ['A SWEET HONEYCOMB. SET IT DOWN TO LURE HUNGRY THINGS.', 'SOME GUARDS LEAVE THEIR POSTS FOR IT.'],
  tonic: ['RESTORES EVERY HEART. HOLDS UP TO TWO DOSES.', 'HEALERS SELL IT ONLY TO THOSE WHO BRING A SEALED LETTER.'],
  letter: ['A NOTE SEALED WITH A GULL FEATHER.', 'SHOW IT TO A HEALER AND THEY WILL SELL YOU THEIR TONICS.'],
  raft: ['A SMALL REED RAFT.', 'WALK OFF A DOCK TO SAIL ACROSS TO THE FAR SHORE.'],
  ladder: ['A ROLL OF ROPE LADDER.', 'SPANS A SINGLE TILE OF WATER OR A GAP.'],
  bracer: ['A BRACER OF BEAR HIDE THAT LENDS GREAT STRENGTH.', 'PUSH THE HEAVY BOULDERS THAT BLOCK SOME PATHS.'],
  ring: ['A RING FROM THE SEA FLOOR.', 'HALVES THE HARM YOU TAKE. THE DEEP RING HALVES IT AGAIN.'],
  mkey: ['A HEAVY KEY THAT FITS EVERY LOCK.', 'OPENS EVERY LOCKED DOOR IN EVERY VAULT, AS OFTEN AS YOU LIKE.'],
  lens: ['A LENS THAT SEES WHAT THINGS ARE. AIM AND PRESS C.', 'ITS BEAM RECORDS THE FIRST FOE OR ITEM IT TOUCHES IN THESE NOTES.'],
  feather: ['A FEATHER THAT REMEMBERS FLYING. PRESS ITS KEY TO HOP.', 'CLEARS ONE TILE OF WATER OR A GAP. SHOTS PASS UNDER YOU IN THE AIR.'],
  grapple: ['A CLAW ON A LONG CHAIN. IT FLIES SIX TILES.', 'BITES INTO POSTS AND REELS YOU OVER GAPS. STUNS SMALL FOES AND FETCHES PICKUPS.'],
  boots: ['BOOTS THAT WANT TO RUN. HOLD THEIR KEY, THEN LET THEM GO.', 'A FULL RUN CRACKS TIRED ROCK AND BOWLS OVER FOES. LET GO TO STOP.'],
  glove: ['GLOVES WITH A FIRM GRIP. PRESS A BY A POT, ROCK OR BUSH TO LIFT IT.', 'PRESS A AGAIN TO THROW. TITAN GLOVES LIFT EVEN THE GREAT BOULDERS.'],
  fins: ['FINS SEWN FROM SEAL HIDE.', 'SWIM THROUGH DEEP WATER OUTDOORS. YOU CANNOT FIGHT WHILE SWIMMING.'],
  lantern: ['A LANTERN THAT NO STORM PUTS OUT.', 'KEEPS DARK VAULT ROOMS LIT. WITHOUT IT, A FLAME LIGHTS ONE ROOM.'],
  spin: ['AN OLD SWORD FORM, TAUGHT BY A SWORDMASTER.', 'HOLD THE SWORD BUTTON UNTIL THE BLADE GLOWS, THEN LET GO TO STRIKE ALL AROUND YOU.'],
  map: ['A CHART OF ONE VAULT.', 'SHOWS EVERY ROOM OF THE VAULT WHERE IT WAS FOUND.'],
  compass: ['A STONE THAT LEANS TOWARD DANGER.', "MARKS THE ROOM OF THE VAULT'S GUARDIAN ON THE MAP."],
  key: ['A PLAIN IRON KEY.', 'OPENS ONE LOCKED DOOR IN THE VAULT WHERE IT WAS FOUND.'],
  container: ['A STONE THAT BEATS LIKE A HEART.', 'ADDS ONE HEART TO YOUR LIFE FOR GOOD.'],
  shard: ['A PIECE OF THE TIDESTONE.', 'EACH VAULT GUARDIAN KEEPS ONE. GATHER THEM ALL.'],
  bombup: ['A ROOMIER SATCHEL.', 'HOLDS FOUR MORE BLAST PODS.'],
  heart: ['A SMALL HEART LEFT BEHIND BY BEATEN FOES.', 'RESTORES ONE HEART.'],
  shell: ['THE CURRENCY OF THE ISLES.', 'SHOPS, GAMBLERS AND YOUR BOW ALL WANT THEM.'],
  wisp: ['A WANDERING LIGHT. ITS TOUCH MENDS EIGHT HEARTS AND EVERY AILMENT.', 'AN EMPTY BOTTLE CAN CATCH ONE FOR A HARD MOMENT.'],
};
const NAMES = { key: 'VAULT KEY', heart: 'HEART', shell: 'SHELLS', wisp: 'WISP', bombs: 'BLAST PODS' };
L.itemName = (id) => NAMES[id] || IT.name(id);
L.beastName = (t) => (HH.ENEMIES[t] ? HH.ENEMIES[t].name : t).toUpperCase();

const book = () => { const s = Gm.s; if (!s.book) s.book = { e: {}, i: {} }; return s.book; };
L.knows = (tab, id) => !!(Gm.s && Gm.s.book && Gm.s.book[tab] && Gm.s.book[tab][id]);
// the book key for a pickup, or null for things that are not items (gamble piles, hints)
const GOOD_KEY = { bombs4: 'bombs', satchel: 'bombs', tonic1: 'tonic', tonic2: 'tonic', shell5: 'shell', bomb: 'bombs', arrows10: 'arrows' };
function itemKey(pk) {
  if (pk.gamble || pk.hint) return null;
  const id = pk.vaultItem || pk.item || pk.kind;
  if (!id) return null;
  if (GOOD_KEY[id]) return GOOD_KEY[id];
  const base = IT.split(id)[0];
  return L.ITEM_TEXT[base] ? base : (L.ITEM_TEXT[id] ? id : null);
}
// record silently (pickups) or with a note (scans); returns true when new
L.record = function (tab, id) {
  const b = book(); if (b[tab][id]) return false; b[tab][id] = 1;
  // the completionist's goal: one note when every page this quest holds is filled
  const s = Gm.s;
  if (s.items.lens && !s.flags.notesDone && L.percent() >= 100) { s.flags.notesDone = 1; Gm.after(90, () => Gm.say('YOUR FIELD NOTES ARE COMPLETE! EVERY BEAST AND ITEM OF THESE ISLES IS RECORDED.', { wait: false, hold: 200 })); HH.sfx && HH.sfx('secret'); }
  return true;
};

// ---------- what this quest holds (the pages that count toward 100%) ----------
// Beasts: every overworld screen's enemies and every vault room's enemies, traps and guardian,
// plus what they bring with them. Items: every item a cave or vault gives or sells, plus the
// pickups every quest has. Pages for things this quest does not hold are left out of the book.
const SUMMONS = { warden: ['cinder'] };
const ALWAYS = ['sword', 'shield', 'heart', 'shell', 'wisp', 'key', 'map', 'compass', 'container', 'shard', 'lens'];
let avail = null, availQ = null;
L.available = function () {
  const Q = Gm.Q;
  if (avail && availQ === Q) return avail;
  const E = HH.ENEMIES, beasts = new Set(), items = new Set(ALWAYS);
  const beast = (t, v) => {
    t = L.PART[t] || t; if (!E[t] || beasts.has(t + '|' + v)) return;
    beasts.add(t); beasts.add(t + '|' + v);
    if (t === 'blob' && v === 1) beast('blobs', 0);
    for (const x of SUMMONS[t] || []) beast(x, 0);
  };
  const walk = (o) => {
    if (typeof o === 'string') { const k = GOOD_KEY[o] || IT.split(o)[0]; if (L.ITEM_TEXT[k] && (IT.DEF[k] || IT.GOODS[o] || IT.GOODS[k] || k === 'container')) items.add(k); return; }
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o) && typeof o[0] === 'string' && E[o[0]]) beast(o[0], typeof o[1] === 'number' ? o[1] : 0);
    if (!Array.isArray(o) && o.type && E[o.type]) beast(o.type, o.v || 0);
    if (!Array.isArray(o) && typeof o.boss === 'string') { beast(o.boss, 0); beast(o.boss, 1); }
    for (const k in o) walk(o[k]);
  };
  if (Gm.ow) for (let y = 0; y < Gm.ow.rows; y++) for (let x = 0; x < Gm.ow.cols; x++) {
    const sc = Gm.ow.get(x, y);
    if (sc) (sc.enemies || []).forEach((en, i) => beast(HH.archerSwap ? HH.archerSwap(en.type, x, y, i) : en.type, en.v || 0));
  }
  walk(Q && Q.vaults); walk(Q && Q.caves); walk(Q && Q.games);
  for (const id in (Q && Q.wardenSites) || {}) { const W = HH.quests.WARDENS[id]; if (W) beast(W.enemy, Q.harder ? 1 : 0); } // wardens (87_wardens.js)
  for (const ch in (Q && Q.errands) || {}) for (const st of Q.errands[ch].steps) if (st.give) walk(st.give);
  if (items.has('bow')) items.add('arrows');
  avail = { e: L.BEASTS.filter(t => beasts.has(t)), i: L.ITEMS.filter(k => items.has(k)) };
  availQ = Q;
  return avail;
};
L.percent = function () {
  const A = L.available(); let n = 0, k = 0;
  for (const tab of ['e', 'i']) for (const id of A[tab]) { n++; if (L.knows(tab, id)) k++; }
  for (const ch of L.errands()) { n++; if (HH.errands.finished(ch)) k++; } // errands count once done
  return n ? Math.floor(k * 100 / n) : 0;
};
// the errand pages: every chain in this quest, met or not
L.errands = () => HH.errands && Gm.Q && Gm.Q.errands ? Object.keys(Gm.Q.errands) : [];
L.TABS = () => L.errands().length ? ['e', 'i', 'q'] : ['e', 'i'];
const kn = (tab, id) => tab === 'q' ? HH.errands.met(id) : L.knows(tab, id);
// one-time things are always recorded: guardians when beaten (also those beaten in older saves)
L.backfill = function () {
  const s = Gm.s, Q = Gm.Q;
  if (!s || !Q || !Q.vaults) return;
  for (const f in s.flags) {
    const m = /^boss:(\d+):(\d+,\d+)$/.exec(f);
    const v = m && Q.vaults[m[1]], rd = v && v.rooms[m[2]];
    if (rd && rd.boss) L.record('e', L.PART[rd.boss] || rd.boss);
  }
};
const bossDead0 = Gm.onBossDead;
Gm.onBossDead = function (e) {
  if (bossDead0) bossDead0.call(this, e);
  if (Gm.s) L.record('e', L.PART[e.type] || e.type);
};
const afterLoad0 = Gm.afterLoad;
Gm.afterLoad = function (save) { if (afterLoad0) afterLoad0.call(this, save); L.backfill(); };

// key items are recorded when picked up
const give0 = IT.give;
IT.give = function (id) {
  const r = give0.call(this, id);
  const s = Gm.s;
  if (s) {
    const k = GOOD_KEY[id] || IT.split(id)[0];
    if (k !== 'heart' && k !== 'shell' && L.ITEM_TEXT[k]) L.record('i', k);
    // the lens fills in what you already carry
    if (k === 'lens') {
      for (const base in s.items) if (s.items[base] && L.ITEM_TEXT[base]) L.record('i', base);
      if (s.shards) L.record('i', 'shard');
      if (s.maxHp > 48) L.record('i', 'container');
      if (s.arrows > 0) L.record('i', 'arrows');
      L.backfill();
    }
  }
  return r;
};
const collect0 = Gm.collect;
Gm.collect = function (pk) { collect0.call(this, pk); if (pk.kind === 'arrows') L.record('i', 'arrows'); };
const special0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  const s = Gm.s;
  if (s && (pk.vaultItem === 'key' || pk.vaultItem === 'map' || pk.vaultItem === 'compass')) L.record('i', pk.vaultItem);
  if (special0) special0.call(this, pk);
};

// ---------- the scan ----------
class ScanBeam extends HH.Ent {
  constructor(p, dx, dy) { super(p.x + dx * 8, p.y + dy * 8); this.dx = dx; this.dy = dy; this.itemKind = 'scan'; this.drawAbove = true; this.trail = []; }
  box() { return { x: this.x + 2, y: this.y + 2, w: 12, h: 12 }; }
  update() {
    const G = Gm;
    this.t++;
    this.trail.unshift([this.x, this.y]); if (this.trail.length > 4) this.trail.pop();
    this.x += this.dx * 5; this.y += this.dy * 5;
    const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16);
    const ch = G.room.get(tx, ty), tt = ch === null ? null : HH.world.tt(ch);
    if (this.t > 22 || (tt && tt.solid && !tt.water && !tt.pit) || this.x < -8 || this.y < -8 || this.x > 248 || this.y > 168) { this.dead = true; HH.spark && HH.spark(this.x, this.y); return; }
    const b = this.box();
    for (const e of G.ents) {
      if (e.dead || e === this) continue;
      if (e.isEnemy) {
        if (e.hidden || e.spawnT > 0 || (e.type === 'gast' && !e.reel && !(e.seen > 0))) continue;
        if (HH.overlap(b, e.box())) { this.dead = true; scanned('e', L.PART[e.type] || e.type, e); return; }
      } else if (e instanceof HH.Pickup && HH.overlap(b, e.box())) {
        const k = itemKey(e);
        if (k) { this.dead = true; scanned('i', k, e); return; }
      }
    }
  }
  draw(ctx, ox, oy) {
    this.trail.forEach(([x, y], i) => { if (i & 1) HH.gfx.draw(ctx, 'scanbeam', x + 4 + ox, y + 4 + oy, 'teal'); });
    HH.gfx.draw(ctx, 'scanbeam', this.x + 4 + ox, this.y + 4 + oy, (this.t >> 1) & 1 ? 'teal' : 'white');
  }
}
// corner brackets that lock onto whatever was scanned
class ScanMark extends HH.Ent {
  constructor(target) { super(target.x, target.y); this.target = target; this.drawAbove = true; this.itemKind = 'scanmark'; }
  update() {
    this.t++;
    const e = this.target, big = e.w > 16 ? 8 : 0;
    if (!e.dead) { this.x = e.x + big; this.y = e.y + big; }
    if (this.t > 50) this.dead = true;
  }
  draw(ctx, ox, oy) { if (this.t < 40 || (this.t & 2)) HH.gfx.draw(ctx, 'scanmark', this.x + ox, this.y + oy, (this.t >> 2) & 1 ? 'teal' : 'white'); }
}
function scanned(tab, id, target) {
  Gm.spawn(new ScanMark(target));
  const fresh = L.record(tab, id);
  const name = tab === 'e' ? L.beastName(id) : L.itemName(id);
  // the lens also reads what each element does to a beast
  const el = tab === 'e' && HH.elements ? (HH.elements.learn(id), HH.elements.summary(id)) : '';
  Gm.say((fresh ? name + ' IS NOW IN YOUR FIELD NOTES.' : name + ' IS ALREADY IN YOUR NOTES.') + (el ? ' ' + el : ''), { wait: false, hold: fresh || el ? 130 : 70 });
  HH.sfx && HH.sfx(fresh ? 'secret' : 'item');
}
IT.useC = function (p) {
  const s = Gm.s;
  if (!s.items.lens || p.state !== 'walk' || p.swimming) return;
  if (Gm.ents.some(e => e.itemKind === 'scan' && !e.dead)) return;
  const [dx, dy] = HH.DIRS[p.dir];
  Gm.spawn(new ScanBeam(p, dx, dy));
  HH.sfx && HH.sfx('magic');
  p.state = 'busy'; p.timer = 6; p.useT = 6;
};
L.ScanBeam = ScanBeam; L.ScanMark = ScanMark;

// The hermit of a hint cave hands over the lens first, in Expanded mode
L.LENS_GIFT = 'STRANGE THINGS ROAM THESE ISLES. THIS LORE LENS SEES WHAT THEY ARE. TAKE IT.';
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  buy0.call(this, pk);
  if (pk.item === 'lens' && pk.dead) Gm.say('LORE LENS! AIM AND PRESS C TO SCAN. READ YOUR FIELD NOTES FROM THE MENU.', { wait: false, hold: 200 });
};

// ---------- the Field Notes screen ----------
L.WRAP = 21; // characters per line on a page
// the text lines of a page: description, a gap, then the tip under its heading
L.pageLines = function (tab, id) {
  const [desc, tip] = (tab === 'e' ? L.BEAST_TEXT : L.ITEM_TEXT)[id] || ['', ''];
  return wrap(desc, L.WRAP).map(t => ({ text: t, col: 'w' })).concat([''], [{ text: tab === 'e' ? 'HOW TO WIN' : 'USE', col: 'y1' }], wrap(tip, L.WRAP).map(t => ({ text: t, col: 't1' })));
};
const fmtHearts = (d) => { const q = d / 16; return q === 0.25 ? '1/4' : q === 0.5 ? '1/2' : q === 0.75 ? '3/4' : String(q); };
function wrap(text, n) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) out.push(line);
  return out;
}
const fake = (t) => ({ type: t, t: 0, dir: 'down', phase: 'walk', mouth: 0, open: 2, air: 0, snap: 0, spin: 0, reel: 0, e: 0 });
function drawBeast(ctx, t, x, y) {
  const d = HH.ENEMIES[t]; if (!d) return;
  try {
    const name = HH.ENEMY_SPR[t](fake(t));
    const big = !!L.BOSS[t];
    g().draw(ctx, name, big ? x : x + 8, big ? y : y + 8, d.pal[0]);
  } catch (e) { /* a sprite that needs live state: leave the frame empty */ }
}
function drawItem(ctx, id, x, y) {
  if (IT.DEF[id] || IT.GOODS[id]) { IT.drawIcon(ctx, id === 'sword' ? 'sword' + Math.max(1, Gm.s.items.sword || 1) : id, x, y); return; }
  if (id === 'key') { g().draw(ctx, 'key', x, y, 'key'); return; }
  const pk = HH.PICK && HH.PICK[id === 'shell' ? 'shell' : id];
  if (pk) g().draw(ctx, typeof pk.spr === 'function' ? pk.spr(0) : pk.spr, x, y, pk.pal);
}
HH.states.book = {
  enter() {
    this.t = 0; this.tab = L.TABS().includes(this.tab) ? this.tab : 'e'; this.sel = this.sel || {}; this.top = this.top || {}; L.backfill();
    for (const t of L.TABS()) { const n = this.listOf(t).length; if (!(this.sel[t] < n)) this.sel[t] = this.top[t] = 0; }
  },
  listOf(t) { return t === 'q' ? L.errands() : L.available()[t]; },
  list() { return this.listOf(this.tab); },
  update() {
    this.t++;
    const i = HH.input, n = this.list().length, tab = this.tab;
    if ((i.pressed.B || i.pressed.start) && this.t > 4) { HH.setState('menu', 'book'); return; }
    if (i.rep('left') || i.rep('right')) { const T = L.TABS(), k = i.clamp(T.indexOf(tab), i.rep('left') ? -1 : 1, T.length); if (T[k] !== tab) { this.tab = T[k]; HH.sfx && HH.sfx('select'); } return; }
    if (i.rep('down')) this.sel[tab] = i.clamp(this.sel[tab], 1, n);
    if (i.rep('up')) this.sel[tab] = i.clamp(this.sel[tab], -1, n);
    this.sel[tab] = i.step(this.sel[tab], n);
    const ROWS = 12, s = this.sel[tab];
    if (s < this.top[tab]) this.top[tab] = s;
    if (s >= this.top[tab] + ROWS) this.top[tab] = s - ROWS + 1;
  },
  render() {
    { // the modern renderers draw the beast's picture in their own scene (see HD.portrait)
      const id0 = this.list()[this.sel[this.tab]];
      if (HH.hd && this.tab === 'e' && L.knows('e', id0)) HH.hd.portrait = { type: id0, x: 117, y: 39, w: 32, h: 32 };
    }
    Gm.render();
    const ctx = g().ctx, hy = HH.hudH, G = g(), tab = this.tab, list = this.list();
    G.fillRect(ctx, 0, hy, 256, 176, 'k');
    const pct = L.percent();
    G.text(ctx, 'FIELD NOTES', 8, hy + 4, 'y1');
    G.text(ctx, pct + '%', 14 + G.textW('FIELD NOTES'), hy + 4, pct >= 100 ? 'y2' : 'w');
    const known = list.filter(id => tab === 'q' ? HH.errands.finished(id) : L.knows(tab, id)).length;
    G.text(ctx, ({ e: 'BEASTS ', i: 'ITEMS ', q: 'DONE ' })[tab] + known + '/' + list.length, 8, hy + 14, 'g2');
    // completion bar
    G.fillRect(ctx, 112, hy + 16, 140, 3, 'g4'); G.fillRect(ctx, 112, hy + 16, Math.round(140 * pct / 100), 3, pct >= 100 ? 'y2' : 't2');
    { // the tabs, right-aligned
      const T = L.TABS(), NM = { e: 'BEASTS', i: 'ITEMS', q: 'ERRANDS' };
      let tx = 252 - T.reduce((a, t) => a + G.textW(NM[t]), 0) - 8 * (T.length - 1);
      for (const t of T) { G.text(ctx, NM[t], tx, hy + 4, tab === t ? 'w' : 'g3'); if (tab === t) G.fillRect(ctx, tx, hy + 13, G.textW(NM[t]), 1, 't1'); tx += G.textW(NM[t]) + 8; }
    }
    // list
    const ROWS = 12, top = this.top[tab], sel = this.sel[tab];
    for (let r = 0; r < ROWS && top + r < list.length; r++) {
      const id = list[top + r], k = kn(tab, id), y = hy + 26 + r * 11;
      const nm = k ? (tab === 'e' ? L.beastName(id) : tab === 'q' ? Gm.Q.errands[id].who : L.itemName(id)) : '? ? ? ? ?';
      if (top + r === sel) { G.fillRect(ctx, 4, y - 2, 104, 10, 'g4'); if ((this.t >> 3) & 1) G.text(ctx, '>', 5, y, 't1'); }
      G.text(ctx, nm.slice(0, 16), 12, y, k ? (tab === 'e' && L.BOSS[id] ? 'y2' : tab === 'q' && HH.errands.finished(id) ? 't1' : 'w') : 'g3');
    }
    if (top > 0) G.text(ctx, '^', 102, hy + 16, 'g2');
    if (top + ROWS < list.length) G.text(ctx, '~', 102, hy + 26 + ROWS * 11 - 2, 'g2');
    if (HH.input.usingKeys()) G.keyRow(ctx, [[['ESC'], '', 'BACK']], 30, hy + 164); else G.text(ctx, 'B BACK', 8, hy + 164, 'g3');
    // page: name, picture and numbers, then what it is and how to deal with it
    const x0 = 112, id = list[sel], k = kn(tab, id), W = L.WRAP;
    G.fillRect(ctx, x0, hy + 22, 140, 148, 'g4'); G.fillRect(ctx, x0 + 1, hy + 23, 138, 146, 'k');
    G.fillRect(ctx, x0 + 4, hy + 38, 34, 34, 'g4'); G.fillRect(ctx, x0 + 5, hy + 39, 32, 32, 'k');
    if (!k) {
      G.text(ctx, '? ? ? ? ?', x0 + 6, hy + 27, 'g3');
      const msg = tab === 'e' ? 'NOT YET SCANNED. AIM THE LORE LENS AND PRESS C.' : tab === 'q' ? 'NOT YET MET. SOMEONE ON THESE ISLES COULD USE A HAND.' : 'NOT YET FOUND OR SCANNED.';
      wrap(msg, W).forEach((l, j) => G.text(ctx, l, x0 + 6, hy + 78 + j * 10, 'g2'));
      return;
    }
    const name = tab === 'e' ? L.beastName(id) : tab === 'q' ? Gm.Q.errands[id].title : L.itemName(id);
    G.text(ctx, name.slice(0, W), x0 + 6, hy + 27, tab === 'e' && L.BOSS[id] ? 'y2' : 'w');
    if (tab === 'q') {
      // the one who asked, and the reward once it is earned
      const C = Gm.Q.errands[id], cv = Gm.Q.caves[C.steps[0].cave];
      g().draw(ctx, 'hermit' + ((this.t >> 4) & 1), x0 + 13, hy + 47, (cv && cv.pal) || 'npc');
      if (HH.errands.finished(id)) { IT.drawIcon(ctx, C.reward, x0 + 48, hy + 47); G.text(ctx, 'DONE', x0 + 70, hy + 51, 'y1'); }
      let y = hy + 78;
      for (const l of HH.errands.pageLines(id)) { if (l === '') { y += 3; continue; } G.text(ctx, l.text, x0 + 6, y, l.col); y += 9; }
      return;
    }
    if (tab === 'e') { if (HH.hd && HH.hd.drawn && HH.hd.portraitDrawn) ctx.clearRect(x0 + 5, hy + 39, 32, 32); else drawBeast(ctx, id, x0 + 5, hy + 39); } else drawItem(ctx, id, x0 + 13, hy + 47);
    if (tab === 'e') {
      const d = HH.ENEMIES[id];
      const tough = d.trap ? 'UNHARMED' : d.hp[0] >= 99 ? '???' : d.hp[0] === d.hp[1] ? String(d.hp[0]) : d.hp[0] + '-' + d.hp[1];
      const dmg = d.dmg[0] === d.dmg[1] ? fmtHearts(d.dmg[0]) : fmtHearts(d.dmg[0]) + '-' + fmtHearts(d.dmg[1]);
      G.text(ctx, d.warden ? 'WARDEN' : L.BOSS[id] ? 'GUARDIAN' : 'TIER ' + (d.tier || 1), x0 + 44, hy + 38, 'g2');
      G.text(ctx, 'TOUGH ' + tough, x0 + 44, hy + 47, 'g1');
      G.text(ctx, '&', x0 + 44, hy + 56, 'r2'); G.text(ctx, dmg + ' PER HIT', x0 + 52, hy + 56, 'r1');
      if (L.drawBeastExtra) L.drawBeastExtra(ctx, id, x0 + 44, hy + 66); // what the elements do to it (89_elements.js)
    } else if (IT.DEF[id] && IT.DEF[id].tiers.length > 1) {
      G.text(ctx, IT.DEF[id].tiers.length + ' KINDS', x0 + 44, hy + 51, 'g2');
    }
    let y = hy + 78;
    for (const l of L.pageLines(tab, id)) { if (l === '') { y += 3; continue; } G.text(ctx, l.text, x0 + 6, y, l.col); y += 9; }
  },
};

})(globalThis.HH = globalThis.HH || {});
