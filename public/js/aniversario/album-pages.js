import { dice } from './dice.js';
import { printRatio, readDay } from './photos.js';

// What goes on each page of the album: the photos in the order they were taken,
// a chapter for each year, and a place for each print on the paper.
//
// Page 0 is the first one, at the right. From there on, odd pages are at the
// left and even ones at the right, and each sheet has two: 2i and 2i + 1.
// Chapters always start at the left, so that they open a spread.

// The paper, in its own units. Everything on it is measured in these.
export const PAPER = { width: 1000, height: 1247 };
const EDGE = { spine: 104, outside: 74, top: 98, bottom: 58 };
const CAPTION = 92;
const GAP = 34;
// Between a print and the one under it, in a column: words in two lines, and a tape
const UNDER = 152;
const MOST = 4;
const COMFORT = 2.4;

const YEARS = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo', 'Noveno', 'Décimo'];
const TABS = ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

export const isLeft = (page) => page % 2 === 1;
// How many sheets are at the left when that page is in sight
export const sheetsBefore = (page) => Math.floor((page + 1) / 2);

// ---------------------------------------------------------------------------
// 1. Chapters: years together when that day is known, and if not, plain years
// ---------------------------------------------------------------------------
function yearOf(day, start) {
  if (!day) return Infinity;
  if (!start) return day.getFullYear();
  const early = day.getMonth() - start.getMonth() || day.getDate() - start.getDate();
  return Math.max(-1, day.getFullYear() - start.getFullYear() - (early < 0 ? 1 : 0));
}

function nameOf(year, start) {
  if (year === Infinity) return { name: 'Sin fecha', tab: 'más' };
  if (!start) return { name: String(year), tab: String(year) };
  if (year < 0) return { name: 'Antes de todo', tab: 'antes' };
  return YEARS[year] ? { name: `${YEARS[year]} año`, tab: TABS[year] } : { name: `Año ${year + 1}`, tab: String(year + 1) };
}

function divide(photos, start) {
  const dated = photos.map((photo, i) => ({ photo, day: readDay(photo.date), i }))
    .sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity) || a.i - b.i);
  const chapters = [];
  dated.forEach((item) => {
    const year = yearOf(item.day, start);
    if (chapters.at(-1)?.year !== year) chapters.push({ year, ...nameOf(year, start), items: [] });
    chapters.at(-1).items.push(item);
  });
  return chapters;
}

// ---------------------------------------------------------------------------
// 2. How many photos go on each page. After the title page there has to be an odd
//    number of them, so that the next chapter starts at the left too.
// ---------------------------------------------------------------------------
function deal(items, roll) {
  const total = items.length;
  let pages = Math.max(1, Math.round((total / COMFORT - 1) / 2) * 2 + 1);
  while (pages * MOST < total) pages += 2;
  while (pages > total && pages > 1) pages -= 2;
  let best;
  let highest = -Infinity;
  for (let attempt = 0; attempt < 70; attempt += 1) {
    const counts = Array.from({ length: pages }, (_, i) => Math.floor(((i + 1) * total) / pages) - Math.floor((i * total) / pages));
    for (let swap = 0; attempt && swap < pages; swap += 1) {
      const [from, to] = [Math.floor(roll(0, pages)), Math.floor(roll(0, pages))];
      if (from === to || counts[from] < 2 || counts[to] >= MOST) continue;
      counts[from] -= 1;
      counts[to] += 1;
    }
    let score = roll();
    let at = 0;
    counts.forEach((count, i) => {
      const page = items.slice(at, at + count);
      const next = items[at + count];
      at += count;
      if (counts[i - 1] === count) score -= 1.1;
      // Favorites get more room, and the photos of one day stay together.
      if (page.some(({ photo }) => photo.favorite)) score += 4 - count * 1.6;
      if (next?.day && +next.day === +(page.at(-1)?.day ?? 0)) score -= 0.8;
      if (count === MOST) score -= 0.9;
    });
    if (score > highest) [best, highest] = [counts, score];
  }
  return best;
}

// ---------------------------------------------------------------------------
// 3. Where each print goes: in rows, or in two columns, in the way that leaves the
//    photos bigger, and then each one a bit out of place
// ---------------------------------------------------------------------------
const ROWS = {
  1: [[1]], 2: [[2], [1, 1]], 3: [[1, 2], [2, 1], [3], [1, 1, 1]], 4: [[2, 2], [1, 2, 1], [1, 3], [3, 1]],
};
const COLUMNS = { 1: [], 2: [], 3: [[1, 2], [2, 1]], 4: [[2, 2]] };
const WIDTH = PAPER.width - EDGE.spine - EDGE.outside;
const TALL = PAPER.height - EDGE.top - EDGE.bottom;

const sum = (values) => values.reduce((total, value) => total + value, 0);
const cut = (list, counts) => {
  let at = 0;
  return counts.map((count) => list.slice(at, at += count));
};

