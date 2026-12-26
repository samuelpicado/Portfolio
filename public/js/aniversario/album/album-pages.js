import { dice } from '../comun/dice.js';
import { printRatio, readDay } from '../comun/photos.js';

export const PAPER = { width: 1000, height: 1247 };
const EDGE = { spine: 104, outside: 74, top: 98, bottom: 58 };
const OPENING = 262;
const GAP = 34;
const MOST = 4;
export const BIG = 5;
const GREAT = 9;
const mostOf = (count) => (count < GREAT ? 4 : count <= 20 ? 6 : count <= 54 ? 9 : 12);

const YEARS = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo', 'Noveno', 'Décimo'];
const TABS = ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

export const isLeft = (page) => page % 2 === 1;
export const sheetsBefore = (page) => Math.floor((page + 1) / 2);

const dateOf = (day) => day && day.getFullYear() * 1e4 + day.getMonth() * 100 + day.getDate();

function yearOf(day, start, dates) {
  if (!day) return Infinity;
  if (!start) return day.getFullYear();
  const early = day.getMonth() - start.getMonth() || day.getDate() - start.getDate();
  const year = day.getFullYear() - start.getFullYear() - (early < 0 ? 1 : 0);
  if (year >= 0) return year;
  return dates && dateOf(day) >= dateOf(dates) ? -1 : -2;
}

function nameOf(year, start) {
  if (year === Infinity) return { name: 'Sin fecha', tab: 'más' };
  if (!start) return { name: String(year), tab: String(year) };
  if (year < 0) return year === -1 ? { name: 'Primeras citas', tab: 'citas' } : { name: 'Antes de todo', tab: 'antes' };
  return YEARS[year] ? { name: `${YEARS[year]} año`, tab: TABS[year] } : { name: `Año ${year + 1}`, tab: String(year + 1) };
}

const monthOf = (day) => day && day.getFullYear() * 12 + day.getMonth();

function divide(photos, start, dates) {
  const dated = photos.map((photo, i) => {
    const day = readDay(photo.date);
    return { photo, day, date: dateOf(day), i };
  }).sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity) || a.i - b.i);
  const chapters = [];
  dated.forEach((item) => {
    const year = yearOf(item.day, start, dates);
    if (chapters.at(-1)?.year !== year) chapters.push({ year, ...nameOf(year, start), items: [] });
    chapters.at(-1).items.push(item);
  });
  return chapters;
}

function deal(items) {
  const total = items.length;
  const crowd = [];
  const turn = [];
  for (let i = 0; i < total;) {
    let end = i;
    while (end < total && items[end].date === items[i].date) end += 1;
    const isBig = end - i >= (items[i].day ? BIG : 20);
    for (let k = i; k < end; k += 1) {
      crowd[k] = isBig ? end - i : 0;
      turn[k] = k - i;
    }
    i = end;
  }
  const startsGreat = (i) => crowd[i] >= GREAT && !turn[i] && Boolean(items[i].day);

  function costOf(from, count) {
    const page = items.slice(from, from + count);
    if (crowd[from]) {
      const most = startsGreat(from) ? Math.round(mostOf(crowd[from]) * 0.7) : mostOf(crowd[from]);
      if (count > most || turn[from] + count > crowd[from]) return Infinity;
      return 0.6 + 2 * ((most - count) / most) ** 2;
    }
    if (count > MOST || page.some((_, k) => crowd[from + k])) return Infinity;
    const favorite = page.some(({ photo }) => photo.favorite);
    let cost = [0, favorite ? 0.3 : 1.5, 0.35, 0.25, 0.85][count];
    if (favorite) cost += (count - 1) * 0.35;
    const next = items[from + count];
    if (next?.day && next.date === page.at(-1).date) cost += 1.6;
    page.slice(1).forEach(({ day }, k) => {
      if (!day) return;
      if (monthOf(day) !== monthOf(page[k].day)) cost += 0.3;
      cost += Math.min(0.5, (day - page[k].day) / 864e5 / 240);
    });
    return cost;
  }

  const ways = Array.from({ length: total + 1 }, () => new Map());
  ways[0].set('0 0', { cost: 0 });
  for (let i = 0; i < total; i += 1) {
    for (let count = 1; count <= 12 && i + count <= total; count += 1) {
      const cost = ways[i].size ? costOf(i, count) : Infinity;
      if (cost === Infinity) continue;
      ways[i].forEach((way, key) => {
        const [odd, before] = key.split(' ').map(Number);
        const now = way.cost + cost + (before === count && !crowd[i] ? 0.3 : 0);
        const next = `${1 - odd} ${count}`;
        if (now < (ways[i + count].get(next)?.cost ?? Infinity)) ways[i + count].set(next, { cost: now, from: i, key, count });
      });
    }
  }
  const ends = [...ways[total]].sort((one, other) => one[1].cost - other[1].cost);
  let [, way] = ends.find(([key]) => key[0] === '1') ?? ends[0];
  const isEven = !ends.some(([key]) => key[0] === '1');
  const counts = [];
  while (way.count) {
    counts.unshift(way.count);
    way = ways[way.from].get(way.key);
  }
  if (isEven) counts.push(0);
  return counts.map((count, page) => {
    const from = counts.slice(0, page).reduce((sum, value) => sum + value, 0);
    return { items: items.slice(from, from + count), crowd: crowd[from] ?? 0, opens: count > 0 && startsGreat(from) };
  });
}

