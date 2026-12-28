import { clamp, mix, smooth, span } from './pair-acts.js';

const TAU = Math.PI * 2;
const SLEEPY = 26;
const bell = (t) => Math.sin(clamp(t) * Math.PI);
const hold = (t, rise = 0.2, fall = 0.8) => Math.min(smooth(clamp(t / rise)), 1 - smooth(clamp((t - fall) / (1 - fall))));

const SOLO = [
  {
    hat: [2.3, (g, t) => {
      const e = hold(t, 0.22, 0.74);
      g.free = [-0.35 * e, 2.5 * e, 0.42 * e];
      g.hat = [0.045 * e, 0, Math.sin(t * 34) * 0.2 * hold(t, 0.3, 0.66)];
      g.head[0] = -0.12 * e;
      g.brow = 0.7 * e;
      g.mouth = t < 0.7 ? 'flat' : 'smile';
      g.squash = 0.55 * bell(span(t, 0.7, 0.86));
    }],
    yawn: [3, (g, t) => {
      const e = hold(t, 0.34, 0.68);
      g.free = [-0.2 * e, 2.3 * e, 0.12 * e];
      g.head[0] = -0.34 * e;
      g.head[2] = 0.1 * e;
      g.squash = -0.6 * e;
      g.shut = e;
      g.brow = 0.8 * e;
      g.mouth = e > 0.3 ? 'oh' : 'flat';
      g.gape = 1 + e * 0.5;
    }],
    hum: [3.6, (g, t, time) => {
      const e = hold(t, 0.12, 0.9);
      const beat = Math.sin(time * 6.4);
      g.body[2] = beat * 0.07 * e;
      g.head[2] = -beat * 0.12 * e;
      g.head[0] = Math.abs(Math.sin(time * 6.4)) * 0.09 * e;
      g.foot = Math.max(0, Math.sin(time * 12.8)) * 0.42 * e;
      g.shut = e > 0.8 ? 1 : 0;
      g.joy = e > 0.8;
      g.emote = 'note';
    }],
    lookout: [2.8, (g, t) => {
      const e = hold(t, 0.16, 0.84);
      g.free = [-1.9 * e, -0.5 * e, 0.1 * e];
      g.head[1] = Math.sin(t * TAU) * 0.8 * e;
      g.body[1] = Math.sin(t * TAU) * 0.22 * e;
      g.lift = 0.05 * e;
      g.brow = -0.5 * e;
      g.mouth = t > 0.76 ? 'smile' : 'flat';
      g.emote = t > 0.7 ? 'wow' : undefined;
    }],
  },
  {
    twirl: [2, (g, t) => {
      const e = hold(t, 0.2, 0.78);
      g.turn = smooth(span(t, 0.12, 0.8)) * TAU * 2;
      g.free = [0, 1.32 * e, 0.12 * e];
      g.lift = bell(span(t, 0.12, 0.8)) * 0.17;
      g.squash = 0.6 * bell(span(t, 0, 0.16)) + 0.5 * bell(span(t, 0.78, 0.96)) - 0.3 * e;
      g.joy = e > 0.4;
      g.mouth = 'laugh';
    }],
    refold: [2.5, (g, t) => {
      const down = smooth(span(t, 0.06, 0.3)) * (1 - smooth(span(t, 0.5, 0.56)));
      const spring = t > 0.54 ? Math.sin((t - 0.54) * 44) * Math.exp(-(t - 0.54) * 11) : 0;
      g.squash = down * 3.1 - spring * 2.4;
      g.shut = down > 0.5 ? 1 : 0;
      g.lift = t > 0.52 ? bell(span(t, 0.52, 0.72)) * 0.24 : 0;
      g.free = [0, bell(span(t, 0.5, 0.86)) * 1.9, 0];
      g.brow = t > 0.5 ? bell(span(t, 0.5, 0.9)) : -down * 0.6;
      g.mouth = t > 0.5 && t < 0.8 ? 'oh' : t < 0.5 ? 'flat' : 'laugh';
      g.puff = t > 0.27 && t < 0.31;
    }],
    peek: [2.6, (g, t) => {
      const e = hold(t, 0.2, 0.82);
      g.head[2] = 0.46 * e * Math.sign(Math.cos(t * TAU));
      g.body[2] = -0.12 * e * Math.sign(Math.cos(t * TAU));
      g.brow = 0.6 * e;
      g.free = [-0.7 * e, 0.24 * e, 0];
      g.shut = Math.abs(t - 0.5) < 0.05 ? 1 : 0;
    }],
    pat: [2.2, (g, t, time) => {
      const e = hold(t, 0.18, 0.82);
      g.body[0] = 0.2 * e;
      g.head[0] = 0.3 * e;
      g.head[1] = Math.sin(t * TAU) * 0.3 * e;
      g.free = [(-0.55 + Math.sin(time * 17) * 0.24) * e, 0.05 * e, 0.06 * e];
      g.isOne = true;
      g.puff = Math.sin(time * 17) > 0.96;
      g.mouth = 'flat';
    }],
    flutter: [2.4, (g, t, time) => {
      const e = hold(t, 0.16, 0.84);
      g.free = [0, (1.35 + Math.sin(time * 26) * 0.6) * e, 0.1 * e];
      g.lift = bell(t) ** 0.8 * 0.34;
      g.body[2] = Math.sin(time * 5) * 0.09 * e;
      g.brow = 0.8 * e;
      g.joy = e > 0.6;
      g.mouth = 'laugh';
    }],
  },
];

