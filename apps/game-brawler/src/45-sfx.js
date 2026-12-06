// ---------------------------------------------------------------------------
// Sound: square waves, a triangle bass and noise, made in the browser. No
// file is fetched. The tunes are written here as rows of notes.
// ---------------------------------------------------------------------------
const Sfx = (() => {
  let ac = null, master = null, noiseBuf = null, muted = false, hushed = false;
  let song = null, songName = '', step = 0, nextT = 0, timer = 0;

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(n) {
    let i = 1, s = SEMI[n[0]];
    if (n[1] === '#') { s++; i = 2; } else if (n[1] === 'b') { s--; i = 2; }
    const oct = +n.slice(i);
    return 440 * Math.pow(2, (s - 9 + (oct - 4) * 12) / 12);
  }

  function init() {
    if (ac) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; return false; }
    return true;
  }
  // Browsers only let sound start from a press, so every press calls this.
  function wake() {
    if (!init()) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function tone(type, f0, f1, dur, vol, at = 0) {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, cut, at = 0, kind = 'lowpass') {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = kind; f.frequency.value = cut;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  const FX = {
    swing() { noise(0.06, 0.10, 2400, 0, 'highpass'); },
    hit() { noise(0.08, 0.22, 1400); tone('square', 170, 60, 0.08, 0.12); },
    heavy() { noise(0.16, 0.30, 900); tone('square', 120, 38, 0.18, 0.16); },
    hurt() { tone('square', 320, 110, 0.16, 0.14); noise(0.06, 0.14, 1800); },
    ko() { noise(0.26, 0.24, 700); tone('triangle', 220, 45, 0.3, 0.2); },
    // a heavy knockout as the floor below hears it: the heavy blow and the knockout again, an octave
    // down, through half the filter and at under half the level
    echo() { noise(0.3, 0.1, 400); tone('square', 60, 24, 0.24, 0.07); tone('triangle', 110, 28, 0.34, 0.09); },
    // and what the floor below has to say about it: three bangs on a ceiling, a fifth of a second apart
    knocks() { [0, 0.2, 0.4].forEach((at) => { noise(0.08, 0.26, 600, at); tone('square', 150, 70, 0.09, 0.14, at); }); },
    jump() { tone('square', 230, 470, 0.1, 0.08); },
    land() { noise(0.05, 0.14, 500); },
    bill() { tone('square', 1320, 1320, 0.05, 0.07); tone('square', 1760, 1760, 0.08, 0.07, 0.05); },
    chicken() { [660, 880, 1100, 1320].forEach((f, i) => tone('square', f, f, 0.07, 0.09, i * 0.06)); },
    shell() { tone('triangle', 500, 1000, 0.12, 0.16); tone('square', 1500, 1500, 0.05, 0.05, 0.1); },
    special() { tone('sawtooth', 110, 880, 0.28, 0.10); noise(0.2, 0.08, 3000, 0, 'highpass'); },
    slam() { noise(0.4, 0.4, 320); tone('sine', 90, 28, 0.45, 0.5); },
    shot() { noise(0.14, 0.3, 2600); tone('square', 900, 140, 0.14, 0.12); },
    thread() { tone('square', 1500, 520, 0.18, 0.08); noise(0.1, 0.06, 5000, 0, 'highpass'); },
    dome() { tone('sine', 300, 620, 0.3, 0.14); tone('sine', 304, 628, 0.3, 0.1); },
    // Keith Man's knuckles on the inside of the dome: a knock on glass, and for a third the shield as a saw,
    // its teeth and its whine over the dome's own rise
    tink() { tone('sine', 1976, 1976, 0.14, 0.16); tone('square', 3951, 3951, 0.03, 0.05); noise(0.012, 0.06, 5200, 0, 'highpass'); },
    buzz() {
      for (let i = 0; i < 14; i++) { tone('sawtooth', 220, 185, 0.034, 0.17, i * 0.03); if (i % 2 === 0) noise(0.03, 0.07, 3600, i * 0.03, 'highpass'); }
      tone('square', 622, 932, 0.42, 0.05); tone('sine', 300, 620, 0.42, 0.08);
    },
    crack() { noise(0.14, 0.26, 1800); tone('square', 240, 90, 0.1, 0.08); },
    // a Tosser's die on a fist: short, high and dry
    clack() { noise(0.035, 0.3, 3200, 0, 'highpass'); tone('square', 1800, 1100, 0.04, 0.12); },
    // the service lift's bell: one struck note that rings on, with its octave over it for the strike
    bell() { tone('sine', 1319, 1319, 0.6, 0.16); tone('sine', 2637, 2637, 0.22, 0.07); tone('square', 2637, 2637, 0.02, 0.04); },
    warn() { tone('square', 150, 150, 0.09, 0.09); tone('square', 150, 150, 0.09, 0.09, 0.14); },
    go() { tone('square', 990, 990, 0.07, 0.09); tone('square', 990, 990, 0.07, 0.09, 0.16); },
    select() { tone('square', 660, 660, 0.05, 0.08); },
    start() { [440, 660, 880].forEach((f, i) => tone('square', f, f, 0.09, 0.1, i * 0.08)); },
    pause() { tone('square', 440, 440, 0.06, 0.08); tone('square', 330, 330, 0.08, 0.08, 0.07); },
    rise() { tone('square', 200, 700, 0.35, 0.12); },
    tick() { tone('square', 520, 520, 0.05, 0.07); },
    clear() { ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => tone('square', freq(n), freq(n), 0.14, 0.1, i * 0.09)); },
    over() { ['E4', 'D4', 'B3', 'G#3', 'E3'].forEach((n, i) => tone('square', freq(n), freq(n), 0.22, 0.1, i * 0.18)); },
  };

  // Tunes: four or eight bars of sixteen steps. A dot holds or rests.
  const SONGS = {
    a: {
      bpm: 146,
      lead: [
        'A4 . . C5 . . E5 . D5 . C5 . A4 . C5 .', 'A4 . . C5 . . F5 . E5 . C5 . A4 . C5 .',
        'B4 . . D5 . . G5 . F5 . D5 . B4 . D5 .', 'E5 . D5 . B4 . G#4 . B4 . D5 . E5 . . .',
        'E5 . . E5 . D5 C5 . A4 . . . C5 . D5 .', 'F5 . . F5 . E5 C5 . A4 . . . C5 . E5 .',
        'G5 . . G5 . F5 D5 . B4 . . . D5 . G5 .', 'G#5 . . E5 . . B4 . E5 . . . . . . .',
      ],
      roots: ['A2', 'F2', 'G2', 'E2', 'A2', 'F2', 'G2', 'E2'],
    },
    b: {
      bpm: 132,
      lead: [
        'D5 . F5 . A5 . . . G5 . F5 . E5 . F5 .', 'D5 . F5 . Bb5 . . . A5 . G5 . F5 . D5 .',
        'E5 . G5 . C6 . . . Bb5 . G5 . E5 . G5 .', 'A5 . . G5 . . E5 . C#5 . E5 . A5 . . .',
      ],
      roots: ['D2', 'Bb1', 'C2', 'A1'],
    },
    boss: {
      bpm: 164,
      lead: [
        'E5 . . . . . F5 . E5 . . . . . D5 .', 'E5 . . . . . G5 . F5 . E5 . D5 . B4 .',
        'E5 . . . . . F5 . E5 . . . . . D5 .', 'B4 . D5 . E5 . F5 . G5 . F5 . E5 . . .',
      ],
      roots: ['E2', 'E2', 'E2', 'E2'],
      drive: [0, 0, 12, 0, 0, 0, 12, 0, 1, 1, 13, 1, 0, 0, 12, 0],
    },
  };
  for (const k in SONGS) SONGS[k].rows = SONGS[k].lead.map((r) => r.split(' '));

  function schedule() {
    if (!ac || !song || ac.state !== 'running') return;
    const len = 60 / song.bpm / 4;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.2) {
      const bar = Math.floor(step / 16) % song.rows.length, s = step % 16, at = nextT - ac.currentTime;
      const n = song.rows[bar][s];
      if (n && n !== '.') {
        let hold = 1;
        while (hold < 4 && s + hold < 16 && song.rows[bar][s + hold] === '.') hold++;
        tone('square', freq(n), freq(n), len * hold * 0.95, 0.045, at);
      }
      const root = freq(song.roots[bar]);
      if (song.drive) tone('triangle', root * Math.pow(2, song.drive[s] / 12), root * Math.pow(2, song.drive[s] / 12), len * 0.9, 0.16, at);
      else if (s % 2 === 0) {
        const up = (s % 8 === 4 || s === 14) ? 2 : 1;
        tone('triangle', root * up, root * up, len * 1.7, 0.16, at);
      }
      if (s === 0 || s === 8 || s === 10) { tone('sine', 150, 40, 0.1, 0.22, at); }
      if (s === 4 || s === 12) noise(0.09, 0.09, 1800, at, 'highpass');
      else if (s % 2 === 0) noise(0.025, 0.035, 6000, at, 'highpass');
      nextT += len; step++;
    }
  }

  function level() { if (master && ac) master.gain.setValueAtTime(muted ? 0 : hushed ? 0.15 : 0.55, ac.currentTime); }

  return {
    wake,
    // The names and the tunes, for a build that renders them to files ahead of time.
    names: Object.keys(FX), songs: SONGS,
    play(name) { if (FX[name]) FX[name](); },
    music(name) {
      if (name === songName) return;
      songName = name; song = name ? SONGS[name] : null; step = 0; nextT = 0;
      // The tune's clock runs only while there is a tune, so a page that takes the game away is left with nothing ticking.
      if (song) { if (!timer) timer = setInterval(schedule, 40); } else if (timer) { clearInterval(timer); timer = 0; }
    },
    get muted() { return muted; },
    // Whoever shows the sound's state somewhere else (the page's button) is told of a change.
    onMuted: null,
    setMuted(m) { muted = m; level(); if (this.onMuted) this.onMuted(m); },
    // The pause turns the room down and leaves the tune running.
    hush(on) { hushed = on; level(); },
  };
})();
