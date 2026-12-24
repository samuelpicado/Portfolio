// Sounds of the heart, made on the spot so there is nothing to download: the
// steel of the padlock, a music box for the hearts, a heartbeat for the tunnel
// and the paper of the letter. Everything melodic stays in the same scale, so
// any overlap agrees.

const E = 164.81;
const pitch = (semitones) => E * 2 ** (semitones / 12);
// E major pentatonic, two octaves up: the tines of the music box
const tines = [19, 21, 24, 26, 28, 31, 33, 36, 38, 40].map((step) => pitch(step + 12));
const chord = [0, 7, 16, 19].map(pitch);

// Every sound writes itself on `bus` from the moment `at`, in seconds, and
// returns how long it lasts. It works on any audio context, offline included.
export function composeHeartSounds(context, output) {
  const rate = context.sampleRate;

  const noise = context.createBuffer(1, rate, rate);
  const grains = noise.getChannelData(0);
  for (let i = 0; i < grains.length; i += 1) grains[i] = Math.random() * 2 - 1;

  // A small, soft room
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
  const room = context.createConvolver();
  room.buffer = echo;
  const wet = context.createGain();
  wet.gain.value = 0.5;
  room.connect(wet).connect(output);

  function place(bus, pan) {
    if (!pan || !context.createStereoPanner) return bus;
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(bus);
    return panner;
  }

  // Quick attack and a natural decay
  function strike(bus, { at, from, to = from, length, level, type = 'sine', pan = 0, attack = 0.002 }) {
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(from, at);
    if (to !== from) tone.frequency.exponentialRampToValueAtTime(to, at + length * 0.7);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(level * 0.001, at + attack + length);
    tone.connect(gain).connect(place(bus, pan));
    tone.start(at);
    tone.stop(at + attack + length + 0.02);
  }

  // Filtered noise. `sweep` and `swell` are [seconds, value] points.
  function air(bus, { at, sweep, swell, q = 0.8, pan = 0, type = 'bandpass' }) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(sweep[0][1], at);
    sweep.slice(1).forEach(([time, value]) => filter.frequency.exponentialRampToValueAtTime(value, at + time));
    gain.gain.setValueAtTime(0, at);
    swell.forEach(([time, value]) => gain.gain.linearRampToValueAtTime(value, at + time));
    source.connect(filter).connect(gain).connect(place(bus, pan));
    source.start(at, Math.random());
    source.stop(at + swell[swell.length - 1][0] + 0.02);
  }

  const click = (bus, at, level, tone = 3200) => air(bus, {
    at, sweep: [[0, tone]], swell: [[0.001, level], [0.014, 0]], q: 0.9,
  });

  // One tine of the music box: the odd partials are what makes it sound of metal
  function chime(bus, at, frequency, level, length = 0.9, pan = 0) {
    [[1, 1, 1], [2.76, 0.28, 0.45], [5.4, 0.1, 0.2]].forEach(([ratio, share, span]) => {
      if (frequency * ratio > 15000) return;
      strike(bus, { at, from: frequency * ratio, length: length * span, level: level * share, pan });
    });
  }

  // Low enough to be felt, with an octave above for the small speakers
  function thump(bus, at, level) {
    strike(bus, { at, from: 92, to: 50, length: 0.26, level, attack: 0.006 });
    strike(bus, { at, from: 184, to: 104, length: 0.15, level: level * 0.42, type: 'triangle', attack: 0.004 });
  }
  function heartbeat(bus, at, level) {
    thump(bus, at, level);
    thump(bus, at + 0.17, level * 0.68);
  }

  // Warm light: a soft chord that opens up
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

  // Steel against steel, with the weight of the padlock behind it
  function clank(bus, at, level, length = 1) {
    [[430, 1, 0.3], [1130, 0.7, 0.24], [1870, 0.5, 0.17], [2960, 0.34, 0.12], [4210, 0.2, 0.08]]
      .forEach(([frequency, share, span]) => {
        strike(bus, { at, from: frequency, length: span * length, level: level * share * 0.34, attack: 0.001 });
      });
    strike(bus, { at, from: 190, to: 78, length: 0.13, level: level * 0.9, attack: 0.001 });
    click(bus, at, level * 0.8);
  }

  // Fibers rubbing and creasing: a soft breath with small crackles over it
  function rustle(bus, at, length, level) {
    air(bus, {
      at,
      sweep: [[0, 2100], [length * 0.45, 4300], [length, 2600]],
      swell: [[length * 0.3, 0.15 * level], [length * 0.7, 0.1 * level], [length, 0]],
      q: 0.7,
    });
    const count = Math.round(6 + length * 26);
    for (let i = 0; i < count; i += 1) {
      const moment = Math.random();
      click(
        bus, at + moment * length, (0.05 + Math.random() * 0.2) * level * Math.sin((0.1 + moment * 0.85) * Math.PI),
        2600 + Math.random() * 4200,
      );
    }
  }

  // Sends part of a sound to the room
  function spacious(bus, amount) {
    const send = context.createGain();
    send.gain.value = amount;
    bus.connect(send).connect(room);
  }

  return {
    // The enamel button giving way
    tap(bus, at) {
      strike(bus, { at, from: 480, to: 270, length: 0.07, level: 0.28 });
      click(bus, at, 0.1, 2400);
      return 0.12;
    },

    // Shaking a padlock that does not give
    locked(bus, at) {
      spacious(bus, 0.12);
      [[0, 0.34], [0.09, 0.26], [0.2, 0.15]].forEach(([time, level]) => clank(bus, at + time, level, 0.45));
      return 0.5;
    },

    // `cues` are the moves of the padlock, in milliseconds.
    open(bus, at, cues) {
      const seconds = (value) => value / 1000;
      const jump = seconds(cues.rise[0]);
      spacious(bus, 0.3);
      // The key turns while the heart takes a breath
      click(bus, at + jump * 0.35, 0.09, 4200);
      click(bus, at + jump * 0.68, 0.13, 3400);
      clank(bus, at + jump, 0.46);
      chime(bus, at + jump + 0.03, tines[5], 0.05, 1.1, 0.2);
      // The arch slides around its leg
      const swing = seconds(cues.swing[1] - cues.swing[0]);
      air(bus, {
        at: at + seconds(cues.swing[0]),
        sweep: [[0, 3400], [swing, 1900]],
        swell: [[swing * 0.4, 0.034], [swing, 0]],
        q: 5,
        pan: 0.25,
      });
      // The door gives way and the light comes out
      const door = seconds(cues.door[1] - cues.door[0]);
      const opening = at + seconds(cues.door[0]);
      strike(bus, { at: opening, from: 150, to: 92, length: 0.2, level: 0.2, type: 'triangle', attack: 0.01 });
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

    // The circle grows for `growth` milliseconds with hearts coming off it.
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
      // Up the music box while they fill the screen, then a few last ones
      const count = 15;
      for (let i = 0; i < count; i += 1) {
        const along = i / (count - 1);
        const step = Math.min(tines.length - 1, Math.max(0, Math.round(along * 8 + (Math.random() - 0.4) * 2.4)));
        chime(
          bus, at + span * (0.05 + 0.9 * along ** 0.85) + Math.random() * 0.02,
          tines[step], 0.052 + 0.022 * along, 0.75, (Math.random() - 0.5) * 1.4,
        );
      }
      [0.3, 0.52, 0.82, 1.15].forEach((late, i) => (
        chime(bus, at + span + late, tines[[7, 9, 6, 8][i]], 0.036 - i * 0.007, 0.9, i % 2 ? 0.6 : -0.6)
      ));
      return Math.max(span + 2.2, span * 0.94 + this.arrive(bus, at + span * 0.94));
    },

    // The new screen is there
    arrive(bus, at) {
      thump(bus, at, 0.26);
      [tines[0] / 2, tines[2] / 2, tines[4] / 2, tines[7] / 2].forEach((frequency, i) => (
        chime(bus, at + i * 0.045, frequency, 0.085, 1.7, i * 0.3 - 0.45)
      ));
      glow(bus, { at, attack: 0.12, hold: 0.3, release: 1.5, level: 0.1, from: 500, to: 1900 });
      return 2.1;
    },

    // Into the heart, `length` seconds
    tunnel(bus, at, length) {
      spacious(bus, 0.4);
      chime(bus, at, tines[2] / 2, 0.08, 0.9);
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
      chime(bus, at + length * 0.93, tines[2] / 2, 0.05, 1.1, -0.3);
      chime(bus, at + length * 0.96, tines[4] / 2, 0.05, 1.1, 0.3);
      return length + 1.1;
    },

    // And back out of it, faster. Turning round halfway makes it shorter.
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

    // The wax of the letter cracks a little more
    crack(bus, at, level) {
      spacious(bus, 0.18);
      strike(bus, { at, from: 1450, to: 520, length: 0.035, level: 0.16 * level, type: 'triangle', attack: 0.001 });
      strike(bus, { at, from: 240, to: 120, length: 0.07, level: 0.24 * level, attack: 0.001 });
      let moment = at;
      for (let i = 0; i < 7; i += 1) {
        click(bus, moment, (0.62 - i * 0.07) * level, 2300 + Math.random() * 3200);
        moment += 0.006 + Math.random() * 0.022;
      }
      return 0.4;
    },

    // It breaks in two, and the crumbs fall on the paper
    unseal(bus, at) {
      spacious(bus, 0.35);
      strike(bus, { at, from: 210, to: 74, length: 0.16, level: 0.5, attack: 0.001 });
      strike(bus, { at, from: 1900, to: 430, length: 0.05, level: 0.24, type: 'triangle', attack: 0.001 });
      for (let i = 0; i < 9; i += 1) click(bus, at + i * 0.007 + Math.random() * 0.008, 0.75 - i * 0.06, 1500 + Math.random() * 3800);
      for (let i = 0; i < 12; i += 1) {
        const moment = Math.random();
        click(bus, at + 0.16 + moment * 0.42, (0.05 + Math.random() * 0.14) * (1.2 - moment), 3200 + Math.random() * 3800);
      }
      rustle(bus, at + 0.05, 0.24, 0.5);
      return 1;
    },

    // The two halves pressed together again
    press(bus, at, level) {
      spacious(bus, 0.15);
      thump(bus, at, level);
      rustle(bus, at, 0.14, level * 0.6);
      return 0.4;
    },

    // Paper that moves for `length` seconds
    paper(bus, at, length, level) {
      spacious(bus, 0.12);
      rustle(bus, at, length, level);
      return length + 0.1;
    },

    // The letter unfolds, one panel after another, or folds again
    unfold(bus, at, length) {
      spacious(bus, 0.16);
      rustle(bus, at, length * 0.4, 0.5);
      [0.36, 0.62].forEach((moment, i) => {
        rustle(bus, at + length * moment, length * 0.24, 0.8 - i * 0.15);
        strike(bus, {
          at: at + length * (moment + 0.2), from: 170, to: 96, length: 0.07, level: 0.1, type: 'triangle',
        });
      });
      return length + 0.2;
    },

    // Something of the lobby gets to the front. `step` picks the note.
    pass(bus, at, step, level = 1) {
      spacious(bus, 0.3);
      strike(bus, { at, from: 330, to: 210, length: 0.045, level: 0.075 * level, type: 'triangle', attack: 0.001 });
      chime(bus, at, tines[step % tines.length] / 2, 0.034 * level, 0.6);
      return 0.8;
    },

    // The big heart, when somebody touches it
    beat(bus, at) {
      spacious(bus, 0.3);
      heartbeat(bus, at, 0.42);
      [2, 4, 7].forEach((step, i) => chime(bus, at + 0.05 + i * 0.06, tines[step], 0.03, 0.8, i * 0.4 - 0.4));
      return 1.2;
    },

    // Everything makes room for something else, or comes back
    part(bus, at, inwards) {
      spacious(bus, 0.35);
      [-0.6, 0.6].forEach((pan) => air(bus, {
        at,
        sweep: inwards ? [[0, 1500], [0.5, 380]] : [[0, 380], [0.5, 1700]],
        swell: [[0.2, 0.075], [0.55, 0]],
        q: 0.6,
        pan,
      }));
      (inwards ? [4, 2, 0] : [0, 2, 4]).forEach((step, i) => chime(bus, at + 0.08 + i * 0.07, tines[step], 0.03, 0.7, i * 0.4 - 0.4));
      return 1;
    },

    // The small heart lights up again in its corner
    landing(bus, at) {
      spacious(bus, 0.4);
      chime(bus, at, tines[4] / 2, 0.075, 0.9, 0.5);
      chime(bus, at + 0.09, tines[2] / 2, 0.065, 1.1, 0.5);
      return 1.3;
    },
  };
}