const COLUMNS = { 3: [[1, 2], [2, 1]], 4: [[2, 2]] };
const WIDTH = PAPER.width - EDGE.spine - EDGE.outside;

const sum = (values) => values.reduce((total, value) => total + value, 0);
const cut = (list, counts) => {
  let at = 0;
  return counts.map((count) => list.slice(at, at += count));
};

const known = new Map();
function rowsOf(count) {
  if (!known.has(count)) {
    const least = count > 6 ? 2 : 1;
    const all = [];
    const add = (left, row) => {
      if (!left) all.push(row);
      for (let some = least; some <= Math.min(4, left); some += 1) add(left - some, [...row, some]);
    };
    add(count, []);
    known.set(count, all);
  }
  return known.get(count);
}

function inRows(rows, { side, tall, caption, gap, loose: free }) {
  const full = rows.map((row) => (WIDTH - gap * (row.length - 1)) / sum(row));
  const room = tall - rows.length * caption - gap * (rows.length - 1);
  const scale = Math.min(1, room / sum(full));
  const air = (room - sum(full) * scale) / (rows.length + 1);
  let y = air * 0.9;
  return rows.flatMap((row, i) => {
    const height = full[i] * scale;
    const loose = WIDTH - sum(row) * height - gap * (row.length - 1);
    const way = i % 2 ? side : -side;
    const step = row.length > 1 ? free * Math.min(air * (rows.length > 1 ? 0.42 : 0.7), height * 0.17) : 0;
    let x = loose * (row.length > 1 ? 0.5 : 0.5 + way * 0.36);
    const boxes = row.map((ratio, column) => {
      const box = { x, y: y + step * (column % 2 ? 1 : -1) * way, width: ratio * height, height };
      x += box.width + gap;
      return box;
    });
    y += height + caption + gap + air;
    return boxes;
  });
}

function inColumns(columns, { tall, caption }) {
  const under = caption + 60;
  const [first, second] = columns.map((column) => ({
    share: sum(column.map((ratio) => 1 / ratio)), extra: (column.length - 1) * under,
  }));
  const width = ((WIDTH - GAP) * second.share + second.extra - first.extra) / (first.share + second.share);
  const height = Math.min(tall - caption, width * first.share + first.extra);
  const widths = [first, second].map(({ share, extra }) => (height - extra) / share);
  const loose = WIDTH - GAP - sum(widths);
  const top = (tall - caption - height) * 0.45;
  return columns.flatMap((column, i) => {
    let y = top;
    return column.map((ratio) => {
      const box = { x: loose * 0.5 + (i ? widths[0] + GAP : 0), y, width: widths[i], height: widths[i] / ratio };
      y += box.height + under;
      return box;
    });
  });
}

