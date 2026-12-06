// ---------------------------------------------------------------------------
// The seam: the one way a page runs the game. A host hands over a canvas and
// says what it means to own; the game binds its keys and its loop to that
// canvas, tells the host where it is, and does what the host asks. The bare
// page is a host like any other (70-main.js), so there is one road. The
// handheld file has a main file of its own and none of this.
//
// What a host may say, every part of it optional:
//   title: false     start at ready, with no title, and never show one
//   menu: false      the pause is the host's: Start asks for the pause with no
//                    card of the game's own, and the host closes it
//   lastStage: n     the last stage of a run, counted from 0 (the skyway is 0)
//   on(state, more)  told at each move between 'title', 'ready', 'street',
//                    'pause' and 'receipt', and when the lead chosen changes.
//                    `more` is { lead }, and at a receipt the receipt's figures
//   sound()          the host's answer to "is the sound on?", asked every frame
//   calm()           and to "is motion reduced?"
//   pad()            and to "is the controller the game's?", asked each time the
//                    buttons are read: no while a menu of the host's own has it
//   onTouch()        told once, when a finger first touches the screen
// The README has the whole of it, with what the handle gives back.
// ---------------------------------------------------------------------------
// Where the game is, as a host is told it.
function hostState() {
  if (G.bare || (G.paused && G.mode === 'play')) return 'pause';
  // the slots and the practice list are the handheld file's, and no host has them: they read as the screens they stand between
  if (G.mode === 'slots' || G.mode === 'name' || G.mode === 'board') return 'title';
  return G.mode === 'title' ? 'title' : G.mode === 'ready' || G.mode === 'list' ? 'ready' : G.mode === 'end' || G.mode === 'over' ? 'receipt' : 'street';
}
// The receipt's figures: what the settlement shows, and whether the run was cleared or lost.
function receipt() {
  return {
    lead: G.lead, name: HEROES[G.lead].name, cleared: G.mode === 'end', stage: G.stage,
    bills: G.bills, knockouts: G.kos, frames: G.frames, time: mmss(G.frames), continues: G.continues,
  };
}

