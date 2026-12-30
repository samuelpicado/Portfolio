import { pickWords } from './sketch-words.js';

export const MOST_LETTERS = 2;
const LATE = 0.6;
const ARTICLES = /^(?:el|la|los|las|un|una|unos|unas|lo|al|del)\s+/;

export const wordOf = (entry) => entry.split('|')[0];

export function beginSketch({
  level = 'normal', rounds = '6', time = '90', mode = 'team',
}, first, own, random) {
  return {
    f: {
      first, mode, time: Number(time), words: pickWords({ level, rounds: Number(rounds), own }, random),
    },
    n: 0,
  };
}

const plain = (text) => text.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const core = (text) => plain(text).replace(ARTICLES, '').replace(/ /g, '');
const single = (text) => text.replace(/(?:es|s)$/, '');

function apart(one, other) {
  let row = Array.from({ length: other.length + 1 }, (_, i) => i);
  for (let i = 1; i <= one.length; i += 1) {
    const next = [i];
    for (let k = 1; k <= other.length; k += 1) {
      next[k] = Math.min(next[k - 1] + 1, row[k] + 1, row[k - 1] + (one[i - 1] === other[k - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[other.length];
}

export function weighGuess(guess, entry) {
  const said = core(guess);
  if (!said) return 'none';
  let isNear = false;
  for (const option of entry.split('|')) {
    const word = core(option);
    if (said === word || single(said) === single(word)) return 'hit';
    const far = apart(said, word);
    if (far === 1 && word.length >= 6) return 'hit';
    if (far <= (word.length >= 7 ? 2 : 1) && word.length >= 4) isNear = true;
    const parts = plain(option).split(' ').filter((part) => part.length > 3);
    if (parts.length > 1 && parts.some((part) => plain(guess).split(' ').some((some) => single(some) === single(part)))) isNear = true;
  }
  return isNear ? 'near' : 'miss';
}

const isLetter = (char) => /[\p{L}\p{N}]/u.test(char);
export function blanksOf(entry, round, letters, isOpen = false) {
  const chars = [...wordOf(entry)];
  const spots = chars.flatMap((char, i) => (isLetter(char) ? [i] : []));
  const given = new Set();
  if (letters > 0) given.add(spots[0]);
  if (letters > 1 && spots.length > 2) given.add(spots[1 + ((round * 7 + spots.length * 3) % (spots.length - 1))]);
  return chars.map((char, i) => ({ char, isGap: !isLetter(char), isShown: isOpen || given.has(i) }));
}

const numbered = (flat, head) => Object.keys(flat).filter((key) => key.startsWith(head)).map((key) => [Number(key.slice(head.length)), flat[key]]).sort((one, other) => one[0] - other[0]);
export const strokesOf = (flat, round) => flat[`d${round}`] ?? numbered(flat, `s${round}.`).map(([, code]) => code);
export const nextStroke = (flat, round) => (numbered(flat, `s${round}.`).at(-1)?.[0] ?? -1) + 1;
export const guessesOf = (flat, round) => numbered(flat, `g${round}.`).map(([i, text]) => ({ i, text, warm: flat[`w${round}.${i}`] }));

export function heartsOf(flat, round) {
  const hit = flat[`h${round}`];
  if (!hit) return 0;
  const { time } = flat.f;
  return Math.max(1, 3 - (flat[`l${round}`] ?? 0) - Number(time > 0 && hit.t > time * 1000 * LATE));
}

export function readSketch(flat) {
  const { first, words, time, mode } = flat.f;
  const round = flat.n ?? 0;
  const drawerOf = (some) => (first + some) % 2;
  const isOver = round >= words.length;
  const chosen = flat[`c${round}`];
  const isDone = Boolean(flat[`h${round}`] || flat[`o${round}`]);
  const points = [0, 0];
  let hits = 0;
  words.forEach((_, some) => {
    const hearts = heartsOf(flat, some);
    if (!hearts) return;
    hits += 1;
    points[1 - drawerOf(some)] += hearts;
    if (mode === 'versus') points[drawerOf(some)] += 1;
  });
  return {
    round, rounds: words.length, time: time * 1000, mode, drawer: drawerOf(round), drawerOf, points, hits,
    phase: isOver ? 'end' : chosen === undefined ? 'pick' : isDone ? 'done' : 'draw',
    options: words[round], entry: chosen === undefined ? undefined : words[round]?.[chosen],
    letters: flat[`l${round}`] ?? 0, spent: flat[`t${round}`] ?? 0, isHit: Boolean(flat[`h${round}`]), out: flat[`o${round}`],
    hearts: heartsOf(flat, round), total: points[0] + points[1],
  };
}

export function closing(flat, round, drawing) {
  const set = { [`d${round}`]: drawing, n: round + 1 };
  Object.keys(flat).forEach((key) => { if (['s', 'g', 'w'].some((head) => key.startsWith(`${head}${round}.`))) set[key] = null; });
  return set;
}
export function winnerOf({ points: [one, other], mode }) {
  return mode === 'versus' && one !== other ? Number(other > one) : undefined;
}
