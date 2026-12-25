// Tunes on the horn (H1, see PLAN_ROADMAP.md). The horn plays one of four tunes, each its own short
// melody in every sound mode (40_audio.js: tune_home, tune_rain, tune_wake, tune_calm):
//  - Homeward: comes with the horn; the old call (reveals the stone-circle vault, warps between
//    finished vaults).
//  - Rain: calls this region's storm now. Calm: ends it. Waking: wakes sleeping statues.
// The others are learned from people and stone tablets (s.flags 'tune:<k>'). Holding B on the horn,
// or A on it in the pause menu, chooses the tune (the horn is a rack, like the bow's arrows: 94_elements_ui.js).
// Playing stops the world while the tune sounds (any button after a moment cuts it short), then the
// tune does its work.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, EL = HH.elements, G = HH.gfx;
if (!EL || !EL.RACKS) return;
const TN = HH.tunes = {};
const I = () => HH.input;

TN.LIST = ['home', 'rain', 'wake', 'calm'];
TN.NAME = { home: 'HOMEWARD', rain: 'RAIN', wake: 'WAKING', calm: 'CALM' };
TN.WHAT = { home: 'WARPS TO A FINISHED VAULT', rain: "CALLS THIS REGION'S STORM", wake: 'WAKES SLEEPING STATUES', calm: 'ENDS A STORM HERE' };
TN.SHORT = { home: 'WARPS TO A VAULT', rain: 'CALLS A STORM', wake: 'WAKES STATUES', calm: 'ENDS A STORM' }; // the ring's line
TN.PAL = { home: 'tune_home', rain: 'tune_rain', wake: 'tune_wake', calm: 'tune_calm' };
TN.COL = { home: 'y2', rain: 'b1', wake: 'l1', calm: 'p1' };
Object.assign(G.PAL, {
  tune_home: ['', 'o2', 'y2', 'y1'], tune_rain: ['', 'b3', 'b2', 'b1'],
  tune_wake: ['', 'l3', 'l2', 'l1'], tune_calm: ['', 'p3', 'p2', 'p1'],
});

TN.knows = (k) => !!Gm.s && IT.owned('horn') && (k === 'home' || !!Gm.s.flags['tune:' + k]);
TN.known = () => TN.LIST.filter(TN.knows);
TN.equipped = () => { const k = Gm.s && Gm.s.tuneSel; return k && TN.knows(k) ? k : 'home'; };
TN.equip = (k) => { if (TN.knows(k)) Gm.s.tuneSel = k; };
TN.learn = function (k, quiet) {
  const s = Gm.s;
  if (!s || s.flags['tune:' + k]) return false;
  s.flags['tune:' + k] = 1;
  if (!quiet && Gm.say) {
    const how = IT.owned('horn') ? (I().usingKeys() ? 'HOLD ' + I().keysFor('B') : 'HOLD B') + ' ON THE HORN TO CHOOSE IT.' : 'A HORN WOULD CARRY IT.';
    Gm.say('YOU LEARNED THE TUNE ' + TN.NAME[k] + ': IT ' + TN.WHAT[k] + '. ' + how, { wait: true });
  }
  return true;
};

// the horn's rack of tunes (only once there is more than Homeward to choose from)
EL.RACKS.horn = {
  has: () => IT.owned('horn') && TN.known().length > 1,
  types: () => TN.LIST, count: (k) => (TN.knows(k) ? 1 : 0), max: () => 1,
  equipped: TN.equipped, equip: TN.equip, usable: TN.knows,
  icon: (k) => ['i_tune', TN.knows(k) ? TN.PAL[k] : 'gray'],
  name: (k) => TN.NAME[k], sub: (k) => (TN.knows(k) ? TN.NAME[k] : 'NOT YET LEARNED'),
  col: (k) => (TN.knows(k) ? TN.COL[k] : 'g3'), note: (k) => (TN.knows(k) ? TN.SHORT[k] : ''),
  noCount: true, notYet: true, what: 'TUNES', one: 'TUNE',
};

