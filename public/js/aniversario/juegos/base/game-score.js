const PLACE = 'aniversario-juegos';
const DEFAULTS = ['Rosa', 'Plata'];

export function createScore(known = []) {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(PLACE)) ?? {}; } catch {}
  const book = {
    wins: Array.isArray(kept.wins) ? {} : kept.wins ?? {}, best: kept.best ?? {}, choices: kept.choices ?? {},
  };
  const save = () => { try { localStorage.setItem(PLACE, JSON.stringify(book)); } catch {} };
  const winsIn = (game) => book.wins[game] ?? [0, 0];

  return {
    names: DEFAULTS.map((name, i) => known[i] || name),
    winsIn,
    get wins() { return Object.values(book.wins).reduce(([one, other], [more, much]) => [one + more, other + much], [0, 0]); },
    win(game, who) {
      const wins = [...winsIn(game)];
      wins[who] += 1;
      book.wins[game] = wins;
      save();
    },
    clear() {
      book.wins = {};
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
