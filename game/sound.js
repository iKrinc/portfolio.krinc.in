// Small synthesised sounds. Off until the player turns them on.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const SCALE = [60, 62, 64, 67, 69, 72, 74]; // a pentatonic run for the seven leaves
export function createSound() {
  let ctx = null; let out = null; const s = { on: false };
  const note = (f, at, len, vol = .12, type = 'triangle', slide = 0) => { const t = ctx.currentTime + at; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); };
  const tune = (notes, gap, len, vol, type) => notes.forEach((n, i) => note(hz(n), i * gap, len, vol, type));
  const PLAY = {
    leaf: (e) => note(hz(SCALE[e.i]), 0, .9, .16), key: (e) => note(hz([57, 60, 64][e.row]), 0, .16, .12, 'square'), done: () => tune([60, 64, 67, 72, 76], .07, .5, .13), open: () => tune([67, 72], .09, .3), no: () => note(150, 0, .35, .12, 'sawtooth', 70),
    knock: (e) => note(170 + Math.random() * 260, 0, .07, Math.min(.14, e.hard * .014), 'triangle', 110), boost: () => note(160, 0, .5, .07, 'sawtooth', 620), lap: () => tune([67, 72, 76, 79], .09, .4), ring: (e) => tune([72 + e.n * 2, 79 + e.n * 2], .06, .3), balloon: () => note(520, 0, .16, .14, 'sine', 140), bounce: () => note(160, 0, .4, .16, 'sine', 620), fix: () => tune([64, 71], .07, .25), card: () => tune([69, 74], .06, .2), bump: () => note(90, 0, .1, .14, 'sine', 50), lift: () => note(110, 0, 3, .07, 'triangle', 440), jump: () => note(700, 0, 1.2, .08, 'sine', 180), land: () => note(80, 0, .2, .2, 'sine', 40), missing: () => tune([60, 56], .14, .3, .1), end: () => tune([48, 55, 60, 64, 67, 72, 76, 79, 84], .13, 1.6, .11), rewind: () => note(180, 0, 2.6, .05, 'sawtooth', 1500), undo: () => note(1200, 0, .12, .05, 'sawtooth', 300), rewound: () => note(1400, 0, .35, .06, 'sawtooth', 120),
  };
  s.toggle = () => { s.on = !s.on; if (s.on) { if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = .8; out.connect(ctx.destination); } ctx.resume(); note(hz(72), 0, .2); } }; s.play = (e) => { if (s.on) PLAY[e.type]?.(e); }; s.stop = () => ctx?.close(); return s;
}