function run(screen, host = {}) {
  screen.width = W; screen.height = H;
  const cx = screen.getContext('2d');
  cx.imageSmoothingEnabled = false;
  G.title = host.title !== false;
  G.cards = host.menu !== false;
  G.last = clamp(Number.isInteger(host.lastStage) ? host.lastStage : STAGES.length - 1, 0, STAGES.length - 1);
  In.own = host.pad || null;
  if (!G.title) toReady();

  // ---- what the host is told ----
  let said = '';
  const tell = () => {
    const state = hostState(), lead = LEADS[G.pick], now = state + ' ' + lead;
    if (now === said) return;
    said = now;
    if (host.on) host.on(state, state === 'receipt' ? receipt() : { lead });
  };
  // ---- what the host is asked ----
  const ask = () => {
    if (host.sound) { const on = !!host.sound(); if (Sfx.muted === on) Sfx.setMuted(!on); }
    if (host.calm) CALM = !!host.calm();
  };
  const touched = () => { if (!G.touch) { G.touch = true; if (host.onTouch) host.onTouch(); } };

  // ---- the keys, and a touch on the screen ----
  const offs = [];
  const listen = (target, name, fn, opts) => { target.addEventListener(name, fn, opts); offs.push(() => target.removeEventListener(name, fn, opts)); };
  // A key that is somebody else's: anything typed into a field, and Enter or Space on a link or a button that has the focus.
  const theirs = (e) => {
    const t = e.target;
    if (!t || t === screen || !t.closest) return false;
    if (t.closest('input, select, textarea, [contenteditable]')) return true;
    return (e.code === 'Enter' || e.code === 'Space') && !!t.closest('a[href], button, summary, [role="button"]');
  };
  listen(window, 'keydown', (e) => {
    const k = keyOf(e.code);
    // under the host's pause every key is the host's
    if (!k || G.bare || theirs(e)) return;
    e.preventDefault();
    if (e.repeat) return;
    In.kb[k] = true; In.press(k);
  });
  listen(window, 'keyup', (e) => { const k = keyOf(e.code); if (k) { In.kb[k] = false; if (!G.bare && !theirs(e)) e.preventDefault(); } });
  listen(window, 'blur', () => { In.clear(); });
  // looking away pauses a fight, with the game's own card or, where the pause is the host's, with none
  listen(document, 'visibilitychange', () => {
    if (!document.hidden) return;
    In.clear();
    if (G.cards) { if (G.mode === 'play' && !G.paused) setPause(true); } else if (hostState() === 'street') hold(true);
    tell();
  });
  for (const ev of ['pointerup', 'touchend', 'click']) listen(window, ev, () => Sfx.wake(), true);
  listen(screen, 'pointerdown', (e) => {
    if (G.bare) return;
    if (e.pointerType !== 'mouse') touched();
    const r = screen.getBoundingClientRect();
    G.tap = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
    if (G.mode !== 'play' && G.mode !== 'clear') In.press('a'); else Sfx.wake();
    e.preventDefault();
  });

  // ---- the loop: sixty steps a second, however fast the screen draws ----
  const STEP = 1000 / 60;
  let last = null, acc = 0, raf = 0, stopped = false;
  function frame(now) {
    if (stopped) return;
    ask();
    // Turbo is the same steps, more of them to the second.
    acc += Math.min(100, now - (last === null ? now : last)) * RATES[G.speed]; last = now;
    let n = 0;
    while (acc >= STEP && n < 5) { In.poll(); update(); acc -= STEP; n++; tell(); }
    // A screen too slow for five steps a frame plays slower, and owes nothing: what
    // the cap left is dropped, so a frame rate that recovers is not run fast to catch up.
    if (acc >= STEP) acc = 0;
    render(cx);
    raf = window.requestAnimationFrame(frame);
  }
  ask(); tell();
  raf = window.requestAnimationFrame(frame);

  // ---- what the host may ask ----
  return {
    // where the game is, the lead chosen, and the figures of the run that last ended or is under way
    state: hostState, lead: () => LEADS[G.pick], receipt,
    // whether motion is reduced, as the host last answered (or as the system says, where no host is asked)
    calm: () => CALM,
    // a pause with no card of the game's own, and its close
    pause() { hold(true); tell(); },
    resume() { hold(false); tell(); },
    // back to ready from anywhere, with the lead still chosen. A run under way is dropped
    ready() { hold(false); setPause(false); G.stop = 0; G.shake = 0; G.go = 0; tune(null); toReady(); tell(); },
    // choose a lead, before a run: true if it was chosen
    choose(lead) {
      const i = LEADS.indexOf(lead);
      if (i < 0 || (G.mode !== 'ready' && G.mode !== 'title')) return false;
      G.pick = i; tell();
      return true;
    },
    // a button of the host's own, down or up, by the game's name for it: left, right, up, down, a, b, s, d, start
    // going down it is a press, even if it is up again before the buttons are next read
    button(name, down) {
      if (!NAMES.includes(name)) return;
      if (down && !In.tp[name]) In.press(name);
      In.tp[name] = !!down;
    },
    // the host's own controls were touched: the words on the screen name a thumb's
    touch: touched,
    // the four settings, read and set. What is set is kept, as a change in the game's own Settings is
    settings: settingsOut,
    set(o) {
      const was = G.buttons;
      settingsIn(o);
      if (!G.gore) wipePaint();
      if (G.buttons !== was) In.clear();
      settingsChanged();
    },
    // for a host's own test run and its pictures: the stand-in takes the buttons, or gives them back
    standIn(on) { In.bot = on ? botPlayer : null; },
    // leave: the loop ends and nothing of the page is listened to any more
    stop() { stopped = true; window.cancelAnimationFrame(raf); for (const off of offs) off(); In.clear(); In.own = null; In.bot = null; tune(null); },
  };
}