// Both give the boxes of the prints, over a space of WIDTH x TALL. `side` says
// which way they go when there is room left.
function inRows(rows, side) {
  const full = rows.map((row) => (WIDTH - GAP * (row.length - 1)) / sum(row));
  const free = TALL - rows.length * CAPTION - GAP * (rows.length - 1);
  const scale = Math.min(1, free / sum(full));
  // What is left goes between the rows.
  const air = (free - sum(full) * scale) / (rows.length + 1);
  let y = air * 0.9;
  return rows.flatMap((row, i) => {
    const height = full[i] * scale;
    const loose = WIDTH - sum(row) * height - GAP * (row.length - 1);
    // One after the other, to one side and to the other one
    const way = i % 2 ? side : -side;
    const step = row.length > 1 ? Math.min(air * (rows.length > 1 ? 0.42 : 0.7), height * 0.17) : 0;
    let x = loose * (row.length > 1 ? 0.5 : 0.5 + way * 0.36);
    const boxes = row.map((ratio, column) => {
      const box = { x, y: y + step * (column % 2 ? 1 : -1) * way, width: ratio * height, height };
      x += box.width + GAP;
      return box;
    });
    y += height + CAPTION + GAP + air;
    return boxes;
  });
}

function inColumns(columns) {
  const [first, second] = columns.map((column) => ({
    share: sum(column.map((ratio) => 1 / ratio)), extra: (column.length - 1) * UNDER,
  }));
  // As tall one as the other one, if they fit
  const width = ((WIDTH - GAP) * second.share + second.extra - first.extra) / (first.share + second.share);
  const height = Math.min(TALL - CAPTION, width * first.share + first.extra);
  const widths = [first, second].map(({ share, extra }) => (height - extra) / share);
  const loose = WIDTH - GAP - sum(widths);
  const top = (TALL - CAPTION - height) * 0.45;
  return columns.flatMap((column, i) => {
    let y = top;
    return column.map((ratio) => {
      const box = { x: loose * 0.5 + (i ? widths[0] + GAP : 0), y, width: widths[i], height: widths[i] / ratio };
      y += box.height + UNDER;
      return box;
    });
  });
}

function compose(items, left, roll) {
  const ratios = items.map(({ photo }) => printRatio(photo));
  const side = roll() < 0.5 ? 1 : -1;
  const ways = [
    ...ROWS[items.length].map((counts) => inRows(cut(ratios, counts), side)),
    ...COLUMNS[items.length].map((counts) => inColumns(cut(ratios, counts))),
  ].map((boxes) => {
    const areas = boxes.map(({ width, height }) => (width > 0 ? width * height : -Infinity));
    return { boxes, score: Math.min(...areas) * 4 + sum(areas) / areas.length + roll(0, 14000) };
  });
  const { boxes } = ways.reduce((one, other) => (other.score > one.score ? other : one));
  const from = left ? EDGE.outside : EDGE.spine;
  const holds = roll() < 0.5 ? 'corners' : 'tape';
  return items.map(({ photo, day }, i) => {
    const { x, y, width, height } = boxes[i];
    return {
      photo,
      day,
      x: from + x + width / 2,
      y: EDGE.top + y + height / 2,
      width: width * 0.965,
      height: height * 0.965,
      lean: roll(0.006, 0.034) * (roll() < 0.5 ? -1 : 1),
      hold: photo.favorite ? 'corners' : holds,
    };
  });
}

// ---------------------------------------------------------------------------
// 4. The whole book
// ---------------------------------------------------------------------------
const best = (items) => items.find(({ photo }) => photo.favorite) ?? items.find(({ photo }) => photo.width > photo.height) ?? items[0];

export function arrange(photos, together) {
  const start = readDay(together);
  const roll = dice(photos.length * 37 + 11);
  const chapters = divide(photos, start);
  const items = chapters.flatMap((chapter) => chapter.items);
  const dated = items.filter(({ day }) => day);
  const pages = [{
    kind: 'first', photo: best(items)?.photo, years: Boolean(start), count: photos.length, from: dated[0]?.day, to: dated.at(-1)?.day,
  }];
  // Where to find each photo, in the order of the album
  const places = [];
  chapters.forEach((chapter) => {
    const days = chapter.items.filter(({ day }) => day);
    chapter.page = pages.length;
    pages.push({
      kind: 'chapter', chapter, photo: best(chapter.items).photo, count: chapter.items.length, from: days[0]?.day, to: days.at(-1)?.day,
    });
    let at = 0;
    let month;
    deal(chapter.items, roll).forEach((count) => {
      const page = pages.length;
      const some = chapter.items.slice(at, at + count);
      at += count;
      const prints = compose(some, isLeft(page), roll);
      const own = some[0].day && some[0].day.getFullYear() * 12 + some[0].day.getMonth();
      pages.push({ kind: 'photos', chapter, prints, seed: Math.floor(roll(1, 1e6)), month: own !== month ? some[0].day : undefined });
      month = own;
      prints.forEach((print) => places.push({ page, print }));
    });
  });
  pages.push({ kind: 'last' });
  const sheets = pages.length / 2;
  // The title is on the back of this sheet, and its tab goes there too.
  chapters.forEach((chapter) => {
    chapter.sheet = sheetsBefore(chapter.page) - 1;
    chapter.depth = chapter.sheet / sheets;
  });
  return { pages, chapters, places, sheets };
}
