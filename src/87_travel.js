// Ferries and caravans (T1): Saltmere's ferry at its dock, and caravan carts in Cragwell (a mule) and
// Palmrest (a camel). Talk to the ferryman or a driver and a box asks WHERE TO?, listing the towns
// already walked into, 20 shells for a near trip and 30 for the far one (Saltmere and Palmrest).
// Travel only reaches a town already reached on foot, so the solver needs nothing new.
// The posts' art in all four modes is here: Classic in 3-colour layers, Blocky hand art, Modern and
// Ultra painted. The posts stand in the town layouts (62_towns.js), the folk beside them as walkers.
(function (HH) {
'use strict';
const Gm = HH.game, QS = HH.quests, G = HH.gfx, TA = HH.townArt, TW = HH.towns;
const TR = HH.travel = {};

// ---------- the stops ----------
// screen: where the post stands; at: where the hero arrives (tile, facing down from it)
TR.STOPS = {
  saltmere: { screen: '19,11', at: [12, 7], post: 'FERRY', who: 'FERRYMAN' },
  cragwell: { screen: '18,6', at: [3, 8], post: 'CARAVAN', who: 'DRIVER' },
  palmrest: { screen: '26,0', at: [12, 8], post: 'CARAVAN', who: 'DRIVER' },
};
TR.LIST = ['saltmere', 'cragwell', 'palmrest'];
TR.price = (a, b) => ((a === 'saltmere' && b === 'palmrest') || (a === 'palmrest' && b === 'saltmere') ? 30 : 20);

// ---------- the art: Classic (3 colours a layer) ----------
const P = (n, f, w, h) => G.defPaint(n, f, w, h);
Object.assign(TA.PAL, { ferry: ['', 's5', 's3', 'w'], cart: ['', 's5', 's3', 'w'], mule: ['', 'k', 'g3', 'g2'], camel: ['', 's5', 's2', 's1'], ferrycloth: ['', 'b4', 'b2', 'w'] });
for (const k of ['ferry', 'cart', 'mule', 'camel', 'ferrycloth']) G.PAL['town_' + k] = TA.PAL[k];
// the ferry: a flat barge with a striped awning on two posts (32 x 20, the width of its slip)
P('t_ferry', (p) => {
  p.rect(2, 12, 28, 5, 2); p.rect(2, 12, 28, 1, 3); p.rect(3, 14, 26, 1, 1);  // the hull, its rail and a seam
  p.rect(1, 12, 1, 3, 2); p.rect(30, 12, 1, 3, 2);                             // the square ends
  p.rect(6, 5, 1, 7, 1); p.rect(25, 5, 1, 7, 1);                               // the awning posts
  p.rect(12, 9, 3, 3, 2); p.rect(17, 9, 3, 3, 2); p.rect(12, 9, 3, 1, 3);      // crates aboard
  p.outline(1);
}, 32, 20);
P('t_ferrycloth', (p) => { p.rect(4, 1, 24, 4, 2); for (let x = 4; x < 28; x += 6) p.rect(x, 1, 3, 4, 3); p.outline(1); }, 32, 20);
// a covered cart, facing left, its shafts out to the beast (48 x 28)
P('t_cart', (p) => {
  p.rect(20, 5, 24, 9, 3); p.ell(32, 6, 12, 4, 3);                            // the canvas cover
  for (const x of [25, 32, 39]) p.rect(x, 3, 1, 11, 2);                        // its hoops
  p.rect(17, 14, 30, 5, 2); p.rect(17, 14, 30, 1, 3);                          // the bed
  p.rect(9, 16, 9, 1, 1);                                                      // the shafts
  for (const x of [24, 40]) { p.disc(x, 22, 5, 1); p.disc(x, 22, 3, 2); p.px(x, 22, 3); }
  p.outline(1);
}, 48, 28);
P('t_mule', (p) => {
  p.ell(10, 16, 7, 4, 2); p.rect(3, 10, 4, 7, 2); p.rect(1, 9, 4, 4, 2);     // body, neck, head
  p.rect(1, 6, 1, 3, 2); p.rect(4, 6, 1, 3, 2);                                // ears
  p.rect(5, 19, 2, 6, 2); p.rect(13, 19, 2, 6, 2); p.rect(17, 14, 1, 5, 2);   // legs, tail
  p.rect(5, 14, 9, 1, 3); p.px(2, 10, 1);                                       // the harness, the eye
  p.outline(1);
}, 48, 28);
P('t_camel', (p) => {
  p.ell(11, 15, 7, 4, 2); p.ell(12, 10, 4, 3, 2);                              // body, hump
  p.rect(3, 6, 3, 10, 2); p.rect(0, 5, 6, 3, 2);                               // neck, head
  p.rect(5, 18, 2, 8, 2); p.rect(14, 18, 2, 8, 2); p.rect(18, 13, 1, 4, 2);   // legs, tail
  p.rect(9, 9, 6, 1, 3); p.px(2, 6, 1);                                         // the saddle cloth, the eye
  p.outline(1);
}, 48, 28);

// ---------- Blocky: hand art in 2x2 cells ----------
const B = HH.blocky, A = B && B.ART;
if (A) {
  A.t_ferry = ['................', '................', '................', '...1........1...', '...1........1...',
    '...1..11.11.1...', '1111111111111111', '1222222222222221', '.11111111111111.', '................'];
  A.t_ferrycloth = ['................', '..222222222222..', '..211211211211..', '................', '................',
    '................', '................', '................', '................', '................'];
  A.t_cart = ['........................', '..........222222222.....', '.........22222222222....', '.........22222222222....',
    '.........22222222222....', '.........22222222222....','........1111111111111...', '....11111111111111111...',
    '........1111111111111...', '..........11......11....', '.........1111....1111...', '..........11......11....', '........................', '........................'];
  A.t_mule = ['........................', '........................', '........................', '1.1.....................',
    '111.....................', '1111....................', '.1111111................', '.11111111...............',
    '..1111111...............', '..1...1.................', '..1...1.................', '..1...1.................', '........................', '........................'];
  A.t_camel = ['........................', '........................', '111.....................', '.11.....................',
    '.1...11.................', '.1..1111................', '.11111111...............', '..1111111...............',
    '..1111111...............', '..1....1................', '..1....1................', '..1....1................', '..1....1................', '........................'];
  Object.assign(B.FIXED, { t_ferry: ['brown', 'tan'], t_ferrycloth: ['white', 'blue'], t_cart: ['brown', 'lgray'], t_mule: ['dgray'], t_camel: ['tan'] }); // (a grey cover: white would vanish on a town's white floor)
}

// ---------- Modern and Ultra: painted ----------
const HT = HH.hdtown;
if (HT && HT.paintProps) {
  const paint0 = HT.paintProps;
  let done = false;
  HT.paintProps = function () {
    paint0.apply(this, arguments);
    if (done) return; done = true;
    const PP = HH.hdpaint, grad = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    // the ferry: a plank barge riding low, a blue and white awning, crates and a coiled rope
    PP.add('ht_ferry', 34, 24, 0, 0, (g) => {
      g.scale(34 / 40, 1);
      g.fillStyle = 'rgba(10,30,50,.35)'; g.beginPath(); g.ellipse(20, 21.5, 19, 2.6, 0, 0, 7); g.fill();       // its shadow on the water
      g.fillStyle = '#3a2412'; rr(g, 1.5, 13, 37, 8, 2.5); g.fill();
      g.fillStyle = grad(g, 0, 13.5, 0, 20, [[0, '#a8743e'], [0.5, '#7e5228'], [1, '#55351a']]); rr(g, 2.3, 13.6, 35.4, 6.6, 2); g.fill();
      g.fillStyle = 'rgba(40,22,10,.6)'; for (const y of [16, 18]) g.fillRect(3, y, 34, 0.5);
      g.fillStyle = '#c89a5c'; g.fillRect(2.5, 13.6, 35, 0.9);                                                     // the rail
      g.fillStyle = 'rgba(255,255,255,.55)'; for (const x of [6, 16, 27, 34]) g.fillRect(x, 21.3, 3, 0.5);       // ripples
      g.fillStyle = '#4a2c16'; for (const x of [7.5, 31.5]) g.fillRect(x, 4.5, 1.3, 9.5);                          // posts
      const crate = (x, y, s) => { g.fillStyle = '#6a4424'; g.fillRect(x - 0.4, y - 0.4, s + 0.8, s + 0.8); g.fillStyle = grad(g, x, y, x, y + s, [[0, '#c89a60'], [1, '#8a6038']]); g.fillRect(x, y, s, s); g.strokeStyle = 'rgba(70,40,20,.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s); g.moveTo(x + s, y); g.lineTo(x, y + s); g.stroke(); };
      crate(14, 9.5, 4); crate(19, 10.5, 3.2);
      g.strokeStyle = '#d8c090'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(26, 12.6, 2, 0.9, 0, 0, 7); g.stroke();
      // the awning, drooping a little between its posts
      g.fillStyle = '#1c2a44'; g.beginPath(); g.moveTo(5, 2.4); g.quadraticCurveTo(20, 0.4, 35, 2.4); g.lineTo(35, 6.4); g.quadraticCurveTo(20, 5.2, 5, 6.4); g.closePath(); g.fill();
      g.save(); g.clip();
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f2ede0' : '#3a6ab0'; g.fillRect(5 + i * 5, 0, 5, 8); }
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(5, 2, 30, 1.2);
      g.restore();
      g.strokeStyle = 'rgba(16,24,40,.8)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(5, 2.4); g.quadraticCurveTo(20, 0.4, 35, 2.4); g.lineTo(35, 6.4); g.quadraticCurveTo(20, 5.2, 5, 6.4); g.closePath(); g.stroke();
    });
    // a covered cart with spoked wheels, its beast in the shafts: a grey mule (Cragwell) or a camel (Palmrest)
    const cart = (g, ox) => {
      g.fillStyle = 'rgba(20,14,8,.3)'; g.beginPath(); g.ellipse(ox + 16, 32, 17, 2.6, 0, 0, 7); g.fill();
      g.strokeStyle = '#3a2412'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ox - 8, 21); g.lineTo(ox + 2, 20.5); g.stroke();             // shafts
      g.fillStyle = '#3a2412'; g.fillRect(ox, 16.5, 32, 6.4);
      g.fillStyle = grad(g, 0, 17, 0, 22.4, [[0, '#a8743e'], [1, '#6a4422']]); g.fillRect(ox + 0.6, 17, 30.8, 5.4);
      g.fillStyle = 'rgba(40,22,10,.55)'; for (let x = ox + 4; x < ox + 32; x += 5) g.fillRect(x, 17, 0.5, 5.4);
      // the cover: a canvas arch over hoops
      g.fillStyle = '#5a4a36'; g.beginPath(); g.moveTo(ox + 1.5, 17); g.lineTo(ox + 1.5, 9); g.quadraticCurveTo(ox + 16, -1.5, ox + 30.5, 9); g.lineTo(ox + 30.5, 17); g.closePath(); g.fill();
      g.fillStyle = grad(g, ox, 2, ox + 30, 16, [[0, '#fbf3df'], [0.6, '#e6d8b8'], [1, '#c2b08a']]); g.beginPath(); g.moveTo(ox + 2.3, 17); g.lineTo(ox + 2.3, 9.2); g.quadraticCurveTo(ox + 16, -0.6, ox + 29.7, 9.2); g.lineTo(ox + 29.7, 17); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,96,60,.7)'; g.lineWidth = 0.8; for (const x of [9, 16, 23]) { g.beginPath(); g.moveTo(ox + x, 17); g.lineTo(ox + x, 4.5 - (x === 16 ? 1.2 : 0)); g.stroke(); }
      g.fillStyle = '#3a2a1a'; g.beginPath(); g.ellipse(ox + 2.6, 12.5, 1.3, 3.6, 0, 0, 7); g.fill();          // the open front
      const wheel = (cx, cy, r) => {
        g.fillStyle = '#2a180c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
        g.fillStyle = '#8a5a30'; g.beginPath(); g.arc(cx, cy, r - 1.1, 0, 7); g.fill();
        g.fillStyle = '#2a180c'; g.beginPath(); g.arc(cx, cy, r - 2.1, 0, 7); g.fill();
        g.strokeStyle = '#8a5a30'; g.lineWidth = 0.7; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5)); g.stroke(); }
        g.fillStyle = '#c89a5c'; g.beginPath(); g.arc(cx, cy, 1, 0, 7); g.fill();
      };
      wheel(ox + 7, 26, 5.6); wheel(ox + 25, 26, 5.6);
    };
    const leg = (g, x, y, h, c) => { g.fillStyle = c; g.fillRect(x, y, 1.8, h); g.fillStyle = '#2a2420'; g.fillRect(x - 0.1, y + h - 1, 2, 1); };
    PP.add('ht_cart_mule', 54, 34, 0, 0, (g) => {
      cart(g, 20);
      const ox = 2;
      g.fillStyle = 'rgba(20,14,8,.3)'; g.beginPath(); g.ellipse(ox + 10, 32, 10, 2, 0, 0, 7); g.fill();
      leg(g, ox + 4, 22, 9.5, '#6e6660'); leg(g, ox + 14, 22, 9.5, '#6e6660');
      g.fillStyle = grad(g, 0, 14, 0, 25, [[0, '#a49a90'], [1, '#6a625a']]); g.beginPath(); g.ellipse(ox + 10, 19.5, 8, 5, 0, 0, 7); g.fill();
      leg(g, ox + 6.5, 22.5, 9, '#8a827a'); leg(g, ox + 16, 22.5, 9, '#8a827a');
      g.fillStyle = '#8e857c'; g.beginPath(); g.moveTo(ox + 4, 18); g.lineTo(ox + 1, 11); g.lineTo(ox + 5, 10); g.lineTo(ox + 8, 17); g.fill();   // neck
      g.fillStyle = '#9a9086'; g.beginPath(); g.ellipse(ox + 2, 11.5, 3.2, 2.2, -0.3, 0, 7); g.fill();                                          // head
      g.fillStyle = '#5a524a'; g.beginPath(); g.ellipse(ox - 0.4, 12.6, 1.4, 1.2, 0, 0, 7); g.fill();                                            // muzzle
      g.fillStyle = '#7a7068'; for (const dx of [2.4, 4.4]) { g.beginPath(); g.ellipse(ox + dx, 7.4, 0.8, 2.4, 0.2, 0, 7); g.fill(); }         // ears
      g.fillStyle = '#1a1410'; g.beginPath(); g.arc(ox + 1.8, 10.8, 0.5, 0, 7); g.fill();
      g.strokeStyle = '#7a3a22'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(ox + 5, 15); g.lineTo(ox + 18, 19); g.stroke();                    // harness
      g.strokeStyle = '#4a4038'; g.lineWidth = 1; g.beginPath(); g.moveTo(ox + 17.5, 17); g.quadraticCurveTo(ox + 20, 20, ox + 19, 24); g.stroke(); // tail
    });
    PP.add('ht_cart_camel', 54, 34, 0, 0, (g) => {
      cart(g, 20);
      const ox = 2;
      g.fillStyle = 'rgba(20,14,8,.3)'; g.beginPath(); g.ellipse(ox + 11, 32, 10, 2, 0, 0, 7); g.fill();
      leg(g, ox + 5, 20, 11.5, '#a07c4a'); leg(g, ox + 15, 20, 11.5, '#a07c4a');
      g.fillStyle = grad(g, 0, 9, 0, 23, [[0, '#e0bc80'], [1, '#a8824c']]);
      g.beginPath(); g.ellipse(ox + 11, 18.5, 8, 4.6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(ox + 12, 13.5, 4.4, 4, 0, 0, 7); g.fill();   // body, hump
      leg(g, ox + 7.5, 20.5, 11, '#c49a62'); leg(g, ox + 17, 20.5, 11, '#c49a62');
      g.fillStyle = '#c8a068'; g.beginPath(); g.moveTo(ox + 5, 19); g.quadraticCurveTo(ox + 1, 14, ox + 2.5, 7); g.lineTo(ox + 5.5, 7.5); g.quadraticCurveTo(ox + 5, 13, ox + 8, 17); g.fill(); // neck
      g.fillStyle = '#d0aa70'; g.beginPath(); g.ellipse(ox + 2.6, 6.6, 3.4, 1.9, -0.15, 0, 7); g.fill();                                       // head
      g.fillStyle = '#1a1410'; g.beginPath(); g.arc(ox + 2.6, 5.9, 0.5, 0, 7); g.fill();
      g.fillStyle = '#b8312a'; g.fillRect(ox + 8.5, 15.5, 8, 2.2); g.fillStyle = '#f0c040'; for (let x = ox + 9; x < ox + 16.5; x += 2) g.fillRect(x, 17.4, 1, 1); // the saddle cloth
      g.strokeStyle = '#6a4a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(ox + 18.5, 17); g.quadraticCurveTo(ox + 20.5, 20, ox + 19.5, 23); g.stroke();
    });
  };
}

