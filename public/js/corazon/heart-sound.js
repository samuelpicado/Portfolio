const E = 164.81;
const pitch = (semitones) => E * 2 ** (semitones / 12);
const tines = [19, 21, 24, 26, 28, 31, 33, 36, 38, 40].map((step) => pitch(step + 12));
const chord = [0, 7, 16, 19].map(pitch);

export function composeHeartSounds(context, output) {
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

  function chime(bus, at, frequency, level, length = 0.9, pan = 0) {
    [[1, 1, 1], [2.76, 0.28, 0.45], [5.4, 0.1, 0.2]].forEach(([ratio, share, span]) => {
      if (frequency * ratio > 15000) return;
      strike(bus, { at, from: frequency * ratio, length: length * span, level: level * share, pan });
    });
  }

  function thump(bus, at, level) {
    strike(bus, { at, from: 92, to: 50, length: 0.26, level, attack: 0.006 });
    strike(bus, { at, from: 184, to: 104, length: 0.15, level: level * 0.42, type: 'triangle', attack: 0.004 });
  }
  function heartbeat(bus, at, level) {
    thump(bus, at, level);
    thump(bus, at + 0.17, level * 0.68);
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

  function clank(bus, at, level, length = 1) {
    [[430, 1, 0.3], [1130, 0.7, 0.24], [1870, 0.5, 0.17], [2960, 0.34, 0.12], [4210, 0.2, 0.08]]
      .forEach(([frequency, share, span]) => {
        strike(bus, { at, from: frequency, length: span * length, level: level * share * 0.34, attack: 0.001 });
      });
    strike(bus, { at, from: 190, to: 78, length: 0.13, level: level * 0.9, attack: 0.001 });
    click(bus, at, level * 0.8);
  }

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

  function spacious(bus, amount) {
    const send = context.createGain();
    send.gain.value = amount;
    bus.connect(send).connect(room);
  }

  return {
    tap(bus, at) {
      strike(bus, { at, from: 480, to: 270, length: 0.07, level: 0.28 });
      click(bus, at, 0.1, 2400);
      return 0.12;
    },

    locked(bus, at) {
      spacious(bus, 0.12);
      [[0, 0.34], [0.09, 0.26], [0.2, 0.15]].forEach(([time, level]) => clank(bus, at + time, level, 0.45));
      return 0.5;
    },

    open(bus, at, cues) {
      const seconds = (value) => value / 1000;
      const jump = seconds(cues.rise[0]);
      spacious(bus, 0.3);
      click(bus, at + jump * 0.35, 0.09, 4200);
      click(bus, at + jump * 0.68, 0.13, 3400);
      clank(bus, at + jump, 0.46);
      chime(bus, at + jump + 0.03, tines[5], 0.05, 1.1, 0.2);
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

    arrive(bus, at) {
      thump(bus, at, 0.26);
      [tines[0] / 2, tines[2] / 2, tines[4] / 2, tines[7] / 2].forEach((frequency, i) => (
        chime(bus, at + i * 0.045, frequency, 0.085, 1.7, i * 0.3 - 0.45)
      ));
      glow(bus, { at, attack: 0.12, hold: 0.3, release: 1.5, level: 0.1, from: 500, to: 1900 });
      return 2.1;
    },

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

    press(bus, at, level) {
      spacious(bus, 0.15);
      thump(bus, at, level);
      rustle(bus, at, 0.14, level * 0.6);
      return 0.4;
    },

    paper(bus, at, length, level) {
      spacious(bus, 0.12);
      rustle(bus, at, length, level);
      return length + 0.1;
    },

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

    match(bus, at, level) {
      air(bus, {
        at, sweep: [[0, 2600], [0.09, 5200], [0.4, 900]], swell: [[0.012, 0.2 * level], [0.08, 0.34 * level], [0.16, 0.12 * level], [0.55, 0]], q: 0.7,
      });
      air(bus, {
        at: at + 0.09, sweep: [[0, 240], [0.3, 520], [0.6, 200]], swell: [[0.06, 0.3 * level], [0.55, 0]], q: 0.5, type: 'lowpass',
      });
      return 0.7;
    },

    blow(bus, at, level) {
      air(bus, {
        at, sweep: [[0, 420], [0.22, 1250], [0.6, 380]], swell: [[0.14, 0.26 * level], [0.34, 0.2 * level], [0.62, 0]], q: 0.55,
      });
      return 0.7;
    },

    scratch(bus, at, level) {
      air(bus, {
        at, sweep: [[0, 3400 + Math.random() * 1400], [0.09, 2400]], swell: [[0.012, 0.13 * level], [0.05, 0.08 * level], [0.1, 0]], q: 1.6,
      });
      return 0.12;
    },

    rip(bus, at, level) {
      for (let i = 0; i < 7; i += 1) {
        air(bus, {
          at: at + i * 0.021 + Math.random() * 0.008, sweep: [[0, 1700 + Math.random() * 2600]], swell: [[0.002, (0.1 + Math.random() * 0.16) * level], [0.022, 0]], q: 1.1,
        });
      }
      rustle(bus, at, 0.2, 0.34 * level);
      return 0.3;
    },

    pass(bus, at, step, level = 1) {
      spacious(bus, 0.3);
      strike(bus, { at, from: 330, to: 210, length: 0.045, level: 0.075 * level, type: 'triangle', attack: 0.001 });
      chime(bus, at, tines[step % tines.length] / 2, 0.034 * level, 0.6);
      return 0.8;
    },

    beat(bus, at) {
      spacious(bus, 0.3);
      heartbeat(bus, at, 0.42);
      [2, 4, 7].forEach((step, i) => chime(bus, at + 0.05 + i * 0.06, tines[step], 0.03, 0.8, i * 0.4 - 0.4));
      return 1.2;
    },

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

    count(bus, at, step) {
      spacious(bus, 0.25);
      thump(bus, at, 0.4);
      chime(bus, at, tines[2 + step * 2] / 2, 0.07, 0.7);
      return 0.9;
    },

    shutter(bus, at) {
      spacious(bus, 0.2);
      [[0, 0.8, 2900], [0.012, 0.5, 4400], [0.085, 0.7, 2200], [0.1, 0.4, 3600]].forEach(([late, level, tone]) => click(bus, at + late, level, tone));
      strike(bus, { at, from: 260, to: 120, length: 0.05, level: 0.2, type: 'triangle', attack: 0.001 });
      air(bus, {
        at: at + 0.02, sweep: [[0, 5200], [0.5, 1500]], swell: [[0.03, 0.09], [0.55, 0]], q: 0.7,
      });
      return 0.8;
    },

    develop(bus, at, length) {
      spacious(bus, 0.5);
      rustle(bus, at, 0.5, 0.4);
      for (let i = 0; i < 9; i += 1) {
        const along = i / 8;
        chime(bus, at + length * (0.12 + along * 0.8), tines[[0, 2, 4, 3, 5, 7, 6, 8, 9][i]], 0.018 + along * 0.022, 1.1, (i % 2 ? 1 : -1) * (0.7 - along * 0.6));
      }
      glow(bus, { at: at + length * 0.3, attack: length * 0.6, hold: 0.1, release: 1.4, level: 0.06, from: 260, to: 1500 });
      return length + 1.8;
    },

    pick(bus, at) {
      click(bus, at, 0.16, 2500);
      strike(bus, { at, from: 260, to: 340, length: 0.04, level: 0.05, type: 'triangle', attack: 0.002 });
      return 0.1;
    },

    fit(bus, at, along) {
      spacious(bus, 0.22);
      click(bus, at, 0.42, 1900);
      click(bus, at + 0.028, 0.3, 3300);
      strike(bus, { at: at + 0.026, from: 300, to: 130, length: 0.06, level: 0.2, type: 'triangle', attack: 0.001 });
      const step = Math.round(Math.min(1, along) * (tines.length - 1));
      chime(bus, at + 0.05, tines[step] / 2, 0.05, 0.8);
      return 0.9;
    },

    spill(bus, at, length) {
      const span = length / 1000;
      spacious(bus, 0.2);
      rustle(bus, at, span * 0.5, 0.5);
      const count = Math.round(span * 26);
      for (let i = 0; i < count; i += 1) {
        const moment = at + 0.08 + (i / count) ** 1.2 * span + Math.random() * 0.03;
        const level = 0.12 + Math.random() * 0.26;
        click(bus, moment, level, 1500 + Math.random() * 2200);
        strike(bus, { at: moment, from: 230 + Math.random() * 150, to: 130, length: 0.035, level: level * 0.3, type: 'triangle', attack: 0.001 });
      }
      return span + 0.4;
    },

    clack(bus, at, level) {
      const force = Math.min(1, level);
      spacious(bus, 0.16);
      click(bus, at, 0.3 * force, 1500 + force * 700);
      strike(bus, { at, from: 520, to: 210, length: 0.05, level: 0.17 * force, type: 'triangle', attack: 0.001 });
      strike(bus, { at: at + 0.004, from: 1240, to: 980, length: 0.035, level: 0.05 * force, attack: 0.001 });
      return 0.2;
    },

    pour(bus, at, count) {
      spacious(bus, 0.24);
      clank(bus, at, 0.14);
      for (let i = 0; i < count * 2; i += 1) {
        const moment = at + 0.16 + Math.random() ** 0.8 * 0.95;
        const level = 0.06 + Math.random() * 0.14;
        click(bus, moment, level, 1300 + Math.random() * 1500);
        strike(bus, { at: moment, from: 420 + Math.random() * 260, to: 190, length: 0.045, level: level * 0.5, type: 'triangle', attack: 0.001 });
      }
      return 1.4;
    },

    place(bus, at, level) {
      const force = Math.min(1.1, level);
      spacious(bus, 0.2);
      click(bus, at, 0.26 * force, 1050);
      strike(bus, { at, from: 250, to: 96, length: 0.085, level: 0.3 * force, type: 'triangle', attack: 0.001 });
      strike(bus, { at: at + 0.003, from: 690, to: 520, length: 0.03, level: 0.07 * force, attack: 0.001 });
      return 0.3;
    },

    thud(bus, at) {
      heartbeat(bus, at, 0.3);
      return 0.6;
    },

    timber(bus, at, level) {
      const force = Math.min(1.2, level);
      const tone = 620 + Math.random() * 420;
      spacious(bus, 0.2);
      click(bus, at, 0.22 * force, 1300 + force * 900);
      strike(bus, { at, from: tone, to: tone * 0.86, length: 0.055, level: 0.17 * force, type: 'triangle', attack: 0.001 });
      strike(bus, { at: at + 0.001, from: tone * 2.42, to: tone * 2.2, length: 0.028, level: 0.06 * force, attack: 0.001 });
      strike(bus, { at, from: 210, to: 120, length: 0.05, level: 0.14 * force, attack: 0.001 });
      return 0.2;
    },

    scrape(bus, at, level) {
      const tone = 700 + Math.random() * 500;
      air(bus, {
        at, sweep: [[0, tone], [0.13, tone * 1.35]], swell: [[0.03, 0.085 * level], [0.09, 0.06 * level], [0.15, 0]], q: 1.6,
      });
      return 0.2;
    },

    shake(bus, at) {
      spacious(bus, 0.2);
      for (let i = 0; i < 4; i += 1) {
        const late = at + i * 0.042 + Math.random() * 0.014;
        click(bus, late, 0.1 + Math.random() * 0.05, 1900 + Math.random() * 900);
        strike(bus, { at: late, from: 520 + Math.random() * 160, to: 380, length: 0.03, level: 0.05, type: 'triangle', attack: 0.001 });
      }
      return 0.4;
    },

    die(bus, at, level) {
      spacious(bus, 0.2);
      click(bus, at, 0.3 * level, 1700);
      strike(bus, { at, from: 420, to: 190, length: 0.06, level: 0.26 * level, type: 'triangle', attack: 0.001 });
      strike(bus, { at: at + 0.002, from: 1240, to: 1010, length: 0.03, level: 0.08 * level, attack: 0.001 });
      return 0.3;
    },

    launch(bus, at) {
      spacious(bus, 0.3);
      thump(bus, at, 0.4);
      air(bus, { at, sweep: [[0, 420], [0.28, 1900], [0.6, 620]], swell: [[0.02, 0.2], [0.24, 0.13], [0.62, 0]], q: 1.1 });
      strike(bus, { at: at + 0.05, from: 1180, to: 520, length: 0.6, level: 0.05, type: 'triangle', attack: 0.09 });
      return 0.8;
    },

    splash(bus, at, level) {
      spacious(bus, 0.34);
      thump(bus, at, 0.3 * level);
      air(bus, { at, sweep: [[0, 900], [0.09, 2600], [0.55, 700]], swell: [[0.012, 0.42 * level], [0.16, 0.2 * level], [0.62, 0]], q: 0.5 });
      for (let i = 0; i < 7; i += 1) {
        const late = at + 0.16 + Math.random() * 0.42;
        const tone = 700 + Math.random() * 1300;
        strike(bus, { at: late, from: tone, to: tone * 1.7, length: 0.05, level: 0.045 * level, pan: Math.random() - 0.5 });
      }
      return 1;
    },

    blast(bus, at, level) {
      spacious(bus, 0.42);
      thump(bus, at, 0.95 * level);
      strike(bus, { at, from: 150, to: 38, length: 0.42, level: 0.5 * level, attack: 0.002 });
      air(bus, { at, sweep: [[0, 2400], [0.12, 700], [0.7, 160]], swell: [[0.006, 0.6 * level], [0.18, 0.24 * level], [0.8, 0]], q: 0.4 });
      click(bus, at, 0.4 * level, 2600);
      for (let i = 0; i < 6; i += 1) click(bus, at + 0.12 + Math.random() * 0.4, 0.1 * level, 900 + Math.random() * 1500);
      return 1.2;
    },

    sink(bus, at) {
      spacious(bus, 0.4);
      strike(bus, { at, from: 210, to: 62, length: 0.95, level: 0.26, type: 'triangle', attack: 0.05 });
      air(bus, { at: at + 0.1, sweep: [[0, 500], [0.4, 260], [0.9, 700]], swell: [[0.2, 0.18], [0.6, 0.12], [1, 0]], q: 0.7 });
      for (let i = 0; i < 9; i += 1) {
        const late = at + 0.35 + i * 0.075 + Math.random() * 0.03;
        const tone = 260 + Math.random() * 380;
        strike(bus, { at: late, from: tone, to: tone * 2, length: 0.06, level: 0.07, pan: Math.random() - 0.5 });
      }
      return 1.5;
    },

    check(bus, at) {
      spacious(bus, 0.26);
      click(bus, at, 0.2, 1700);
      strike(bus, { at, from: 330, to: 208, length: 0.09, level: 0.2, type: 'triangle', attack: 0.001 });
      [[0.02, 4], [0.12, 6]].forEach(([time, step]) => chime(bus, at + time, tines[step] / 2, 0.085, 0.7));
      return 1;
    },

    refuse(bus, at) {
      [0, 0.11].forEach((time) => strike(bus, { at: at + time, from: 196, to: 150, length: 0.09, level: 0.16, type: 'triangle', attack: 0.004 }));
      return 0.3;
    },

    pebble(bus, at, level) {
      const tone = 1500 + Math.random() * 1100;
      spacious(bus, 0.2);
      click(bus, at, 0.2 * level, 3000);
      strike(bus, { at, from: tone, to: tone * 0.93, length: 0.06, level: 0.12 * level, attack: 0.001 });
      strike(bus, { at: at + 0.002, from: tone * 2.71, length: 0.03, level: 0.045 * level, attack: 0.001 });
      return 0.2;
    },

    deal(bus, at, count, apart) {
      spacious(bus, 0.12);
      for (let i = 0; i < count; i += 1) {
        const moment = at + (i * apart) / 1000 + Math.random() * 0.012;
        air(bus, {
          at: moment, sweep: [[0, 2300], [0.09, 5200]], swell: [[0.03, 0.09], [0.1, 0]], q: 0.8, pan: (Math.random() - 0.5) * 0.9,
        });
        click(bus, moment + 0.3, 0.13 + Math.random() * 0.08, 2100);
      }
      return (count * apart) / 1000 + 0.5;
    },

    chip(bus, at, level) {
      spacious(bus, 0.16);
      [0, 0.034 + Math.random() * 0.02, 0.085 + Math.random() * 0.03].forEach((after, i) => {
        const force = level * [1, 0.6, 0.3][i];
        const tone = 2700 + Math.random() * 900;
        strike(bus, { at: at + after, from: tone, length: 0.045, level: 0.05 * force, attack: 0.001 });
        strike(bus, { at: at + after, from: tone * 1.62, length: 0.026, level: 0.026 * force, attack: 0.001 });
        click(bus, at + after, 0.17 * force, 4300);
      });
      return 0.24;
    },

    riffle(bus, at) {
      spacious(bus, 0.18);
      [0, 0.72].forEach((from) => {
        for (let i = 0; i < 30; i += 1) {
          const part = i / 29;
          click(bus, at + from + part ** 0.8 * 0.46 + Math.random() * 0.006, 0.07 + 0.09 * Math.sin(part * Math.PI), 2300 + part * 1500);
        }
        air(bus, {
          at: at + from + 0.47, sweep: [[0, 1500], [0.14, 3600]], swell: [[0.05, 0.1], [0.15, 0]], q: 0.8,
        });
      });
      click(bus, at + 1.4, 0.26, 1700);
      return 1.6;
    },

    flip(bus, at, isUp) {
      spacious(bus, 0.12);
      air(bus, {
        at, sweep: isUp ? [[0, 1700], [0.16, 4600]] : [[0, 4200], [0.16, 1500]], swell: [[0.06, 0.13], [0.17, 0]], q: 0.8,
      });
      click(bus, at + 0.19, 0.24, isUp ? 2700 : 1900);
      return 0.3;
    },

    complete(bus, at) {
      spacious(bus, 0.5);
      [-0.6, 0.6].forEach((pan) => air(bus, {
        at, sweep: [[0, 500], [0.8, 3200], [1.3, 900]], swell: [[0.7, 0.08], [1.3, 0]], q: 0.6, pan,
      }));
      [0, 2, 4, 5, 7, 9].forEach((step, i) => chime(bus, at + i * 0.13, tines[step] / 2, 0.07, 1.1, i * 0.24 - 0.6));
      return 0.9 + this.arrive(bus, at + 0.86);
    },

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

  function rest() {
    clearTimeout(sleep);
    sleep = setTimeout(() => {
      playing.forEach((bus) => bus.disconnect());
      playing.clear();
      context.suspend().catch(() => {});
    }, Math.max(10, quietAt - context.currentTime) * 1000);
  }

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