const PAIRED = {
  laugh: [2.8, (g, t, time, who) => {
    const e = hold(t, 0.14, 0.84);
    g.toward = 0.62 * e;
    g.lift = Math.abs(Math.sin(time * 11 + who)) * 0.045 * e;
    g.body[0] = (who ? 0.12 : -0.08) * e;
    g.head[0] = -0.18 * e + Math.sin(time * 22) * 0.04 * e;
    g.free = [-0.9 * e, 0.1 * e, 0];
    g.joy = e > 0.5;
    g.mouth = 'laugh';
    g.emote = who && t > 0.45 ? 'heart' : undefined;
  }],
  dance: [4.8, (g, t, time, who) => {
    const e = hold(t, 0.1, 0.9);
    const beat = time * 6.2;
    const side = Math.sin(beat);
    g.body[2] = side * 0.15 * e;
    g.head[2] = -side * 0.13 * e;
    g.aside = side * 0.1 * e;
    g.lift = Math.abs(Math.cos(beat)) * 0.07 * e;
    g.free = [0, (1.5 + side * (who ? 0.75 : -0.75)) * e, 0.1 * e];
    g.turn = smooth(span(t, 0.62, 0.8)) * TAU * (who ? -1 : 1);
    g.joy = e > 0.5 && t > 0.5;
    g.mouth = 'laugh';
    g.emote = who === (t > 0.5 ? 1 : 0) ? 'note' : undefined;
  }],
  secret: [3.4, (g, t, time, who) => {
    const e = hold(t, 0.16, 0.86);
    g.toward = (who ? 0.8 : 0.36) * e;
    if (who) {
      g.body[2] = 0.2 * e;
      g.free = [-2.1 * e, -0.3 * e, 0.05 * e];
      g.isOne = true;
      g.mouth = t < 0.62 && Math.sin(time * 15) > 0 ? 'oh' : 'smile';
      g.gape = 0.6;
    } else {
      g.head[2] = -0.14 * e;
      g.brow = t > 0.46 ? e : 0.2;
      g.mouth = t > 0.7 ? 'laugh' : t > 0.46 ? 'oh' : 'smile';
      g.joy = t > 0.7 && t < 0.92;
      g.emote = t > 0.46 ? 'heart' : undefined;
    }
  }],
  admire: [3.3, (g, t, time, who) => {
    const e = hold(t, 0.2, 0.8);
    g.turn = (who ? -1 : 1) * 2.5 * e;
    g.head[0] = -0.2 * e;
    g.head[2] = (who ? 0.14 : -0.14) * e;
    g.body[2] = Math.sin(time * 2.6) * 0.03 * e;
    g.emote = t > 0.3 && t < 0.82 ? (who ? 'heart' : 'star') : undefined;
    g.mouth = 'laugh';
    g.lift = bell(span(t, 0.8, 0.96)) * 0.1;
  }],
  blow: [2.8, (g, t, time, who) => {
    const [fill, out] = [smooth(span(t, 0.08, 0.4)) * (1 - smooth(span(t, 0.42, 0.5))), hold(span(t, 0.42, 0.86), 0.1, 0.7)];
    g.body[0] = -0.16 * fill + 0.24 * out;
    g.head[0] = -0.16 * fill + 0.08 * out;
    g.squash = -0.5 * fill + 0.3 * out;
    g.mouth = 'oh';
    g.gape = 0.6 + fill * 0.7;
    g.shut = out > 0.4 ? 1 : 0;
    g.brow = fill;
    g.free = [-0.5 * out, 0.2 * out, 0];
    g.emote = t > 0.86 && who ? 'star' : undefined;
  }],
  stargaze: [3.8, (g, t, time, who) => {
    const e = hold(t, 0.18, 0.84);
    g.head[0] = -0.48 * e;
    g.head[1] = Math.sin(t * 5 + who) * 0.2 * e;
    g.free = who ? [-0.4 * e, 0.3 * e, 0] : [-2.2 * e, 0.3 * e, 0.2 * e];
    g.brow = 0.8 * e;
    g.mouth = t < 0.5 ? 'oh' : 'smile';
    g.gape = 0.7;
    g.emote = who ? undefined : 'star';
  }],
  wonder: [3, (g, t, time, who) => {
    const e = hold(t, 0.18, 0.8);
    g.head[2] = (who ? 0.24 : -0.24) * e;
    g.free = who ? [-1.9 * e, -0.7 * e, 0.05 * e] : [-1.9 * e, -0.7 * e, 0.1 * e];
    g.isOne = true;
    g.brow = (who ? 0.8 : -0.6) * e;
    g.mouth = 'flat';
    g.emote = t > 0.2 && t < 0.8 && who === (t > 0.5 ? 1 : 0) ? 'ask' : undefined;
  }],
  clap: [2.6, (g, t, time, who) => {
    const e = hold(t, 0.12, 0.86);
    const beat = Math.sin(time * 19);
    g.lift = Math.abs(Math.sin(time * 9.5 + who * 0.8)) * 0.13 * e;
    g.free = [-1.45 * e, (-0.72 + beat * 0.3) * e, 0.05 * e];
    g.joy = e > 0.5;
    g.mouth = 'laugh';
    g.emote = who === 0 && t > 0.4 ? 'wow' : undefined;
  }],
};
const LIKING = {
  chat: 'secret', velas: 'blow', estrellas: 'stargaze', candado: 'wonder', rasca: 'clap', boleto: 'clap', nota: 'admire', postal: 'admire',
};

