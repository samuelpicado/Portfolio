const RISE = 0.3;
const FOLLOWING = 170;
const NEWS = Symbol('news');
const steady = (part) => part;
const same = (one, other) => JSON.stringify(one) === JSON.stringify(other);
const fits = (legal, move) => (typeof legal === 'object' ? Object.keys(legal).every((key) => same(legal[key], move[key])) : legal === move);
const plain = (move) => (typeof move === 'object' ? { from: move.from, to: move.to, path: move.path } : move);

export async function playFar(game, ctx, { press }) {
  const { rules } = game;
  const {
    stage, hands, sound, say, names, link, setBar, showTurn, showCard, hideCard, reducedMotion, coatsOf, namesOf,
  } = ctx;
  const { seat } = link;
  const other = names[1 - seat];
  let {
    id, state, turns, played, step,
  } = link.match;
  let before;
  let held;
  let asked;
  let barText;
  let wasNear = link.isNear;
  let isOver = false;
  const skin = game.create(ctx, state);
  const way = skin.way ?? 1;
  const seatOf = (side) => (side === undefined ? undefined : rules.seatOf?.(state, side) ?? side);
  const white = rules.seatOf ? seatOf(0) : undefined;
  skin.set(state, played);

  function noteOf(isMine) {
    const { last, step: known } = link.match;
    const turn = isMine ? 'Te toca' : `Le toca a ${other}`;
    const isRefused = last.kind === 'refuse' && last.by !== seat && known === step;
    if (link.trouble) return link.trouble;
    const isAway = link.isNear === false;
    if (isAway && !link.hasCome) return link.isLater ? `${other} no puede ahora. La partida queda guardada` : `${isMine ? 'Te toca. ' : ''}Esperando a ${other}`;
    return [
      isAway && !isMine ? `${turn}, que no está en la mesa` : turn,
      skin.note?.(state, before),
      isRefused ? `${other} prefiere no deshacer` : isAway && isMine ? `${other} no está en la mesa` : '',
    ].filter(Boolean).join('. ');
  }
  function showBar() {
    const { canUndo, asking } = link.match;
    const text = isOver || !canUndo[seat] ? '' : asking === seat ? `Esperando a ${other}` : 'Pedir deshacer';
    if (text === barText) return;
    barText = text;
    setBar({ buttons: text ? [{ id: 'undo', label: text, isOff: asking === seat }] : [] });
  }
  function refresh() {
    if (isOver) return;
    const who = seatOf(state.side);
    showTurn({
      mode: 'versus', who, note: noteOf(who === seat), white, away: link.isNear === false ? 1 - seat : undefined,
    });
    showBar();
    if (link.isNear && !wasNear) {
      sound.play('fit', 0.7);
      say(`${other} está en la mesa.`);
    }
    wasNear = link.isNear;
    answerUndo();
  }
  async function answerUndo() {
    const { asking, step: known } = link.match;
    if (asking !== 1 - seat) {
      if (asked !== undefined) hideCard();
      asked = undefined;
      return;
    }
    if (asked === known) return;
    asked = known;
    const said = await showCard({
      title: `${other} quiere deshacer`, text: 'Se quitaría su última jugada, y lo que vino después.', buttons: [['undo-yes', 'Deshacer'], ['undo-no', 'Mejor no']],
    });
    if (asked !== known || !said) return;
    asked = undefined;
    link.reply(said === 'undo-yes');
  }
  function watchUndo() {
    press('undo').then(() => {
      link.askUndo();
      watchUndo();
    });
  }

  function putBack() {
    if (held) stage.hop(held, held.userData.home, { duration: 200, arc: 0 });
    held = undefined;
  }
  function follow({ from, at }) {
    if (isOver || seatOf(state.side) === seat) return;
    const piece = skin.pieceAt?.(from);
    if (piece !== held) putBack();
    if (!piece) return;
    held = piece;
    piece.userData.home ??= piece.position.toArray();
    const [x, y, z] = piece.userData.home;
    const goal = at ? [at[0] * way, at[1] * way] : [x, y];
    stage.hop(piece, [...goal, z + RISE], { duration: FOLLOWING, arc: 0, ease: steady });
  }

  hands.heed(({ from, x, y }) => link.touch({ from, ...(x !== undefined && { at: [x * way, y * way].map((value) => Math.round(value * 100) / 100) }) }));
  link.follow(refresh, follow);
  watchUndo();

  for (;;) {
    const over = rules.verdict(state);
    if (over) {
      isOver = true;
      showTurn({ mode: 'versus' });
      hideCard();
      setBar();
      hands.end();
      const { at = [0, 0] } = await skin.end(state, over);
      await stage.wait(reducedMotion.matches ? 200 : 650);
      link.finish();
      return {
        winner: seatOf(over.winner), text: skin.tell(over, state, over.winner), at, coat: coatsOf[over.winner ?? 0], names: namesOf,
      };
    }
    const isMine = seatOf(state.side) === seat;
    const moves = rules.moves(state);
    refresh();
    say([isMine ? 'Te toca.' : `Le toca a ${other}.`, skin.note?.(state, before)].filter(Boolean).join(' '));
    const news = link.news().then(() => NEWS);
    let move = NEWS;
    if (!isMine) await news;
    else if (skin.isForced?.(moves)) {
      [move] = moves;
      await stage.wait(reducedMotion.matches ? 200 : 700);
    } else move = await Promise.race([skin.ask(state, moves), news]);

    before = state;
    if (move !== NEWS) {
      const legal = moves.find((some) => fits(some, move));
      const next = rules.play(state, legal);
      const end = rules.verdict(next);
      turns += next.side === state.side ? 0 : 1;
      played = [plain(legal)];
      step += 1;
      link.play({
        move: legal, state: next, turns, played, turn: seatOf(next.side), over: end && { winner: seatOf(end.winner) ?? null },
      });
      await skin.show(state, move, next);
      state = next;
      continue;
    }

    const { match, isGone, isOther, isForced, by } = link.take();
    if (isGone || isOther) {
      hands.end();
      return { isGone, by, match };
    }
    const legal = !isForced && match.last.kind === 'move' && match.step === step + 1 ? moves.find((some) => same(some, match.last.move)) : undefined;
    const next = legal === undefined ? undefined : rules.play(state, legal);
    if (isMine) hands.end();
    if (next && same(next, match.state)) {
      held = undefined;
      showBar();
      await skin.show(state, legal, next);
      state = next;
    } else {
      held = undefined;
      sound.play('paper', 0.24, 0.5);
      before = undefined;
      state = match.state;
      skin.set(state, match.played);
    }
    ({ turns, played, step } = match);
  }
}
