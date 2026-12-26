const WIN = 1e6;

export function search(rules, state, { depth: deepest, time, noise = 0, slip = 0 }) {
  const all = rules.moves(state);
  if (all.length < 2) return all[0];
  if (Math.random() < slip) return all[Math.floor(Math.random() * all.length)];
  const stop = performance.now() + time;
  let nodes = 0;
  let isLate = false;

  function look(now, depth, low, high) {
    nodes += 1;
    if (!(nodes & 255) && performance.now() > stop) isLate = true;
    const over = rules.verdict(now);
    if (over) return over.winner === undefined ? 0 : over.winner === now.side ? WIN + depth : -WIN - depth;
    const isQuiet = depth <= 0 && !rules.isLoud?.(now);
    if (isLate || isQuiet || depth < -6) return now.side ? -rules.value(now) : rules.value(now);
    let best = -Infinity;
    for (const move of rules.moves(now)) {
      const next = rules.play(now, move);
      const value = next.side === now.side ? look(next, depth - 1, Math.max(low, best), high) : -look(next, depth - 1, -high, -Math.max(low, best));
      if (value > best) best = value;
      if (best >= high) break;
    }
    return best;
  }

  let choice = all[0];
  for (let depth = 0; depth < deepest; depth += 1) {
    let best = -Infinity;
    let found = choice;
    for (const move of [choice, ...all.filter((some) => some !== choice)]) {
      const next = rules.play(state, move);
      const floor = noise ? -Infinity : best;
      const value = (next.side === state.side ? look(next, depth, floor, Infinity) : -look(next, depth, -Infinity, -floor)) + (Math.random() - 0.5) * noise;
      if (isLate) break;
      if (value > best) [best, found] = [value, move];
    }
    if (isLate) break;
    choice = found;
    if (Math.abs(best) > WIN / 2) break;
  }
  return choice;
}