// ---------- Modern and Ultra: the painted note ----------
const IC = HH.hdicons;
if (IC && IC.PAINT) {
  const css = (c, a) => a === undefined ? `rgb(${c.map(Math.round).join(',')})` : `rgba(${c.map(Math.round).join(',')},${a})`;
  IC.PAINT.i_tune = function (g2, c) {
    g2.lineCap = 'round'; g2.lineJoin = 'round';
    // the beam and stems, dark under light
    const frame = () => { g2.beginPath(); g2.moveTo(6.6, 12); g2.lineTo(6.6, 3.2); g2.lineTo(13.4, 1.6); g2.lineTo(13.4, 10.8); };
    frame(); g2.strokeStyle = css(c.d); g2.lineWidth = 2.6; g2.stroke();
    frame(); g2.strokeStyle = css(c.m); g2.lineWidth = 1.3; g2.stroke();
    g2.beginPath(); g2.moveTo(6.6, 3.4); g2.lineTo(13.4, 1.8); g2.strokeStyle = css(c.l); g2.lineWidth = 1.2; g2.stroke();
    for (const [x, y] of [[4.6, 12.4], [11.4, 11.2]]) {
      g2.beginPath(); g2.ellipse(x, y, 2.9, 2.1, -0.35, 0, Math.PI * 2);
      const gr = g2.createRadialGradient(x - 1, y - 1, 0.2, x, y, 3); gr.addColorStop(0, css(c.l)); gr.addColorStop(1, css(c.m));
      g2.fillStyle = gr; g2.fill(); g2.lineWidth = 0.8; g2.strokeStyle = css(c.d); g2.stroke();
    }
  };
}

// ---------- learning a tune from a ruin's hall ----------
for (const k of TN.LIST) IT.GOODS['tune:' + k] = { name: TN.NAME[k] + ' TUNE', icon: ['i_tune', TN.PAL[k]] };
const give0 = IT.give;
IT.give = function (id) {
  if (typeof id === 'string' && id.startsWith('tune:')) { TN.learn(id.slice(5), true); return IT.GOODS[id].name; }
  return give0.apply(this, arguments);
};
TN.tell = function (k) {
  const how = IT.owned('horn') ? (I().usingKeys() ? 'HOLD ' + I().keysFor('B') : 'HOLD B') + ' ON THE HORN TO CHOOSE IT.' : 'A HORN WOULD CARRY IT.';
  Gm.say('NOTES ARE CARVED HERE. YOU LEARNED THE TUNE ' + TN.NAME[k] + ': IT ' + TN.WHAT[k] + '. ' + how, { wait: true });
};
const cs0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  const it = pk && pk.vaultItem;
  cs0.apply(this, arguments);
  if (typeof it === 'string' && it.startsWith('tune:')) TN.tell(it.slice(5));
};