function compose(items, left, roll, { opens, sameDay }) {
  const count = items.length;
  const ratios = items.map(({ photo }) => printRatio(photo));
  const isDense = count > MOST;
  const titled = items.some(({ photo }) => photo.title);
  const caption = count > 6 ? 12 : isDense ? (titled ? 54 : 14) : titled ? (sameDay ? 72 : 92) : sameDay ? 24 : 62;
  const top = opens ? OPENING : EDGE.top;
  const plan = {
    side: roll() < 0.5 ? 1 : -1, tall: PAPER.height - top - EDGE.bottom, caption, gap: isDense ? 24 : GAP, loose: isDense ? 0.4 : 1,
  };
  const ways = [
    ...rowsOf(count).map((counts) => inRows(cut(ratios, counts), plan)),
    ...(COLUMNS[count] ?? []).map((counts) => inColumns(cut(ratios, counts), plan)),
  ].map((boxes) => {
    const areas = boxes.map(({ width, height }) => (width > 0 ? width * height : -Infinity));
    const liked = sum(areas.filter((_, i) => items[i].photo.favorite));
    return { boxes, score: Math.min(...areas) * 4 + sum(areas) / count + (isDense ? liked * 0.4 : 0) + roll(0, isDense ? 3000 : 14000) };
  });
  const { boxes } = ways.reduce((one, other) => (other.score > one.score ? other : one));
  const from = left ? EDGE.outside : EDGE.spine;
  const holds = roll() < 0.5 ? 'corners' : 'tape';
  const most = isDense ? 0.016 : 0.034;
  return items.map(({ photo, day }, i) => {
    const { x, y, width, height } = boxes[i];
    return {
      photo,
      day,
      x: from + x + width / 2,
      y: top + y + height / 2,
      width: width * (isDense ? 0.98 : 0.965),
      height: height * (isDense ? 0.98 : 0.965),
      lean: roll(0.005, most) * (roll() < 0.5 ? -1 : 1),
      hold: photo.favorite ? 'corners' : holds,
      says: count > 6 ? '' : isDense || sameDay ? 'title' : 'all',
    };
  });
}

const best = (items) => items.find(({ photo }) => photo.favorite) ?? items.find(({ photo }) => photo.width > photo.height) ?? items[0];

function seedOf(items) {
  let seed = 7;
  items.forEach(({ photo }) => {
    [...String(photo.id ?? photo.title ?? photo.source)].forEach((letter) => { seed = (seed * 31 + letter.charCodeAt(0)) % 2147483646; });
  });
  return seed + 1;
}

export function arrange(photos, { juntos, saliendo } = {}) {
  const start = readDay(juntos);
  const chapters = divide(photos, start, readDay(saliendo));
  const items = chapters.flatMap((chapter) => chapter.items);
  const dated = items.filter(({ day }) => day);
  const pages = [{
    kind: 'first', photo: best(items)?.photo, years: Boolean(start), count: photos.length, from: dated[0]?.day, to: dated.at(-1)?.day,
  }];
  const places = [];
  chapters.forEach((chapter) => {
    const days = chapter.items.filter(({ day }) => day);
    chapter.page = pages.length;
    pages.push({
      kind: 'chapter', chapter, photo: best(chapter.items).photo, count: chapter.items.length, from: days[0]?.day, to: days.at(-1)?.day,
    });
    let month;
    let date;
    deal(chapter.items).forEach(({ items: some, crowd, opens }) => {
      const page = pages.length;
      const seed = seedOf(some);
      const day = some[0]?.day;
      const sameDay = Boolean(day) && some.length > 1 && some.every((item) => item.date === some[0].date);
      const prints = some.length ? compose(some, isLeft(page), dice(seed), { opens, sameDay: sameDay || crowd > 0 }) : [];
      pages.push({
        kind: 'photos',
        chapter,
        prints,
        seed,
        opens: opens ? { day, count: crowd } : undefined,
        day: !opens && day && (sameDay || crowd) ? day : undefined,
        goesOn: crowd > 0 && date === some[0].date,
        month: day && !sameDay && !crowd && monthOf(day) !== month ? day : undefined,
      });
      month = monthOf(some.at(-1)?.day);
      date = some.at(-1)?.date;
      prints.forEach((print) => places.push({ page, print }));
    });
  });
  pages.push({ kind: 'last' });
  const sheets = pages.length / 2;
  chapters.forEach((chapter) => {
    chapter.sheet = sheetsBefore(chapter.page) - 1;
    chapter.depth = chapter.sheet / sheets;
  });
  return { pages, chapters, places, sheets };
}
