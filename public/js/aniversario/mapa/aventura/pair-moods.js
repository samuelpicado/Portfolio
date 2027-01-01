import { clamp, mix } from './pair-acts.js';
import { bell, hold, LIKING, PAIRED, REPLIES, SOLO, SOUNDS, STROLL } from './pair-gestures.js';

const SLEEPY = 26;
const isVoice = (name) => ['bostezo', 'canto', 'oh', 'risa', 'ah', 'duda', 'susurro', 'hola', 'uy', 'mua', 'ronquido'].includes(name);

const FEEL = {
  walk: (p, [him, her], time) => {
    him.mouth = Math.sin(time * 0.9) > -0.3 ? 'smile' : 'flat';
    her.mouth = Math.sin(time * 1.3) > 0.2 ? 'laugh' : 'smile';
    her.brow = 0.3;
  },
  bridge: (p, [him, her]) => {
    const on = p > 0.16 && p < 0.82;
    him.mouth = on ? 'flat' : 'smile';
    him.brow = on ? -0.3 : 0.4;
    her.mouth = on ? 'flat' : 'laugh';
    her.brow = on ? -0.6 : 0.4;
    if (p > 0.84) her.emote = 'wow';
  },
  plane: (p, [him, her]) => {
    if (p < 0.21) {
      her.brow = -0.2;
      him.brow = p > 0.1 ? 0.6 : 0.2;
      if (p > 0.12) him.emote = 'ask';
      return;
    }
    him.mouth = p < 0.34 ? 'oh' : 'laugh';
    him.joy = p > 0.44 && p < 0.7;
    him.brow = 0.9;
    her.mouth = 'laugh';
    her.brow = 0.8;
    her.joy = p > 0.36 && p < 0.74;
    if (p > 0.44 && p < 0.7) her.emote = 'heart';
  },
  boat: (p, [him, her], time) => {
    if (p < 0.21) {
      her.brow = -0.2;
      him.brow = p > 0.1 ? 0.6 : 0.2;
      return;
    }
    him.mouth = Math.sin(time * 2.6) > 0 ? 'oh' : 'smile';
    him.gape = 0.6;
    her.mouth = Math.sin(time * 1.1) > 0 ? 'laugh' : 'smile';
    her.joy = Math.sin(time * 0.7) > 0.4;
    her.brow = 0.5;
    if (p > 0.42 && p < 0.7) him.emote = 'note';
    if (p > 0.52 && p < 0.66) her.emote = 'heart';
  },
  launch: (p, [him, her]) => {
    if (p > 0.2 && p < 0.4) Object.assign(him, { mouth: 'flat', brow: -0.8 });
    if (p >= 0.4 && p < 0.72) Object.assign(him, { mouth: 'oh', brow: 1, gape: 1.4 });
    if (p >= 0.72 && p < 0.94) Object.assign(him, { mouth: 'flat', emote: 'dizzy', shut: 0.45 });
    if (p > 0.28 && p < 0.7) Object.assign(her, { mouth: 'laugh', joy: p > 0.4, brow: 0.7 });
  },
  spool: (p, [him, her], time) => {
    if (p < 0.26 || p > 0.8) return;
    him.mouth = 'flat';
    him.brow = 0.6 + Math.sin(time * 5) * 0.3;
    her.mouth = Math.sin(time * 2.2) > 0.3 ? 'oh' : 'laugh';
    her.brow = 0.9;
  },
  zip: (p, both) => {
    if (p > 0.12 && p < 0.25) both.forEach((own) => Object.assign(own, { mouth: 'flat', brow: -0.5 }));
    if (p < 0.25 || p > 0.8) return;
    Object.assign(both[0], { mouth: 'laugh', joy: p > 0.4, brow: 0.9 });
    Object.assign(both[1], { mouth: p < 0.45 ? 'oh' : 'laugh', gape: 1.3, brow: 1 });
  },
  heart: (p, both) => both.forEach((own) => {
    own.mouth = 'laugh';
    if (p > 0.92) own.joy = true;
  }),
};

