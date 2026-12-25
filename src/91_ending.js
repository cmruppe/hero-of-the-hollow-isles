// The ending: after the last vault's guardian falls, the relic is made whole, the credits roll,
// the file records the win and (for the First Quest) opens the Second Quest.
(function (HH) {
'use strict';
const Gm = HH.game;
const g = () => HH.gfx;
const I = () => HH.input;

HH.ENDING_TEXT = [
  'THE NINE SHARDS RING TOGETHER',
  'AND THE TIDESTONE IS WHOLE.',
  '',
  'THE MORROWGAST THINS TO MIST',
  'AND THE SEA WIND COMES HOME.',
  '',
  'THE HOLLOW ISLES WAKE.',
  'BOATS PUSH OUT AT DAWN.',
  'SOMEONE PUTS THE KETTLE ON.',
  '',
  '',
  'HERO OF THE HOLLOW ISLES',
  '',
  'DESIGN, CODE, ART AND MUSIC',
  'MADE FRESH FOR THIS GAME',
  '',
  'ULTRA ORCHESTRA RECORDINGS:',
  'VS CHAMBER ORCHESTRA 2',
  'COMMUNITY EDITION',
  'BY VERSILIAN STUDIOS (CC0)',
  '',
  'THANK YOU FOR PLAYING,',
  '@NAME@.',
  '',
  '',
  '@NEXT@',
];

// Called by the vault code when the final guardian is defeated.
Gm.finishQuest = function () {
  const s = Gm.s;
  s.flags.ending = 1;
  Gm.after(150, () => { Gm.fade(() => HH.setState('ending')); });
};

HH.states.ending = {
  enter() {
    this.t = 0; this.done = false;
    const s = Gm.s;
    s.wins = (s.wins || 0) + 1;
    this.next = s.custom ? 'YOUR CUSTOM QUEST IS COMPLETE.' : s.quest === 1 ? 'THE SECOND QUEST AWAITS.' : 'BOTH QUESTS ARE DONE. WELL SAILED.';
    this.lines = HH.ENDING_TEXT.map(l => l.replace('@NAME@', s.name).replace('@NEXT@', this.next));
    // Record the win. A First Quest file becomes a fresh Second Quest file (name, wins and deaths kept).
    const q2 = !s.custom && s.quest === 1;
    let saved = s;
    if (q2) {
      saved = Gm.newSave(s.name, { quest: 2, sword: 0 });
      saved.deaths = s.deaths || 0; saved.wins = s.wins;
    }
    this.saved = saved;
    if (HH.saves.slot !== null) HH.saves.write(HH.saves.slot, saved);
    HH.music && HH.music('ending');
  },
  update() {
    this.t++;
    const i = I();
    // the credits roll up and stop; any button then returns to the title
    const h = HH.hudH + 176;
    this.end = 200 + 2 * (h + 40 - (h - 24 - this.lines.length * 12)) + 30;
    if (this.t > this.end && (i.pressed.start || i.pressed.A || i.pressed.B)) HH.setState('title');
  },
  render() {
    const ctx = g().ctx, h = HH.hudH + 176;
    g().fillRect(ctx, 0, 0, 256, h, 'k');
    // the whole relic, glowing
    const glow = (this.t >> 3) & 1;
    const ry = Math.max(24, 80 - this.t / 2) | 0;
    if (HH.items && HH.items.drawIcon) for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2 + this.t / 90;
      const rad = Math.max(0, 28 - this.t / 8);
      HH.items.drawIcon(ctx, 'shard', 120 + Math.round(Math.cos(a) * rad), ry + Math.round(Math.sin(a) * rad));
    }
    if (this.t > 220 && glow) g().textC(ctx, '*', 128, ry + 4, 'y1');
    const stopY = h - 24 - this.lines.length * 12;
    const y0 = Math.max(stopY, h + 40 - Math.max(0, this.t - 200) * 0.5);
    this.lines.forEach((l, k) => {
      const y = Math.round(y0 + k * 12);
      if (y > ry + 20 && y < h - 8) g().textC(ctx, l, 128, y, k >= this.lines.length - 1 ? 'y1' : k === 11 ? 't1' : 'w');
    });
    if (this.t > this.end && (this.t >> 5) & 1) g().textC(ctx, 'PRESS START', 128, h - 12, 'g2');
    if (HH.layout.mode !== 'landscape' && g().mctx) g().fillRect(g().mctx, 0, 0, 256, 32, 'k');
  },
};

})(globalThis.HH = globalThis.HH || {});