const SOUNDS = {
  hat: [[0.2, 0, 'cloth', 0.24], [0.74, 0, 'thimble', 0.3]],
  yawn: [[0.1, 0, 'bostezo']],
  hum: [[0.08, 0, 'canto', 0.8], [0.52, 0, 'canto', 0.7]],
  lookout: [[0.7, 0, 'oh', 0.9]],
  twirl: [[0.12, 1, 'paper-slide', 0.4], [0.3, 1, 'risa', 0.8], [0.8, 1, 'paper-tick', 0.4]],
  refold: [[0.08, 1, 'paper-crumple', 0.7], [0.51, 1, 'paper-flap', 0.8], [0.55, 1, 'ah', 0.9]],
  peek: [[0.18, 1, 'duda', 0.8]],
  pat: [[0.24, 1, 'cloth', 0.3], [0.44, 1, 'cloth', 0.3], [0.62, 1, 'cloth', 0.24]],
  flutter: [[0.12, 1, 'paper-flap', 0.6], [0.24, 1, 'paper-flap', 0.6], [0.36, 1, 'paper-flap', 0.6], [0.4, 1, 'ah', 0.7], [0.48, 1, 'paper-flap', 0.5], [0.62, 1, 'paper-flap', 0.4]],
  laugh: [[0.14, 0, 'risa'], [0.3, 1, 'risa'], [0.6, 0, 'risa', 0.7]],
  dance: [[0.06, 0, 'canto', 0.8], [0.4, 1, 'canto', 0.8], [0.72, 0, 'canto', 0.7]],
  secret: [[0.18, 1, 'susurro'], [0.48, 0, 'oh', 0.8], [0.74, 0, 'risa', 0.9]],
  admire: [[0.26, 1, 'oh', 0.8], [0.44, 0, 'ah', 0.6]],
  blow: [[0.42, 0, 'blow', 0.4], [0.44, 1, 'blow', 0.26]],
  stargaze: [[0.2, 0, 'oh', 0.9], [0.5, 1, 'oh', 0.7]],
  wonder: [[0.2, 1, 'duda'], [0.54, 0, 'duda']],
  clap: [[0.1, 0, 'risa', 0.8], ...[0.2, 0.33, 0.46, 0.59, 0.72].flatMap((at, i) => [[at, i % 2, i % 2 ? 'paper-flap' : 'cloth', 0.4]])],
};
const isVoice = (name) => ['bostezo', 'canto', 'oh', 'risa', 'ah', 'duda', 'susurro'].includes(name);