// ---------- where watchers can stand (H1) ----------
// A screen for a watcher cave: joined to the start, empty, its top closed, nothing under it, and with the
// mouth stamped (woken: the watchers aside) every way off the screen still reached from before the mouth.
// '' when it fits, or what is wrong.
TN.siteOpen = function (Q, at) {
  const fa = Q.featuresAt;
  Q.featuresAt = (x, y) => (x === at[0] && y === at[1] ? [{ cave: '_watch', hidden: 'wake' }] : fa(x, y));
  let s;
  try { s = HH.ow.buildScreen(Q, at[0], at[1]); } finally { Q.featuresAt = fa; }
  if (s.info.town) return 'a town';
  if (s.info.wakeCramped) return 'no room for the mouth';
  const door = s.info.doors.find(d => d.hidden === 'wake');
  if (!door) return 'no door';
  const awake = new Set(door.watchers.map(([x, y]) => x + ',' + y));
  const walk = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 11 && (!HH.world.tt(s.rows[y][x]).solid || awake.has(x + ',' + y)) && !(y === door.watchers[0][1] && (x === door.x - 1 || x === door.x + 2));
  const seen = new Set(), q = [[door.x, door.y + 1], [door.x + 1, door.y + 1]];
  while (q.length) { const [x, y] = q.pop(), k = x + ',' + y; if (seen.has(k) || !walk(x, y)) continue; seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  for (const [d, o] of Object.entries(s.info.openings)) {
    const cells = []; for (let i = o.a; i <= o.b; i++) cells.push(d === 'up' ? [i, 0] : d === 'down' ? [i, 10] : d === 'left' ? [0, i] : [15, i]);
    if (!o.gate && !cells.some(([x, y]) => seen.has(x + ',' + y))) return 'the way ' + d + ' cut off';
  }
  return '';
};
TN.sites = function (Q) {
  const OW = HH.ow, M = Q.macro || (Q.macro = OW.parseMacro(Q.macroText)), key = (x, y) => x + ',' + y;
  const reach = new Set([key(Q.start.sx, Q.start.sy)]), st = [[Q.start.sx, Q.start.sy]];
  while (st.length) {
    const [x, y] = st.pop();
    for (const d of HH.DIR_LIST) {
      const e = OW.edge(M, x, y, d);
      if (e === null || e === '#') continue;
      const [dx, dy] = HH.DIRS[d], k = key(x + dx, y + dy);
      if (!reach.has(k)) { reach.add(k); st.push([x + dx, y + dy]); }
    }
  }
  const out = [];
  for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) {
    const up = OW.edge(M, x, y, 'up');
    if (!reach.has(key(x, y)) || Q.featuresAt(x, y).length || (x === Q.start.sx && y === Q.start.sy) || (up !== null && up !== '#') || (Q.under && Q.under[key(x, y)])) continue;
    out.push([x, y]);
  }
  return out;
};
// Custom Quest: three watcher caves on screens of their own (spread out, a region each while one is left),
// from their own rng, with two heart pieces and warden ore (Q.caves watch1..3)
TN.placeWatchers = function (Q, r) {
  const M = Q.macro, cand = r.shuffle(TN.sites(Q)), used = [], regions = new Set();
  const items = ['piece', 'piece', 'ore'], texts = HH.quests.WATCH_TEXT;
  for (let i = 0; i < 3; i++) {
    const far = (c) => !c.bad && used.every(([ux, uy]) => Math.abs(ux - c[0]) + Math.abs(uy - c[1]) >= 4);
    const fits = (c) => { if (c.ok === undefined) c.ok = !TN.siteOpen(Q, c); if (!c.ok) c.bad = true; return c.ok; };
    const at = cand.find(c => far(c) && !regions.has(M.biome[c[1]][c[0]]) && fits(c)) || cand.find(c => far(c) && fits(c));
    if (!at) return false;
    used.push(at); regions.add(M.biome[at[1]][at[0]]);
    Q.caves['watch' + (i + 1)] = { at: [at[0], at[1]], type: 'gift', hidden: 'wake', item: items[i], text: texts[i], watch: true };
  }
  return true;
};

// ---------- playing ----------
TN.secs = (k) => { const s = HH.audio && HH.audio.songs['tune_' + k]; return s ? HH.audio.steps(s.p1) * 60 / s.bpm / s.div : 3; };
TN.SKIP = 30; // frames before a button cuts the tune short
// what each tune does once it has sounded
const tell = (t) => Gm.say && Gm.say(t, { wait: false, hold: 130 });
const sky = () => (Gm.area === 'ow' && Gm.room && Gm.room.kind === 'ow' && Gm.room.screen ? Gm.room.screen.biome : null);
TN.DO = {
  home: () => Gm.playHorn && Gm.playHorn(true),
  // Rain: where it rains of itself (graveyard, swamp, lake) the region's storm comes now, and a basin
  // already part full goes on filling from where it is; anywhere else a downpour of its own (89_weather.js)
  rain() {
    const WX = HH.weather, biome = sky();
    if (!WX || !biome) return tell('THE TUNE ECHOES OFF THE STONE. NO SKY HEARS IT HERE.');
    if (WX.rainy(biome)) {
      if (WX.phase(biome) < WX.STORM) return tell('THE STORM IS ALREADY HERE.');
      const BS = HH.basins, L = BS ? BS.level(biome) : 0;
      WX.setPhase(biome, L > 0 ? Math.round(BS.FILL_AT + BS.FILL * L) : 0);
    } else {
      if (WX.called(biome) > 0) return tell('THE RAIN IS ALREADY FALLING.');
      WX.callRain(biome);
    }
    tell('CLOUDS GATHER, AND THE RAIN COMES.');
  },
  // Calm: a storm ends now (a basin keeps the water it has, and drains from there); a called downpour
  // eases off
  calm() {
    const WX = HH.weather, biome = sky(), s = Gm.s;
    if (!WX || !biome) return tell('THE TUNE ECHOES OFF THE STONE. NO SKY HEARS IT HERE.');
    let did = false;
    const c = s.wx && s.wx.call, f = s.frames || 0;
    if (WX.called(biome) > 0 && c.until > f + WX.RAMP) { c.until = f + WX.RAMP; c.at = Math.min(c.at, f - WX.RAMP); did = true; }
    if (WX.BIOME[biome] && WX.phase(biome) < WX.STORM) {
      const BS = HH.basins, L = BS && WX.rainy(biome) ? BS.level(biome) : 0;
      WX.setPhase(biome, WX.STORM + (BS ? Math.round(BS.DRAIN * (1 - L)) : 0));
      did = true;
    }
    tell(did ? 'THE WIND DROPS, AND THE SKY CLEARS.' : 'THE SKY IS ALREADY CALM.');
  },
  // Waking: the watchers before a cave mouth on this screen open their eyes and step aside, one each way
  wake() {
    const ds = Gm.area === 'ow' ? Gm.doors().filter(d => d.watchers && d.watchers.every(([x, y]) => Gm.room.get(x, y) === WATCHER)) : [];
    if (!ds.length) return tell('NOTHING HERE STIRS.');
    const g = Gm.groundCh();
    for (const d of ds) {
      const [[lx, ly], [rx, ry]] = d.watchers;
      for (const [x, y] of d.watchers) { Gm.setTile(x, y, g, true); HH.puff && HH.puff(x * 16 + 8, y * 16 + 8); }
      Gm.setTile(lx - 1, ly, AWAKE, true); Gm.setTile(rx + 1, ry, AWAKE, true);
    }
    HH.sfx && HH.sfx('secret');
    Gm.shake = 12;
    tell('THE WATCHERS WAKE, AND STEP ASIDE.');
  },
};
const WATCHER = '\u2617', AWAKE = '\u2616';
TN.play = function (k) {
  k = k || TN.equipped();
  if (!HH.states.tune) return TN.done(k);
  HH.states.tune.k = k;
  HH.setState('tune');
};
TN.done = function (k) { const f = TN.DO[k]; if (f) f(); };

