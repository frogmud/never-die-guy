// ---------------------------------------------------------------------------
// The bare page: a host like any other (68-host.js). It keeps the title, the
// game's own pause card and all five stages, answers the motion question
// from the browser, and owns what stands around the screen: the fit to the
// window, the touch pad and its four buttons, the two small buttons and the
// line of keys under the screen.
// ---------------------------------------------------------------------------
const screenEl = document.getElementById('screen');

function fit() {
  const stage = document.getElementById('stage');
  const r = stage.getBoundingClientRect();
  let s = Math.min(r.width / W, r.height / H);
  if (s >= 2) s = Math.floor(s * 2) / 2;
  screenEl.style.width = Math.floor(W * s) + 'px';
  screenEl.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', fit);

const motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const game = run(screenEl, {
  calm: motion ? () => motion.matches : null,
  onTouch() { document.body.classList.add('touch'); window.dispatchEvent(new Event('resize')); },
});
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) game.touch();

// The page's own controls, pressed through the seam.
(() => {
  // the pad: one thumb, eight ways
  const pad = document.getElementById('pad');
  let padId = null;
  const padMove = (e) => {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy), dead = r.width * 0.12;
    const left = d > dead && dx < -d * 0.38, right = d > dead && dx > d * 0.38, up = d > dead && dy < -d * 0.38, down = d > dead && dy > d * 0.38;
    game.button('left', left); game.button('right', right); game.button('up', up); game.button('down', down);
    pad.dataset.dir = (up ? 'u' : down ? 'd' : '') + (left ? 'l' : right ? 'r' : '');
  };
  const padEnd = (e) => {
    if (e.pointerId !== padId) return;
    padId = null; pad.dataset.dir = '';
    for (const way of ['left', 'right', 'up', 'down']) game.button(way, false);
  };
  pad.addEventListener('pointerdown', (e) => {
    game.touch(); padId = e.pointerId;
    try { pad.setPointerCapture(e.pointerId); } catch (err) { /* a pointer that is already gone */ }
    Sfx.wake(); padMove(e); e.preventDefault();
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) { padMove(e); e.preventDefault(); } });
  pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);

  for (const b of document.querySelectorAll('[data-k]')) {
    const k = b.dataset.k;
    const up = (e) => { game.button(k, false); b.classList.remove('on'); e.preventDefault(); };
    b.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') game.touch();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* a pointer that is already gone */ }
      game.button(k, true); b.classList.add('on'); e.preventDefault();
    });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  const snd = document.getElementById('snd');
  const label = () => { snd.textContent = Sfx.muted ? 'Sound off' : 'Sound on'; snd.setAttribute('aria-pressed', String(!Sfx.muted)); };
  snd.addEventListener('click', () => { Sfx.wake(); Sfx.setMuted(!Sfx.muted); settingsChanged(); snd.blur(); });
  Sfx.onMuted = label;
  label();
  // the line under the screen names the keys of the layout chosen
  const legend = document.getElementById('legend');
  const kept = G.onSettings;
  const tell = () => {
    const k = LAYOUTS[G.buttons].keys;
    legend.textContent = `Arrows or WASD move. ${k.hit} hit, ${k.jump} jump, ${k.special} special, ${k.dash} dash. Enter pauses, M is sound.`;
  };
  G.onSettings = () => { tell(); if (kept) kept(); };
  tell();
  document.getElementById('pau').addEventListener('click', (e) => { game.button('start', true); game.button('start', false); e.currentTarget.blur(); });
})();
fit();

// For the test run only: step the game by hand and let the stand-in play.
window.__kc = {
  G, In, STAGES, HEROES, startRun, startStage, game,
  run(n) { for (let i = 0; i < n; i++) { In.poll(); update(); } render(screenEl.getContext('2d')); },
  bot(on) { In.bot = on ? botPlayer : null; },
};