const FEEL = {
  walk: (p, [felt, paper], time) => {
    felt.mouth = Math.sin(time * 1.3) > 0.2 ? 'laugh' : 'smile';
    paper.brow = 0.3;
  },
  bridge: (p, [felt, paper]) => {
    const on = p > 0.16 && p < 0.82;
    felt.mouth = on ? 'flat' : 'laugh';
    felt.brow = on ? -0.5 : 0.4;
    paper.mouth = on ? 'flat' : 'smile';
    paper.brow = on ? -0.9 : 0;
    if (p > 0.84) paper.emote = 'wow';
  },
  plane: (p, [felt]) => {
    if (p < 0.24) return;
    felt.mouth = p < 0.36 ? 'oh' : 'laugh';
    felt.joy = p > 0.4 && p < 0.72;
    felt.brow = 0.9;
    if (p > 0.44 && p < 0.7) felt.emote = 'note';
  },
  boat: (p, [felt], time) => {
    felt.mouth = Math.sin(time * 2.6) > 0 ? 'oh' : 'smile';
    felt.gape = 0.6;
    if (p > 0.42 && p < 0.7) felt.emote = 'note';
  },
  launch: (p, [felt, paper]) => {
    if (p > 0.2 && p < 0.4) Object.assign(felt, { mouth: 'flat', brow: -0.8 });
    if (p >= 0.4 && p < 0.72) Object.assign(felt, { mouth: 'oh', brow: 1, gape: 1.4 });
    if (p >= 0.72 && p < 0.94) Object.assign(felt, { mouth: 'flat', emote: 'dizzy', shut: 0.45 });
    if (p > 0.28 && p < 0.7) Object.assign(paper, { mouth: 'laugh', joy: p > 0.4, brow: 0.7 });
  },
  spool: (p, [felt, paper], time) => {
    if (p < 0.26 || p > 0.8) return;
    felt.mouth = 'flat';
    felt.brow = 0.6 + Math.sin(time * 5) * 0.3;
    paper.mouth = Math.sin(time * 2.2) > 0.3 ? 'oh' : 'laugh';
    paper.brow = 0.9;
  },
  zip: (p, [felt, paper]) => {
    if (p > 0.12 && p < 0.25) [felt, paper].forEach((own) => Object.assign(own, { mouth: 'flat', brow: -0.5 }));
    if (p < 0.25 || p > 0.8) return;
    Object.assign(felt, { mouth: 'laugh', joy: p > 0.4, brow: 0.9 });
    Object.assign(paper, { mouth: p < 0.45 ? 'oh' : 'laugh', gape: 1.3, brow: 1 });
  },
  heart: (p, [felt, paper]) => {
    felt.mouth = 'laugh';
    paper.mouth = 'laugh';
    if (p > 0.92) [felt, paper].forEach((own) => { own.joy = true; });
  },
};

const blank = () => ({
  head: [0, 0, 0], body: [0, 0, 0], free: [0, 0, 0], hat: [0, 0, 0], lift: 0, squash: 0, turn: 0, toward: 0, aside: 0, foot: 0, brow: 0, shut: 0, gape: 1, joy: false, mouth: 'smile', emote: undefined, puff: false, isOne: false, look: 0, level: 0,
});

