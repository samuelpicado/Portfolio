const E = 164.81;
const TINE = 659.25;
const SPARK = 1318.5;
const pitch = (semitones) => E * 2 ** (semitones / 12);
export const tines = [19, 21, 24, 26, 28, 31, 33, 36, 38, 40].map((step) => pitch(step + 12));
const chord = [0, 7, 16, 19].map(pitch);
const SOFT = {
  'wood-place': 0.54, 'wood-clack': 0.58, 'wood-knock': 0.6, 'wood-low': 0.8, scrape: 0.26, shake: 0.46, chip: 0.46, bead: 0.58, blow: 0.6, scratch: 0.5, riffle: 0.66, card: 0.68, whoosh: 0.68, match: 0.8, piece: 0.8, 'paper-tick': 0.9, 'paper-slide': 0.85, 'paper-turn': 0.85,
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const some = (from, to) => from + (to - from) * Math.random();

const HEART = ['heart', 'latch', 'rattle', 'tine', 'spark', 'button', 'stamp', 'whoosh', 'cloth'];
const PAPER = ['paper-slide', 'paper-tick', 'paper-turn', 'paper-fold', 'stamp', 'tine', 'spark'];
const TABLE = [
  ...PAPER, 'heart', 'latch', 'piece', 'fit', 'wood-place', 'wood-knock', 'wood-clack', 'wood-low', 'scrape', 'button', 'bead', 'chip', 'card', 'die', 'shake', 'riffle', 'whoosh', 'rattle',
];
export const SETS = {
  heart: HEART,
  paper: PAPER,
  letter: [...PAPER, 'wax', 'paper-crumple'],
  today: [...PAPER, 'heart', 'shutter', 'button', 'wood-knock', 'whoosh', 'tape'],
  table: TABLE,
  jar: [...PAPER, 'heart', 'button', 'whoosh', 'cloth', 'cork-squeak', 'cork-pop', 'cork-set', 'glass-tap', 'glass-set', 'note-drop', 'note-glass', 'perforation', 'paper-rip'],
  map: [...PAPER, 'heart', 'button', 'paper-rip', 'scratch', 'match', 'blow', 'wood-place', 'wood-knock', 'splash', 'drop', 'whoosh'],
};

export function composeSounds(context, output, foley) {
  const rate = context.sampleRate;

  const noise = context.createBuffer(1, rate, rate);
  const grains = noise.getChannelData(0);
  for (let i = 0; i < grains.length; i += 1) grains[i] = Math.random() * 2 - 1;

  const echo = context.createBuffer(2, Math.round(rate * 0.85), rate);
  for (let side = 0; side < 2; side += 1) {
    const wall = echo.getChannelData(side);
    let last = 0;
    for (let i = 0; i < wall.length; i += 1) {
      const left = 1 - i / wall.length;
      last += (Math.random() * 2 - 1 - last) * 0.32;
      wall[i] = last * left * left;
    }
  }
  const hall = context.createConvolver();
  hall.buffer = echo;
  const wet = context.createGain();
  wet.gain.value = 0.5;
  hall.connect(wet).connect(output);

  const put = (bus, name, at, level = 1, more) => foley.play(bus, name, at, level * (SOFT[name] ?? 1), more);

  function place(bus, pan) {
    if (!pan || !context.createStereoPanner) return bus;
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(bus);
    return panner;
  }

  function air(bus, { at, sweep, swell, q = 0.8, pan = 0 }) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(sweep[0][1], at);
    sweep.slice(1).forEach(([time, value]) => filter.frequency.exponentialRampToValueAtTime(value, at + time));
    gain.gain.setValueAtTime(0, at);
    swell.forEach(([time, value]) => gain.gain.linearRampToValueAtTime(value, at + time));
    source.connect(filter).connect(gain).connect(place(bus, pan));
    source.start(at, Math.random());
    source.stop(at + swell[swell.length - 1][0] + 0.02);
  }

  function chime(bus, at, frequency, level, pan = 0) {
    const isHigh = frequency > 1000;
    put(bus, isHigh ? 'spark' : 'tine', at, level * (isHigh ? 5.4 : 5.8), { rate: frequency / (isHigh ? SPARK : TINE), pan, loose: 0.1 });
  }

  function heartbeat(bus, at, level) {
    put(bus, 'heart', at, level * 2.3, { loose: 0.4 });
    put(bus, 'heart', at + 0.17, level * 1.5, { rate: 1.14, loose: 0.4 });
  }

  function glow(bus, { at, attack, hold, release, level, from, to }) {
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const end = attack + hold + release;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + attack + hold);
    filter.frequency.exponentialRampToValueAtTime(from, at + end);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.setValueAtTime(level, at + attack + hold);
    gain.gain.linearRampToValueAtTime(0, at + end);
    filter.connect(gain).connect(bus);
    chord.forEach((frequency, i) => {
      [-4, 4].forEach((detune) => {
        const tone = context.createOscillator();
        const share = context.createGain();
        tone.type = 'triangle';
        tone.frequency.value = frequency;
        tone.detune.value = detune;
        share.gain.value = 0.5 / (1 + i * 0.35);
        tone.connect(share).connect(filter);
        tone.start(at);
        tone.stop(at + end + 0.02);
      });
    });
  }

  function sheetOf(bus, at, length, level) {
    const [name, natural] = length <= 0.22 ? ['paper-tick', 0.13] : length <= 0.38 ? ['paper-slide', 0.36] : ['paper-turn', 0.6];
    put(bus, name, at, level * 1.35, { rate: clamp(natural / length, 0.82, 1.25) });
  }

  function spacious(bus, amount) {
    const send = context.createGain();
    send.gain.value = amount;
    bus.connect(send).connect(hall);
  }
  const near = foley.around;

  return {
    tap(bus, at) {
      near(bus, 0.2);
      put(bus, 'button', at, 0.8);
      return 0.2;
    },

    locked(bus, at) {
      near(bus, 0.3);
      put(bus, 'latch', at, 0.75);
      put(bus, 'rattle', at + 0.07, 0.8);
      return 0.6;
    },

    open(bus, at, cues) {
      const seconds = (value) => value / 1000;
      const jump = seconds(cues.rise[0]);
      spacious(bus, 0.24);
      near(bus, 0.2);
      put(bus, 'button', at + jump * 0.35, 0.4, { rate: 1.3 });
      put(bus, 'button', at + jump * 0.68, 0.5, { rate: 1.14 });
      put(bus, 'latch', at + jump, 1);
      chime(bus, at + jump + 0.03, tines[5], 0.05, 0.2);
      const swing = seconds(cues.swing[1] - cues.swing[0]);
      air(bus, {
        at: at + seconds(cues.swing[0]),
        sweep: [[0, 3400], [swing, 1900]],
        swell: [[swing * 0.4, 0.034], [swing, 0]],
        q: 5,
        pan: 0.25,
      });
      const door = seconds(cues.door[1] - cues.door[0]);
      const opening = at + seconds(cues.door[0]);
      put(bus, 'stamp', opening, 0.6, { rate: 0.84 });
      air(bus, {
        at: opening, sweep: [[0, 240], [door, 1100]], swell: [[door * 0.55, 0.1], [door, 0]], q: 0.7, pan: -0.25,
      });
      glow(bus, {
        at: at + seconds(cues.glow[0]),
        attack: seconds(cues.glow[1] - cues.glow[0]),
        hold: 0.15,
        release: 0.8,
        level: 0.11,
        from: 320,
        to: 1700,
      });
      return seconds(cues.glow[1]) + 1;
    },

    reveal(bus, at, growth) {
      const span = growth / 1000;
      spacious(bus, 0.5);
      [-0.6, 0.6].forEach((pan) => air(bus, {
        at,
        sweep: [[0, 260], [span * 0.6, 1900], [span + 0.5, 500]],
        swell: [[span * 0.55, 0.12], [span + 0.5, 0]],
        q: 0.6,
        pan,
      }));
      const count = 15;
      for (let i = 0; i < count; i += 1) {
        const along = i / (count - 1);
        const step = Math.min(tines.length - 1, Math.max(0, Math.round(along * 8 + (Math.random() - 0.4) * 2.4)));
        chime(bus, at + span * (0.05 + 0.9 * along ** 0.85) + Math.random() * 0.02, tines[step], 0.046 + 0.022 * along, (Math.random() - 0.5) * 1.4);
      }
      [0.3, 0.52, 0.82, 1.15].forEach((late, i) => chime(bus, at + span + late, tines[[7, 9, 6, 8][i]], 0.034 - i * 0.007, i % 2 ? 0.6 : -0.6));
      return Math.max(span + 2.2, span * 0.94 + this.arrive(bus, at + span * 0.94));
    },

    arrive(bus, at) {
      put(bus, 'heart', at, 0.6);
      [tines[0] / 2, tines[2] / 2, tines[4] / 2, tines[7] / 2].forEach((frequency, i) => chime(bus, at + i * 0.052, frequency, 0.08, i * 0.3 - 0.45));
      glow(bus, { at, attack: 0.12, hold: 0.3, release: 1.5, level: 0.08, from: 500, to: 1900 });
      return 2.1;
    },

    tunnel(bus, at, length) {
      spacious(bus, 0.4);
      chime(bus, at, tines[2] / 2, 0.08);
      [0.14, 0.42, 0.7].forEach((moment, i) => heartbeat(bus, at + length * moment, 0.3 + i * 0.08));
      [-0.5, 0.5].forEach((pan) => air(bus, {
        at,
        sweep: [[0, 170], [length * 0.72, 1500], [length, 600]],
        swell: [[length * 0.2, 0.03], [length * 0.72, 0.12], [length, 0]],
        q: 0.6,
        pan,
      }));
      glow(bus, {
        at: at + length * 0.3, attack: length * 0.55, hold: 0.05, release: 0.9, level: 0.085, from: 220, to: 1500,
      });
      chime(bus, at + length * 0.93, tines[2] / 2, 0.05, -0.3);
      chime(bus, at + length * 0.96, tines[4] / 2, 0.05, 0.3);
      return length + 1.1;
    },

    back(bus, at, length) {
      spacious(bus, 0.4);
      (length > 1 ? [[0.17, 0.36], [0.6, 0.26]] : [[0.2, 0.28]])
        .forEach(([moment, level]) => heartbeat(bus, at + length * moment, level));
      [-0.5, 0.5].forEach((pan) => air(bus, {
        at,
        sweep: [[0, 700], [length * 0.26, 1500], [length, 170]],
        swell: [[length * 0.26, 0.11], [length, 0]],
        q: 0.6,
        pan,
      }));
      return length + 0.2;
    },

    crack(bus, at, level) {
      near(bus, 0.25);
      put(bus, 'wax', at, 0.6 * level, { rate: 1.25 });
      return 0.6;
    },

    unseal(bus, at) {
      spacious(bus, 0.2);
      near(bus, 0.25);
      put(bus, 'wax', at, 1.15, { rate: 0.86 });
      put(bus, 'stamp', at, 0.5);
      put(bus, 'paper-fold', at + 0.09, 0.55);
      return 1;
    },

    press(bus, at, level) {
      near(bus, 0.24);
      put(bus, 'stamp', at, clamp(level * 1.6, 0.2, 1.1));
      return 0.5;
    },

    paper(bus, at, length, level) {
      near(bus, 0.2);
      sheetOf(bus, at, length, level);
      return length + 0.3;
    },

    unfold(bus, at, length) {
      near(bus, 0.26);
      put(bus, 'paper-slide', at, 0.6, { rate: 0.9 });
      [0.3, 0.58].forEach((moment, i) => {
        put(bus, 'paper-fold', at + length * moment, 1.05 - i * 0.2, { rate: 1 - i * 0.1, pan: i ? 0.3 : -0.3 });
        put(bus, 'stamp', at + length * (moment + 0.2), 0.16, { rate: 1.4 });
      });
      put(bus, 'paper-slide', at + length * 0.84, 0.45, { rate: 1.1, pan: 0.15 });
      return length + 0.5;
    },

    match(bus, at, level) {
      near(bus, 0.2);
      put(bus, 'match', at, level * 1.2);
      return 0.9;
    },

    blow(bus, at, level) {
      near(bus, 0.15);
      put(bus, 'blow', at, level * 1.2);
      return 0.9;
    },

    scratch(bus, at, level) {
      put(bus, 'scratch', at, level);
      return 0.2;
    },

    rip(bus, at, level) {
      near(bus, 0.18);
      put(bus, 'paper-rip', at, level * 1.1);
      return 0.5;
    },

    pass(bus, at, step, level = 1) {
      spacious(bus, 0.2);
      put(bus, 'stamp', at, 0.12 * level, { rate: 1.6 });
      chime(bus, at + 0.006, tines[step % tines.length] / 2, 0.05 * level);
      return 1;
    },

    gauge(bus, at, level) {
      spacious(bus, 0.16);
      chime(bus, at, tines[Math.round(level * 6)] / 2, 0.075);
      return 0.9;
    },

    beat(bus, at) {
      spacious(bus, 0.3);
      heartbeat(bus, at, 0.42);
      [2, 4, 7].forEach((step, i) => chime(bus, at + 0.05 + i * 0.06, tines[step], 0.03, i * 0.4 - 0.4));
      return 1.2;
    },

    part(bus, at, inwards) {
      spacious(bus, 0.3);
      [-0.6, 0.6].forEach((pan) => put(bus, 'whoosh', at, 0.42, { rate: inwards ? 1 : 1.22, pan }));
      (inwards ? [4, 2, 0] : [0, 2, 4]).forEach((step, i) => chime(bus, at + 0.08 + i * 0.07, tines[step], 0.03, i * 0.4 - 0.4));
      return 1.1;
    },

    count(bus, at, step) {
      spacious(bus, 0.2);
      near(bus, 0.2);
      put(bus, 'wood-knock', at, 0.8, { rate: 0.8, loose: 0.3 });
      chime(bus, at, tines[2 + step * 2] / 2, 0.07);
      return 0.9;
    },

    shutter(bus, at) {
      near(bus, 0.3);
      put(bus, 'shutter', at, 1.25);
      return 0.8;
    },

    develop(bus, at, length) {
      spacious(bus, 0.45);
      put(bus, 'paper-turn', at, 0.6);
      for (let i = 0; i < 9; i += 1) {
        const along = i / 8;
        chime(bus, at + length * (0.12 + along * 0.8), tines[[0, 2, 4, 3, 5, 7, 6, 8, 9][i]], 0.018 + along * 0.022, (i % 2 ? 1 : -1) * (0.7 - along * 0.6));
      }
      glow(bus, { at: at + length * 0.3, attack: length * 0.6, hold: 0.1, release: 1.4, level: 0.05, from: 260, to: 1500 });
      return length + 1.8;
    },

    pick(bus, at) {
      near(bus, 0.14);
      put(bus, 'paper-tick', at, 0.45, { rate: 1.22 });
      put(bus, 'button', at, 0.22, { rate: 0.8 });
      return 0.2;
    },

    fit(bus, at, along) {
      near(bus, 0.24);
      put(bus, 'fit', at, 1);
      const step = Math.round(Math.min(1, along) * (tines.length - 1));
      chime(bus, at + 0.05, tines[step] / 2, 0.05);
      return 1.1;
    },

    spill(bus, at, length) {
      const span = length / 1000;
      near(bus, 0.26);
      put(bus, 'paper-turn', at, 0.6, { rate: 1.1 });
      const count = Math.min(46, Math.round(span * 30));
      for (let i = 0; i < count; i += 1) {
        put(bus, 'piece', at + 0.08 + (i / count) ** 1.2 * span + Math.random() * 0.03, some(0.2, 0.85) * (1 - (i / count) * 0.4), { rate: some(0.8, 1.3), pan: some(-0.7, 0.7) });
      }
      return span + 0.4;
    },

    clack(bus, at, level) {
      const force = Math.min(1.1, level);
      near(bus, 0.22);
      put(bus, 'wood-clack', at, force, { rate: 1.08 - force * 0.1 });
      return 0.3;
    },

    pour(bus, at, count) {
      near(bus, 0.3);
      put(bus, 'latch', at, 0.3, { rate: 0.8 });
      for (let i = 0; i < count * 2; i += 1) {
        put(bus, 'wood-clack', at + 0.16 + Math.random() ** 0.8 * 0.95, some(0.12, 0.5), { rate: some(0.7, 1.15), pan: some(-0.5, 0.5) });
      }
      return 1.4;
    },

    place(bus, at, level) {
      const force = Math.min(1.1, level);
      near(bus, 0.22);
      put(bus, 'wood-place', at, force, { rate: 1.06 - force * 0.08 });
      return 0.4;
    },

    thud(bus, at) {
      near(bus, 0.3);
      put(bus, 'wood-low', at, 0.8);
      return 0.9;
    },

    timber(bus, at, level) {
      const force = Math.min(1.2, level);
      near(bus, 0.26);
      put(bus, 'wood-knock', at, force, { rate: some(0.86, 1.2) });
      return 0.4;
    },

    scrape(bus, at, level) {
      put(bus, 'scrape', at, level * 0.9, { rate: some(0.86, 1.16) });
      return 0.3;
    },

    shake(bus, at) {
      near(bus, 0.22);
      put(bus, 'shake', at, 0.75);
      return 0.6;
    },

    die(bus, at, level) {
      near(bus, 0.24);
      put(bus, 'die', at, level * 1.05, { rate: some(0.94, 1.1) });
      return 0.4;
    },

    launch(bus, at) {
      spacious(bus, 0.2);
      put(bus, 'stamp', at, 1, { rate: 0.8 });
      put(bus, 'whoosh', at, 0.9, { rate: 1.25 });
      return 0.9;
    },

    mortar(bus, at, { pan = 0, goal = 0, level = 1 } = {}) {
      spacious(bus, 0.22);
      near(bus, 0.16);
      put(bus, 'mortar', at, 0.92 * level, { pan, loose: 0.7 });
      put(bus, 'shell', at + 0.07, 0.62 * level, { pan: (pan + goal) / 2, loose: 0.3 });
      return 1.4;
    },

    plume(bus, at, { pan = 0, level = 1 } = {}) {
      spacious(bus, 0.2);
      near(bus, 0.14);
      put(bus, 'plume', at, level, { pan });
      return 2.3;
    },

    blast(bus, at, { pan = 0, level = 1 } = {}) {
      spacious(bus, 0.3);
      put(bus, 'blast', at, level, { pan });
      put(bus, 'plume', at + 0.16, 0.34 * level, { pan, rate: 0.86 });
      return 2.6;
    },

    sink(bus, at, { pan = 0 } = {}) {
      spacious(bus, 0.28);
      [[0, 0.5, 0.94], [0.19, 0.62, 0.8]].forEach(([late, level, pace]) => put(bus, 'blast', at + late, level, { rate: pace, pan, loose: 0.4 }));
      put(bus, 'sink', at + 0.3, 1, { pan, loose: 0.4 });
      return 3.6;
    },

    moor(bus, at, { pan = 0, level = 1 } = {}) {
      near(bus, 0.2);
      put(bus, 'moor', at, 0.9 * level, { pan });
      return 0.8;
    },

    dive(bus, at, { pan = 0 } = {}) {
      spacious(bus, 0.2);
      [0, 0.07, 0.14, 0.21, 0.28].forEach((late, i) => put(bus, 'moor', at + late, 0.44, { rate: 0.8 - i * 0.04, pan }));
      put(bus, 'sink', at + 0.1, 0.4, { rate: 1.4, pan });
      return 2.4;
    },

    check(bus, at) {
      spacious(bus, 0.2);
      near(bus, 0.2);
      put(bus, 'wood-clack', at, 0.9, { rate: 0.8 });
      [[0.03, 4], [0.13, 6]].forEach(([time, step]) => chime(bus, at + time, tines[step] / 2, 0.08));
      return 1;
    },

    refuse(bus, at) {
      near(bus, 0.2);
      [[0, 0.8], [0.12, 0.66]].forEach(([time, tone]) => put(bus, 'wood-place', at + time, 0.42, { rate: tone, loose: 0.3 }));
      return 0.4;
    },

    pebble(bus, at, level) {
      near(bus, 0.24);
      put(bus, 'bead', at, level, { rate: some(0.86, 1.12) });
      return 0.4;
    },

    deal(bus, at, count, apart) {
      near(bus, 0.16);
      for (let i = 0; i < count; i += 1) put(bus, 'card', at + (i * apart) / 1000 + 0.2 + Math.random() * 0.012, some(0.6, 0.9), { rate: some(0.92, 1.12), pan: some(-0.5, 0.5) });
      return (count * apart) / 1000 + 0.6;
    },

    chip(bus, at, level) {
      near(bus, 0.2);
      put(bus, 'chip', at, level * 1.1);
      return 0.34;
    },

    riffle(bus, at) {
      near(bus, 0.22);
      put(bus, 'riffle', at, 1.1, { loose: 0.4 });
      return 1.8;
    },

    flip(bus, at, isUp) {
      near(bus, 0.16);
      put(bus, 'card', at + 0.06, 1, { rate: isUp ? 1.04 : 0.9 });
      return 0.4;
    },

    complete(bus, at) {
      spacious(bus, 0.4);
      [-0.6, 0.6].forEach((pan) => put(bus, 'whoosh', at, 0.34, { rate: 0.72, pan }));
      [0, 2, 4, 5, 7, 9].forEach((step, i) => chime(bus, at + i * 0.13, tines[step] / 2, 0.066, i * 0.24 - 0.6));
      return 0.9 + this.arrive(bus, at + 0.86);
    },

    squeak(bus, at, level) {
      near(bus, 0.2);
      put(bus, 'cork-squeak', at, level);
      return 0.5;
    },

    uncork(bus, at) {
      spacious(bus, 0.2);
      near(bus, 0.22);
      put(bus, 'cork-squeak', at, 0.6, { rate: 1.16 });
      put(bus, 'cork-pop', at + 0.17, 1);
      put(bus, 'whoosh', at + 0.2, 0.26, { rate: 1.2, pan: 0.3 });
      put(bus, 'cork-set', at + 0.88, 0.8, { pan: 0.4 });
      return 1.3;
    },

    recork(bus, at) {
      near(bus, 0.22);
      put(bus, 'whoosh', at, 0.2, { rate: 1.3, pan: 0.2 });
      put(bus, 'cork-set', at + 0.42, 0.7);
      put(bus, 'cork-squeak', at + 0.44, 0.4, { rate: 0.8 });
      return 1;
    },

    clink(bus, at, level) {
      near(bus, 0.26);
      put(bus, 'glass-tap', at, level);
      return 0.9;
    },

    settle(bus, at, level) {
      near(bus, 0.22);
      put(bus, 'glass-set', at, level);
      return 0.8;
    },

    note(bus, at, level, isGlass, pan) {
      near(bus, 0.24);
      put(bus, isGlass ? 'note-glass' : 'note-drop', at, level, { rate: some(0.88, 1.14), pan });
      return 0.3;
    },

    pluck(bus, at) {
      near(bus, 0.2);
      put(bus, 'paper-slide', at, 0.9, { rate: 1.1 });
      put(bus, 'note-glass', at + 0.24, 0.5, { pan: 0.1 });
      put(bus, 'cloth', at + 0.34, 0.4, { rate: 1.3 });
      return 0.8;
    },

    crease(bus, at, step, isShutting) {
      near(bus, 0.18);
      put(bus, isShutting ? 'paper-fold' : 'paper-turn', at, 0.9 - step * 0.12, { rate: (isShutting ? 1.04 : 1.2) + step * 0.1 });
      put(bus, 'paper-tick', at + (isShutting ? 0.24 : 0.02), 0.7, { rate: 0.94 + step * 0.08 });
      return 0.9;
    },

    perforate(bus, at, along) {
      near(bus, 0.18);
      put(bus, 'paper-tick', at, 0.5 + along * 0.3, { rate: 1.1 + along * 0.4, pan: along * 0.8 - 0.4 });
      return 0.2;
    },

    cutting(bus, at) {
      near(bus, 0.2);
      put(bus, 'perforation', at, 1);
      put(bus, 'cloth', at + 0.42, 0.5);
      put(bus, 'note-drop', at + 0.95, 0.5);
      return 1.3;
    },

    sealed(bus, at) {
      spacious(bus, 0.24);
      put(bus, 'stamp', at, 1.1);
      [[0.08, 3], [0.18, 5], [0.28, 7]].forEach(([time, step]) => chime(bus, at + time, tines[step] / 2, 0.06));
      return 1.4;
    },

    charm(bus, at) {
      spacious(bus, 0.3);
      near(bus, 0.2);
      put(bus, 'paper-fold', at, 0.8, { rate: 1.2 });
      put(bus, 'heart', at + 0.24, 0.5);
      [[0.22, 5], [0.31, 7], [0.42, 9]].forEach(([time, step], i) => chime(bus, at + time, tines[step], 0.05, i * 0.3 - 0.3));
      return 1.3;
    },

    landing(bus, at) {
      spacious(bus, 0.3);
      chime(bus, at, tines[4] / 2, 0.075, 0.5);
      chime(bus, at + 0.09, tines[2] / 2, 0.065, 0.5);
      return 1.3;
    },
  };
}