// ---------- in the towns: the props and their folk ----------
// sizes (tiles) and how each prop is drawn; a ferry rides on water, so it stamps nothing solid
TR.PROPS = {
  ferry: { w: 2, water: true, cl: [['t_ferry', 'ferry'], ['t_ferrycloth', 'ferrycloth']], hd: 'ht_ferry' },
  cart_mule: { w: 3, cl: [['t_mule', 'mule'], ['t_cart', 'cart']], hd: 'ht_cart_mule' },
  cart_camel: { w: 3, cl: [['t_camel', 'camel'], ['t_cart', 'cart']], hd: 'ht_cart_camel' },
};

// ---------- the box: WHERE TO? ----------
const hud = () => (HH.hudH != null ? HH.hudH : HH.layout ? HH.layout.hudH : 64);
TR.rects = function (opts) {
  const y = hud() + 40, h = 34 + opts.length * 14;
  return { box: { x: 24, y, w: 208, h }, opts: opts.map((o, i) => ({ o, x: 40, y: y + 26 + i * 14, w: 176, h: 12 })) };
};
// what one post offers: [{town, price}] for each other town walked into, then NO
TR.offer = function (from) {
  const out = TR.LIST.filter(t => t !== from && TR.visited(t)).map(t => ({ town: t, price: TR.price(from, t) }));
  return out.concat([{ town: null }]);
};
TR.visited = (t) => !!(Gm.s && Gm.s.flags && Gm.s.flags['town:' + t]);
HH.states.travel = {
  enter(a) { this.from = a.from; this.opts = TR.offer(a.from); this.sel = 0; this.t = 0; this.taps = []; },
  update() {
    this.t++;
    const i = HH.input, n = this.opts.length;
    const R = TR.rects(this.opts);
    for (const tp of this.taps) { const r = R.opts.find(r => tp.x >= r.x - 4 && tp.x < r.x + r.w + 4 && tp.y >= r.y - 2 && tp.y < r.y + r.h + 2); if (r) { this.taps.length = 0; return this.choose(r.o); } }
    this.taps.length = 0;
    if (this.t < 4) return;
    if (i.rep('up') || i.nav.prev) this.sel = i.clamp(this.sel, -1, n);
    if (i.rep('down') || i.nav.next) this.sel = i.clamp(this.sel, 1, n);
    if (i.pressed.B || i.pressed.start) this.choose({ town: null });
    else if (i.pressed.A) this.choose(this.opts[this.sel]);
  },
  choose(o) {
    if (HH.sfx) HH.sfx('select');
    HH.setState('play');
    if (o.town) TR.go(this.from, o.town, o.price);
  },
  render() {
    Gm.render();
    const ctx = G.ctx, R = TR.rects(this.opts), b = R.box, S = TR.STOPS[this.from];
    ctx.save(); ctx.globalAlpha = 0.45; G.fillRect(ctx, 0, hud(), 256, 176, 'k'); ctx.restore();
    G.frame(ctx, b.x, b.y, b.w, b.h, 'y1', G.R > 1 ? 'rgb(16,22,38)' : null, 3);
    G.textC(ctx, 'THE ' + S.post + '. WHERE TO?', 128, b.y + 8, 'w');
    R.opts.forEach((r, i) => {
      const on = this.sel === i, o = r.o;
      if (on) G.text(ctx, '}', r.x - 10, r.y + 2, 'y1');
      if (!o.town) { G.text(ctx, 'NO, THANK YOU', r.x, r.y + 2, on ? 'w' : 'g3'); return; }
      const poor = Gm.s.shells < o.price;
      G.text(ctx, QS.TOWNS[o.town].name, r.x, r.y + 2, on ? 'w' : 'g3');
      const pr = o.price + ' SHELLS';
      G.text(ctx, pr, r.x + r.w - G.textW(pr), r.y + 2, poor ? 'r1' : on ? 'y1' : 'g3');
    });
  },
};
if (HH.input && HH.input.NAV_STATES) HH.input.NAV_STATES.add('travel');
// the trip: pay, fade, and stand by the other town's post, facing down
TR.go = function (from, to, price) {
  const s = Gm.s, S = TR.STOPS[to];
  if (!S || !TR.STOPS[from] || Gm.transition || Gm.scroll || Gm.area !== 'ow') return false;
  if (s.shells < price) { if (HH.sfx) HH.sfx('error'); Gm.say('NOT ENOUGH SHELLS.', { wait: false, hold: 60 }); return false; }
  s.shells -= price;
  const [sx, sy] = S.screen.split(',').map(Number), name = QS.TOWNS[to].name;
  Gm.fade(() => {
    const tr = Gm.transition; // (teleport ends any transition: keep this one, to fade back in)
    Gm.teleport(sx, sy, S.at[0] * 16, S.at[1] * 16);
    Gm.transition = tr; Gm.player.dir = 'down';
    for (const e of Gm.ents) if (e.ferry) e.armed = false; // (the hero lands beside the driver: no asking again until they step away)
  }, () => Gm.say('THE ' + TR.STOPS[from].post + ' BRINGS YOU TO ' + name + '.', { wait: false, hold: 90 }));
  return true;
};
// talking to the ferryman or a driver: the box, or (no other town walked into yet) a word on how it works
TR.talk = function (from) {
  const others = TR.LIST.filter(t => t !== from);
  if (!others.some(TR.visited)) { Gm.say('WALK TO ' + QS.TOWNS[others[0]].name + ' OR ' + QS.TOWNS[others[1]].name + ' ONCE, AND AFTER THAT I CAN TAKE YOU THERE. FOR SHELLS.', { wait: false, hold: 170 }); return; }
  HH.setState('travel', { from });
};
// a town is walked into when the hero stands on one of its screens
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.apply(this, arguments);
  const art = room && room.kind === 'ow' && room.screen && room.screen.info && room.screen.info.town;
  if (art && Gm.s && Gm.s.flags) Gm.s.flags['town:' + art.id] = 1;
};

})(globalThis.HH = globalThis.HH || {});
