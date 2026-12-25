// Boot: canvases, input, options, first state, loop.
(function (HH) {
'use strict';

function boot() {
  const q = new URLSearchParams(location.search);
  HH.debug = q.has('debug');
  HH.loadOptions();
  HH.gfx.init();
  HH.input.setup();
  HH.ui.setup();
  HH.applyOptions();
  window.addEventListener('keydown', (e) => { if (e.code === 'Backquote') HH.debug = !HH.debug; });
  // Losing focus (another tab or app, a phone call, the window losing focus) opens the pause menu.
  const away = () => { if (HH.stateName === 'play' && !HH.dialogOpen && !HH.noAutoPause && HH.game && HH.game.canPause && HH.game.canPause()) HH.setState('menu'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
  window.addEventListener('blur', away);
  window.addEventListener('pagehide', away);
  if (q.has('cardtest') && HH.cards && HH.cards.debug) HH.cards.debug(q.get('cardtest')); // the card duel prototype
  else HH.setState('title');
  if (!q.has('manual')) HH.start();
  else HH.render();
  HH.booted = true;
}
if (HH.hasDOM) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}

})(globalThis.HH = globalThis.HH || {});