export function createMoods() {
  let now;
  let next = 1.6;
  let turn = 0;
  let quiet = 0;
  let slept = 0;
  let woke = -9;
  let liked = -1;
  let snores = -1;
  const said = [];
  const say = (who, name, level = 1) => said.push(isVoice(name) || name === 'uy' || name === 'ronquido' ? { kind: 'say', who, name, level } : { kind: 'foley', who, list: [[name, { level }]] });
  const pick = (list) => list[turn % list.length];

  function choose(time, stop, at) {
    turn += 1;
    if (liked !== at && stop.kind === 'moment') {
      liked = at;
      return { name: 'admire', long: PAIRED.admire[0], play: PAIRED.admire[1], since: time, was: 0 };
    }
    const favourite = stop.kind === 'moment' && turn % 3 === 0 && LIKING[stop.detail?.kind];
    const isPaired = favourite || turn % 3 === 2;
    if (isPaired) {
      const name = favourite || pick(['laugh', 'secret', 'dance']);
      const [long, play] = PAIRED[name];
      return { name, long, play, since: time, was: 0 };
    }
    const who = turn % 2;
    const list = SOLO[who];
    const name = Object.keys(list)[(turn * 3 + who) % Object.keys(list).length];
    const [long, play] = list[name];
    return { name, long, play, since: time, who, was: 0 };
  }

  const rouse = (time) => {
    if (slept <= 0.5 || time - woke <= 2) return;
    woke = time;
    [0, 1].forEach((who) => say(who, 'uy', 0.9));
  };

  return {
    said: () => said.splice(0),
    stir(time) {
      quiet = 0;
      rouse(time);
    },
    calm(time) {
      now = undefined;
      next = time + 2.4;
      quiet = 0;
    },
    move({ time, seconds, still, rest, isBusy, stop, at, act, p, haste }) {
      const moods = [blank(), blank()];
      const settled = Math.min(...rest);
      if (settled < 0.5) FEEL[act]?.(p, moods, time);
      if (haste > 0.9 && settled < 0.5) moods.forEach((mood) => Object.assign(mood, { mouth: 'oh', brow: 1 }));
      if (still) return moods;
      const isCalm = settled > 0.985 && !isBusy;
      quiet = isCalm ? quiet + seconds : 0;
      const tired = quiet > SLEEPY ? 1 : 0;
      slept += (tired - slept) * (1 - Math.exp(-seconds * (tired ? 1.1 : 9)));
      if (!isCalm) rouse(time);
      if (!isCalm || tired) {
        now = undefined;
        next = time + 0.7;
      } else if (now && time - now.since > now.long) {
        now = undefined;
        next = time + 1.5 + ((turn * 0.618) % 1) * 2.2;
      } else if (!now && time > next) now = choose(time, stop, at);
      if (now) {
        const t = clamp((time - now.since) / now.long);
        (SOUNDS[now.name] ?? []).forEach(([at, who, name, level]) => { if (at > now.was && at <= t) say(who, name, level); });
        now.was = t;
        moods.forEach((mood, who) => {
          if (now.who === undefined || now.who === who) now.play(mood, t, time, who);
          else {
            mood.look = hold(t, 0.2, 0.8);
            mood.brow = 0.35 * mood.look;
          }
          mood.level = 1;
        });
      }
      const breath = Math.floor(time / 3.2);
      if (slept > 0.6 && breath !== snores) {
        snores = breath;
        say(breath % 2, 'ronquido', 0.5);
      }
      if (slept > 0.01) {
        moods.forEach((mood, who) => {
          const breath = Math.sin(time * 1.5 + who * 0.9);
          mood.head[0] = mix(mood.head[0], 0.42 + breath * 0.05, slept);
          mood.head[2] = mix(mood.head[2], who ? 0.2 : -0.2, slept);
          mood.squash += slept * (0.9 + breath * 0.14);
          mood.body[2] = (who ? 0.07 : -0.07) * slept;
          mood.shut = Math.max(mood.shut, slept > 0.4 ? 1 : 0);
          if (slept > 0.6) Object.assign(mood, { mouth: breath > 0.3 && !who ? 'oh' : 'flat', gape: 0.55, emote: who === (Math.floor(time / 3.2) % 2) ? 'sleep' : undefined });
        });
      }
      const start = (time - woke) / 0.9;
      if (start >= 0 && start <= 1) {
        moods.forEach((mood, who) => {
          mood.lift = Math.max(mood.lift, bell(clamp(start * 1.8 - who * 0.12)) * 0.26);
          Object.assign(mood, { mouth: 'oh', brow: 1, shut: 0, gape: 1.2, emote: who ? undefined : 'wow' });
        });
      }
      return moods;
    },
  };
}
