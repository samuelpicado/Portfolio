const PLACE = 'aniversario-juegos';
const DEFAULTS = ['Rosa', 'Plata'];
const LONGEST = 16;

export function createScore(known = []) {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(PLACE)) ?? {}; } catch {}
  const book = { names: [], wins: [0, 0], best: {}, choices: {}, ...kept };
  const save = () => { try { localStorage.setItem(PLACE, JSON.stringify(book)); } catch {} };
  const usual = (i) => known[i] || DEFAULTS[i];
  const nameOf = (i) => book.names[i] || usual(i);

  return {
    usual,
    get names() { return [0, 1].map(nameOf); },
    get isNamed() { return Boolean(book.isNamed || known.length === 2); },
    get wins() { return [...book.wins]; },
    rename(names) {
      book.names = names.map((name, i) => {
        const clean = name.trim().replace(/\s+/g, ' ').slice(0, LONGEST);
        return clean === usual(i) ? '' : clean;
      });
      book.isNamed = true;
      save();
    },
    win(i) {
      book.wins[i] += 1;
      save();
    },
    clear() {
      book.wins = [0, 0];
      save();
    },
    isBest(key, value) {
      const before = book.best[key];
      if (before !== undefined && before <= value) return { isNew: false, before };
      book.best[key] = value;
      save();
      return { isNew: before !== undefined, before };
    },
    choice: (game, field) => book.choices[game]?.[field],
    choose(game, choices) {
      book.choices[game] = { ...book.choices[game], ...choices };
      save();
    },
  };
}
