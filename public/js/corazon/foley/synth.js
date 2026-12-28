export const RATE = 44100;
const TAU = Math.PI * 2;
const at60 = 6.9078;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const ask = (value, t) => (typeof value === 'function' ? value(t) : value);

export function dice(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createFilter() {
  let [one, two, g, k, a] = [0, 0, 0, 1, 0];
  return {
    tune(frequency, q = 0.7) {
      g = Math.tan((Math.PI * clamp(frequency, 20, RATE * 0.46)) / RATE);
      k = 1 / q;
      a = 1 / (1 + g * (g + k));
    },
    run(value) {
      const high = value - two;
      const band = a * (one + g * high);
      const low = two + g * band;
      one = 2 * band - one;
      two = 2 * low - two;
      return [low, band * k, value - band * k - low];
    },
  };
}

export function createTake(seconds, seed) {
  const size = Math.ceil(seconds * RATE);
  const tape = new Float32Array(size);
  const random = dice(seed);
  const some = (from, to) => from + (to - from) * random();
  const spot = (time) => Math.max(0, Math.round(time * RATE));

  function ring(at, modes, { level = 1, hard = 0.6, on = tape } = {}) {
    const contact = 0.0016 * (1 - hard) ** 2 + 0.00004;
    const from = spot(at);
    modes.forEach(([frequency, gain, long]) => {
      if (frequency > 17000) return;
      const amount = (level * gain) / Math.sqrt(1 + (2.2 * frequency * contact) ** 4);
      if (amount < 0.0004) return;
      const turn = (TAU * frequency) / RATE;
      const fall = Math.exp(-at60 / (long * RATE));
      const [twice, square] = [2 * Math.cos(turn) * fall, fall * fall];
      let [before, now] = [0, Math.sin(turn) * amount];
      const end = Math.min(on.length, from + Math.ceil(long * RATE * 1.15));
      for (let i = from; i < end; i += 1) {
        on[i] += now;
        [before, now] = [now, twice * now - square * before];
      }
    });
  }

  function hiss(at, { length, level = 1, low = 200, high = 6000, q = 0.7, rise = 0.12, bend = 2, shape, on = tape }) {
    const [floor, roof] = [createFilter(), createFilter()];
    const [from, many] = [spot(at), Math.round(length * RATE)];
    for (let i = 0; i < many && from + i < on.length; i += 1) {
      const t = i / many;
      if (i % 24 === 0) {
        floor.tune(ask(low, t), q);
        roof.tune(ask(high, t), q);
      }
      const swell = shape ? shape(t) : t < rise ? t / rise : (1 - (t - rise) / (1 - rise)) ** bend;
      on[from + i] += roof.run(floor.run(random() * 2 - 1)[2])[0] * swell * level;
    }
  }

  function thump(at, { from = 150, to = 62, length = 0.12, level = 1, rise = 0.003 }) {
    const [start, many] = [spot(at), Math.round(length * RATE * 1.2)];
    let turn = 0;
    for (let i = 0; i < many && start + i < size; i += 1) {
      const time = i / RATE;
      turn += (TAU * (to + (from - to) * Math.exp((-time * 9) / length))) / RATE;
      tape[start + i] += Math.sin(turn) * level * Math.min(1, time / rise) * Math.exp((-time * at60) / length) * (1 - i / many);
    }
  }

  function crackle(at, { length, rate, level = 1, low = 1500, high = 6500, short = 0.0025, spread = (t) => Math.sin(Math.PI * t) ** 0.6, heavy = 0.75, hard = 0.95 }) {
    let time = 0;
    while (time < length) {
      time += -Math.log(1 - random() * 0.999) / rate;
      const t = time / length;
      if (t >= 1) return;
      const swell = spread(t);
      if (random() < swell) {
        const force = Math.min(1, 0.07 * (random() + 0.004) ** -heavy);
        const tone = low * (high / low) ** random();
        ring(at + time, [[tone, 1, short * some(0.7, 2.6)], [tone * some(1.35, 1.9), 0.55, short * some(0.5, 1.6)]], { level: level * force * (0.4 + swell * 0.6), hard });
      }
    }
  }

  function bubble(at, { wide, level = 1, rise = 0.1 }) {
    const radius = wide / 2000;
    const tone = 3.26 / radius;
    const damp = 0.13 / radius + 0.0072 * radius ** -1.5;
    const [start, many] = [spot(at), Math.min(size, Math.round((at60 / damp) * RATE))];
    let turn = 0;
    for (let i = 0; i < many && start + i < size; i += 1) {
      const time = i / RATE;
      turn += (TAU * tone * (1 + rise * damp * time)) / RATE;
      tape[start + i] += Math.sin(turn) * level * Math.exp(-damp * time) * Math.min(1, time / 0.0008);
    }
  }

  function pluck(at, { tone, level = 1, length = 0.8, soft = 0.5, dull = 0.2 }) {
    const many = Math.max(4, Math.round(RATE / tone));
    const line = new Float32Array(many);
    let [last, calm] = [0, 0];
    for (let i = 0; i < many * 2; i += 1) {
      last += (random() * 2 - 1 - last) * (1 - soft);
      calm += (last - calm) * (1 - soft);
      if (i >= many) line[i - many] = calm;
    }
    const most = line.reduce((top, value) => Math.max(top, Math.abs(value)), 1e-6);
    const keep = Math.exp(-at60 / (length * tone));
    const start = spot(at);
    let [k, held] = [0, 0];
    for (let i = 0; i < length * RATE * 1.1 && start + i < size; i += 1) {
      const value = line[k];
      held += (value - held) * (1 - dull);
      line[k] = held * keep;
      tape[start + i] += (value / most) * level;
      k = (k + 1) % many;
    }
  }

  function through(at, length, push, modes, level = 1) {
    const dry = new Float32Array(Math.round(length * RATE));
    push(dry);
    const start = spot(at);
    modes.forEach(([frequency, gain, long]) => {
      const turn = (TAU * frequency) / RATE;
      const fall = Math.exp(-at60 / (long * RATE));
      const [twice, square, feed] = [2 * Math.cos(turn) * fall, fall * fall, (1 - fall * fall) * Math.sin(turn) * gain * level * 8];
      let [older, old] = [0, 0];
      for (let i = 0; start + i < size && i < dry.length + long * RATE; i += 1) {
        const now = twice * old - square * older + (dry[i] ?? 0) * feed;
        tape[start + i] += now;
        [older, old] = [old, now];
      }
    });
  }

  function drag(at, { length, pace, level = 1, modes, grit = 0.3, shape = (t) => Math.sin(Math.PI * t) }) {
    through(at, length, (dry) => {
      let next = 0;
      while (next < dry.length - 2) {
        const t = next / dry.length;
        const force = shape(t) * some(1 - grit, 1);
        dry[Math.floor(next)] += force;
        dry[Math.floor(next) + 1] -= force * 0.7;
        next += (RATE / ask(pace, t)) * some(1 - grit, 1 + grit);
      }
    }, modes, level);
  }

  function voice(at, { length, pitch, mouth, level = 1, breath = 0.05, buzz = 0, wobble = 0.012, shape }) {
    const throats = [0, 1, 2].map(createFilter);
    const [comb, air] = [createFilter(), createFilter()];
    comb.tune(2600, 1.4);
    air.tune(3000, 0.6);
    const [start, many] = [spot(at), Math.round(length * RATE)];
    const late = random() * 9;
    let [phase, was] = [0, 0];
    for (let i = 0; i < many && start + i < size; i += 1) {
      const [t, time] = [i / many, i / RATE];
      if (i % 32 === 0) mouth(t).forEach(([tone, q], k) => throats[k]?.tune(tone, q));
      const tone = pitch(t) * (1 + wobble * Math.sin(TAU * 5.4 * time + late) + 0.006 * Math.sin(TAU * 13.7 * time));
      const step = tone / RATE;
      phase += step;
      if (phase >= 1) phase -= 1;
      const edge = phase < step ? -((phase / step - 1) ** 2) : phase > 1 - step ? ((phase - 1) / step + 1) ** 2 : 0;
      const saw = 1 - 2 * phase + edge;
      was += (saw - was) * 0.22;
      const wind = air.run(random() * 2 - 1)[1] * breath;
      const source = was * 0.8 + wind;
      const [a, b, c] = throats.map((throat, k) => throat.run(source)[1] * [1, 0.62, 0.34][k]);
      const plain = a + b + c + was * 0.06;
      const rattle = buzz ? comb.run(Math.max(0, plain) ** 1.4 * (0.6 + random() * 0.8))[1] * buzz : 0;
      const swell = shape ? shape(t) : Math.min(1, t / 0.12, (1 - t) / 0.3);
      tape[start + i] += (plain + rattle) * Math.max(0, swell) * level;
    }
  }

  function finish({ peak = 0.9, loud = 0.2, drive = 0, floor = 45, fade = 0.006 } = {}) {
    const keep = Math.exp((-TAU * floor) / RATE);
    let [last, held] = [0, 0];
    for (let i = 0; i < size; i += 1) {
      held = tape[i] - last + keep * held;
      last = tape[i];
      tape[i] = drive ? Math.tanh(held * (1 + drive)) / (1 + drive * 0.5) : held;
    }
    const tail = Math.round(fade * RATE);
    for (let i = 0; i < tail; i += 1) tape[size - 1 - i] *= i / tail;
    const window = Math.round(0.05 * RATE);
    let [most, sum, best] = [1e-6, 0, 1e-9];
    for (let i = 0; i < size; i += 1) {
      most = Math.max(most, Math.abs(tape[i]));
      sum += tape[i] ** 2 - (i >= window ? tape[i - window] ** 2 : 0);
      best = Math.max(best, sum);
    }
    const gain = Math.min(peak / most, loud / Math.sqrt(best / window));
    for (let i = 0; i < size; i += 1) tape[i] *= gain;
    return tape;
  }

  return { tape, random, some, ring, hiss, thump, crackle, bubble, pluck, through, drag, voice, finish };
}

export function weave(seconds, fold, seed, paint) {
  const [size, over] = [Math.round(seconds * RATE), Math.round(fold * RATE)];
  const { tape } = createTake(seconds + fold, seed);
  paint(tape, dice(seed + 17), seconds + fold);
  const loop = tape.slice(0, size);
  for (let i = 0; i < over; i += 1) {
    const t = (i / over) * Math.PI * 0.5;
    loop[i] = tape[i] * Math.sin(t) + tape[size + i] * Math.cos(t);
  }
  return loop;
}

const SIEVE = [-0.0312, 0, 0.2812, 0.5, 0.2812, 0, -0.0312];
export function halve(tape) {
  const many = Math.floor(tape.length / 2);
  const half = new Float32Array(many);
  for (let i = 0; i < many; i += 1) {
    for (let k = 0; k < 7; k += 1) half[i] += (tape[(i * 2 + k - 3 + tape.length) % tape.length] ?? 0) * SIEVE[k];
  }
  return half;
}

export function createNoise(random) {
  const [floor, roof] = [createFilter(), createFilter()];
  return {
    tune(low, high, q = 0.6) {
      floor.tune(low, q);
      roof.tune(high, q);
    },
    next: () => roof.run(floor.run(random() * 2 - 1)[2])[0],
  };
}