const blank = () => ({
  head: [0, 0, 0], body: [0, 0, 0], free: [0, 0, 0], hair: [0, 0, 0], bend: [0, 0], eyes: [0, 0], feet: [], holds: [], hold: undefined,
  lift: 0, squash: 0, crouch: 0, turn: 0, toward: 0, aside: 0, brow: 0, shut: 0, gape: 1, flare: 0, perk: 0, link: 0, fist: 0, look: 0, level: 0,
  quirk: 0, pose: 0, joy: false, isOne: false, puff: false, mouth: 'smile', emote: undefined,
});
const ADDED = ['lift', 'squash', 'crouch', 'turn', 'toward', 'aside', 'flare', 'perk', 'link', 'fist'];
const LISTS = ['head', 'body', 'free', 'hair', 'bend', 'eyes'];
const WORDS = ['quirk', 'joy', 'isOne', 'puff', 'mouth', 'emote', 'gape', 'shut'];

function blend(mood, gesture, level) {
  ADDED.forEach((name) => { mood[name] += gesture[name] * level; });
  mood.brow = mix(mood.brow, gesture.brow, level);
  LISTS.forEach((name) => gesture[name].forEach((value, i) => { mood[name][i] += value * level; }));
  mood.feet = gesture.feet.map((spot) => spot?.map((value) => value * level));
  const faded = (spot) => spot && [...spot.slice(0, 4), spot[4] * level];
  mood.hold = faded(gesture.hold);
  mood.holds = gesture.holds.map(faded);
  if (level > 0.5) WORDS.forEach((name) => { mood[name] = gesture[name]; });
}

export function perform(mood, play, t, time, who, level = 1) {
  const gesture = blank();
  play(gesture, t, time, who);
  blend(mood, gesture, level);
}