const horn0 = IT.USE.horn;
IT.USE.horn = function (p, Gx) {
  if (!Gm.s) return horn0.apply(this, arguments);
  p.state = 'busy'; p.timer = 30; p.useT = 30; // the horn raised (it stays raised while the tune plays)
  TN.play();
};
// the old Homeward call (81_secrets.js) runs after its tune: the reveal or the warp at once
const playHorn0 = Gm.playHorn;
Gm.playHorn = function (now) {
  if (!now) return playHorn0.call(this);
  const after0 = Gm.after;
  Gm.after = (frames, fn) => after0.call(Gm, Math.min(frames, 4), fn);
  try { return playHorn0.call(this); } finally { Gm.after = after0; }
};

HH.states.tune = {
  enter() {
    this.t = 0; this.len = Math.round(TN.secs(this.k) * 60); this.song = 'tune_' + this.k;
    const A = HH.audio, L = A && A.levels && A.levels();
    if (L && !L.music && L.sfx) HH.sfx && HH.sfx(this.song); // music off: the tune as a sound
  },
  update() {
    this.t++;
    const i = I(), cut = this.t > TN.SKIP && (i.pressed.A || i.pressed.B || i.pressed.start);
    if (this.t < this.len && !cut) return;
    HH.setState('play');
    TN.done(this.k);
  },
  render() {
    Gm.render();
    const p = Gm.player, ctx = G.ctx;
    if (!p) return;
    // notes rise from the horn's bell and fade, one every half second
    const hy = HH.hudH, bx = p.x + (p.dir === 'left' ? -2 : 14), by = p.y + hy - 2;
    for (let n = 0; n < 4; n++) {
      const age = this.t - n * 30;
      if (age < 0) continue;
      const a = (age % 120) / 120, x = bx + Math.sin((age + n * 17) / 14) * 6 + n * 3, y = by - a * 34;
      ctx.globalAlpha = Math.max(0, Math.min(1, (1 - a) * 1.6));
      G.draw(ctx, 'i_tune', Math.round(x - 8), Math.round(y - 12), TN.PAL[this.k]);
    }
    ctx.globalAlpha = 1;
    const nm = TN.NAME[this.k], w = G.capTextW(nm);
    G.fillRect(ctx, 4, hy + 2, w + 8, 12, 'k');
    G.text(ctx, nm, 8, hy + 4, TN.COL[this.k]);
  },
};

})(globalThis.HH = globalThis.HH || {});