export function createHeartSound() {
  let context;
  let sounds;
  let master;
  let quietAt = 0;
  let sleep = 0;
  let silenced = 0;
  const playing = new Set();

  // This takes a slow phone a tenth of a second: do it while nothing moves.
  function prepare() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (context || !AudioContext) return;
    try {
      context = new AudioContext({ latencyHint: 'interactive' });
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.ratio.value = 8;
      limiter.release.value = 0.18;
      master = context.createGain();
      master.gain.value = 0.8;
      master.connect(limiter).connect(context.destination);
      sounds = composeHeartSounds(context, master);
      rest();
    } catch {
      sounds = undefined;
    }
  }

  // Nothing left to hear: let the phone rest its speakers.
  function rest() {
    clearTimeout(sleep);
    sleep = setTimeout(() => {
      playing.forEach((bus) => bus.disconnect());
      playing.clear();
      context.suspend().catch(() => {});
    }, Math.max(10, quietAt - context.currentTime) * 1000);
  }

  // Call it from a tap or a key press: phones stay silent otherwise. It settles
  // when the speakers are ready, or soon after if they never are.
  async function wake() {
    prepare();
    if (!sounds) return;
    rest();
    if (context.state === 'running') return;
    await Promise.race([
      context.resume().catch(() => {}),
      new Promise((resolve) => { setTimeout(resolve, 200); }),
    ]);
  }

  function hush(fade = 0.15) {
    silenced += 1;
    playing.forEach((bus) => {
      bus.gain.setTargetAtTime(0, context.currentTime, fade / 4);
      setTimeout(() => bus.disconnect(), fade * 1000 + 50);
    });
    playing.clear();
  }

  async function play(name, ...details) {
    if (document.hidden) return;
    const turn = silenced;
    if (context?.state !== 'running') await wake();
    // A sound that arrives late is worse than none.
    if (context?.state !== 'running' || !sounds || turn !== silenced) return;

    const bus = context.createGain();
    bus.connect(master);
    playing.add(bus);
    const at = context.currentTime + 0.01;
    quietAt = Math.max(quietAt, at + sounds[name](bus, at, ...details) + 1.4);
    rest();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush(0.05);
  });

  return { prepare, wake, play, hush };
}
