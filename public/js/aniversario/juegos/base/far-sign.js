const WEB = 2;

export function createSign(link, {
  names, showTurn, say, sound,
}) {
  const { seat } = link;
  const friend = names[1 - seat];
  let shown;
  let wasNear = link.isNear;

  function noteOf({ who, note }, isBig) {
    const turn = who === seat ? 'Te toca' : who === WEB ? 'Le toca a la web' : `Le toca a ${friend}`;
    const parts = isBig ? [note] : [turn, note];
    if (link.trouble) parts.push(link.trouble);
    else if (link.isNear === false) {
      if (!link.hasCome) parts.push(link.isLater ? `${friend} no puede ahora. La partida queda guardada` : `Esperando a ${friend}`);
      else parts.push(`${friend} no está en la mesa`);
    }
    return parts.filter(Boolean).join('. ');
  }
  function refresh() {
    if (shown?.who !== undefined) {
      const { who, title, isBig } = shown;
      showTurn({
        ...shown, title: title ?? (who === seat ? 'Te toca' : who === WEB ? undefined : `Le toca a ${friend}`), note: noteOf(shown, isBig), away: link.isNear === false ? 1 - seat : undefined,
      });
    }
    if (link.isNear && !wasNear) {
      sound.play('fit', 0.7);
      say(`${friend} está en la mesa.`);
    }
    wasNear = link.isNear;
  }

  return {
    friend,
    refresh,
    show(now) {
      shown = now;
      if (now.who === undefined) showTurn(now);
      else refresh();
    },
  };
}