export function createMoods() {
  let now;
  let fade = 0;
  let next = 1.6;
  let turn = 0;
  let quiet = 0;
  let slept = 0;
  let woke = -9;
  let liked = -1;
  let snores = -1;
  let strolled = 0;
  let nextStroll = 0.7;
  let wish;
  const replies = [undefined, undefined];
  const answered = [0, 0];
  const said = [];
  const say = (who, name, level = 1) => said.push(isVoice(name) ? { kind: 'say', who, name, level } : { kind: 'foley', who, list: [[name, { level }]] });
  const start = (name, [long, play], time, who) => ({ name, long, play, since: time, was: 0, who, isOver: false });
  const inTurn = (list, step) => Object.keys(list)[step % Object.keys(list).length];

  function choose(time, stop, at) {
    turn += 1;
    if (turn % 7 === 3) {
      wish = turn % 14 === 3 ? 'hug' : 'five';
      return undefined;
    }
    if (liked !== at && (stop.kind === 'moment' || stop.kind === 'place')) {
      liked = at;
      return start('admire', PAIRED.admire, time);
    }
    const favourite = stop.kind === 'moment' && turn % 4 === 0 && LIKING[stop.detail?.kind];
    if (favourite || turn % 2 === 0) {
      const name = favourite || ['laugh', 'kiss', 'dance', 'secret', 'point', 'mirror', 'sway'][(turn / 2 + at) % 7 | 0];
      return start(name, PAIRED[name], time);
    }
    const who = ((turn - 1) / 2 + at) % 2;
    const name = inTurn(SOLO[who], (turn - 1) / 2 + at * 3);
    return start(name, SOLO[who][name], time, who);
  }

  const rouse = (time) => {
    if (slept <= 0.5 || time - woke <= 2) return;
    woke = time;
    [0, 1].forEach((who) => say(who, 'uy', 0.9));
  };

  return {
    said: () => said.splice(0),
    wished() {
      const asked = wish;
      wish = undefined;
      return asked;
    },
    reply(who, time) {
      if (replies[who] && time - replies[who].since < replies[who].long * 0.7) return false;
      const name = inTurn(REPLIES[who], answered[who]);
      answered[who] += 1;
      replies[who] = start(name, REPLIES[who][name], time, who);
      return true;
    },
    hush() { replies.fill(undefined); },
    isReplying: () => replies.some(Boolean),
    stir(time) {
      quiet = 0;
      rouse(time);
    },
    calm(time) {
      if (now) now.isOver = true;
      next = time + 2.4;
      quiet = 0;
    },
    move({ time, seconds, still, rest, isBusy, isStrolling, stop, at, act, p, haste }) {
      const moods = [blank(), blank()];
      moods.forEach((mood, who) => { mood.pose = Math.floor(time / 8.5 + who * 0.47) + at + who; });
      const settled = Math.min(...rest);
      if (settled < 0.5) FEEL[act]?.(p, moods, time);
      if (haste > 0.9 && settled < 0.5) moods.forEach((mood) => Object.assign(mood, { mouth: 'oh', brow: 1 }));
      if (still) return moods;
      const voice = (own, t) => {
        (SOUNDS[own.name] ?? []).forEach(([when, who, name, level]) => { if (when > own.was && when <= t) say(who, name, level); });
        own.was = t;
      };
      const isCalm = settled > 0.985 && !isBusy;
      quiet = isCalm ? quiet + seconds : 0;
      const tired = quiet > SLEEPY && !replies.some(Boolean) ? 1 : 0;
      slept += (tired - slept) * (1 - Math.exp(-seconds * (tired ? 1.1 : 9)));
      if (!isCalm) rouse(time);
      strolled = isStrolling && !isBusy ? strolled + seconds : 0;
      if (now) {
        const isOut = now.isStroll ? !isStrolling || isBusy : !isCalm || tired;
        if (isOut) now.isOver = true;
        fade = now.isOver ? fade * Math.exp(-seconds * 11) : 1;
        if (time - now.since > now.long || fade < 0.03) {
          now = undefined;
          next = time + 1.3 + ((turn * 0.618) % 1) * 1.9;
          nextStroll = 1.1 + ((turn * 0.382) % 1) * 1.8;
          strolled = 0;
        }
      } else if (isCalm && !tired && time > next) now = choose(time, stop, at);
      else if (strolled > nextStroll) {
        turn += 1;
        const name = turn % 2 ? 'hands' : inTurn(STROLL, 1 + ((turn / 2 + at) % (Object.keys(STROLL).length - 1)));
        now = { ...start(name, STROLL[name], time), isStroll: true };
      } else if (!isCalm || tired) next = Math.max(next, time + 0.7);
      if (now) {
        const t = clamp((time - now.since) / now.long);
        if (!now.isOver) voice(now, t);
        const level = now.isOver ? fade : 1;
        moods.forEach((mood, who) => {
          if (now.who === undefined || now.who === who) {
            perform(mood, now.play, t, time, who, level);
          } else {
            mood.look = hold(t, 0.2, 0.8) * level;
            mood.brow = 0.35 * mood.look;
          }
          mood.level = level;
        });
      }
      replies.forEach((own, who) => {
        if (!own) return;
        const t = (time - own.since) / own.long;
        if (t >= 1 || t < 0) {
          replies[who] = undefined;
          return;
        }
        voice(own, t);
        perform(moods[who], own.play, t, time, who);
        moods[who].level = 1;
        moods[1 - who].look = Math.max(moods[1 - who].look, hold(t, 0.2, 0.8));
      });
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
      const waking = (time - woke) / 0.9;
      if (waking >= 0 && waking <= 1) {
        moods.forEach((mood, who) => {
          mood.lift = Math.max(mood.lift, bell(clamp(waking * 1.8 - who * 0.12)) * 0.26);
          Object.assign(mood, { mouth: 'oh', brow: 1, shut: 0, gape: 1.2, perk: bell(waking), emote: who ? undefined : 'wow' });
        });
      }
      return moods;
    },
  };
}
