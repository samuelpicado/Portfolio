const REACH = 1.2;

export function createHands(stage, group, { sound, reducedMotion }) {
  let session;
  let listen = {};
  let press;
  let buttons = [];
  let apart = 0;
  let between;
  let heed = () => {};
  const fingers = new Map();

  const isLive = () => session === stage.session;
  const spotOf = (event) => {
    const { left, top } = group.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };

  function nearest(list, { x, y }) {
    let found;
    let least = Infinity;
    list.forEach((option) => {
      const low = stage.project(option.x, option.y, option.z ?? 0);
      const high = option.tall ? stage.project(option.x, option.y + (option.lean ?? 0), (option.z ?? 0) + option.tall) : low;
      const size = stage.perUnit(option.x, option.y, option.z ?? 0);
      const [acrossX, acrossY] = [high.x - low.x, high.y - low.y];
      const length = acrossX ** 2 + acrossY ** 2;
      const part = length ? Math.min(1, Math.max(0, ((x - low.x) * acrossX + (y - low.y) * acrossY) / length)) : 0;
      const away = Math.hypot(x - low.x - acrossX * part, y - low.y - acrossY * part) - part * 0.01;
      const reach = Math.max((option.r ?? 0.5) * size * REACH, 21);
      if (away < reach && away / reach < least) [least, found] = [away / reach, option];
    });
    return found;
  }

  function show(options, focus) {
    const held = document.activeElement;
    const wasInside = group.contains(held);
    buttons.forEach((button) => button.remove());
    buttons = options.map((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', option.label);
      button.option = option;
      const { x, y } = stage.project(option.x, option.y + (option.lean ?? 0) / 2, (option.z ?? 0) + (option.tall ?? 0) / 2);
      const size = Math.max(28, stage.perUnit(option.x, option.y) * (option.r ?? 0.5) * 2);
      Object.assign(button.style, { left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px` });
      return button;
    });
    group.append(...buttons);
    const next = buttons.find(({ option }) => option.id === focus) ?? buttons[0];
    if (wasInside || held === document.body || held === null) next?.focus({ preventScroll: true });
  }

  function end() {
    listen = {};
    group.style.cursor = '';
    press = undefined;
    show([]);
  }

  const spreadOf = () => {
    const [one, other] = [...fingers.values()];
    return Math.hypot(one.x - other.x, one.y - other.y);
  };
  const betweenOf = () => {
    const [one, other] = [...fingers.values()];
    return { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 };
  };
  group.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') {
      if (event.isPrimary) fingers.clear();
      fingers.set(event.pointerId, spotOf(event));
    }
    if (fingers.size === 2 && listen.pinch && isLive()) {
      if (press) listen.up?.(spotOf(event), press, true);
      press = undefined;
      apart = spreadOf();
      between = betweenOf();
      return;
    }
    if (event.button || !event.isPrimary || !isLive()) return;
    sound.wake();
    press = { id: event.pointerId, kind: event.pointerType, ...spotOf(event), isFar: false };
    try { group.setPointerCapture(event.pointerId); } catch {}
    listen.down?.(press);
  });
  group.addEventListener('pointermove', (event) => {
    if (!isLive()) return;
    const now = spotOf(event);
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, now);
    if (fingers.size === 2 && listen.pinch && between) {
      const wide = spreadOf();
      const middle = betweenOf();
      listen.pinch(wide / Math.max(1, apart), middle, { x: middle.x - between.x, y: middle.y - between.y });
      apart = wide;
      between = middle;
      return;
    }
    if (press && event.pointerId === press.id) {
      if (Math.hypot(now.x - press.x, now.y - press.y) > 7) press.isFar = true;
      listen.drag?.(now, press);
    } else if (event.pointerType === 'mouse') listen.over?.(now);
  });
  const lift = (event) => {
    fingers.delete(event.pointerId);
    between = undefined;
    if (!press || event.pointerId !== press.id) return;
    const held = press;
    press = undefined;
    if (isLive()) listen.up?.(spotOf(event), held, event.type === 'pointercancel');
  };
  group.addEventListener('pointerup', lift);
  group.addEventListener('pointercancel', lift);
  group.addEventListener('wheel', (event) => {
    if (!listen.pinch || !isLive()) return;
    event.preventDefault();
    listen.pinch(Math.exp(-Math.max(-60, Math.min(60, event.deltaY)) * 0.004), spotOf(event));
  }, { passive: false });
  group.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (event.detail || !button || !isLive()) return;
    sound.wake();
    listen.key?.(button.option);
  });
  group.addEventListener('focusin', (event) => { if (event.target.option && event.target.matches(':focus-visible')) listen.focus?.(event.target.option); });
  group.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && listen.cancel?.()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const from = event.target.option;
    if (!way || !from || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (listen.nudge) {
      listen.nudge(from, way);
      return;
    }
    const start = stage.project(from.x, from.y);
    let least = Infinity;
    let next;
    buttons.forEach((button) => {
      if (button === event.target) return;
      const spot = stage.project(button.option.x, button.option.y);
      const [x, y] = [spot.x - start.x, spot.y - start.y];
      const ahead = x * way[0] + y * way[1];
      const aside = Math.abs(x * way[1]) + Math.abs(y * way[0]);
      if (ahead < 3) return;
      const cost = ahead + aside * 2.4;
      if (cost < least) [least, next] = [cost, button];
    });
    next?.focus();
  });

  return {
    end,
    heed(listener = () => {}) { heed = listener; },
    refresh() { if ((buttons.length || listen.read) && isLive()) show(listen.read?.() ?? buttons.map(({ option }) => option), document.activeElement?.option?.id); },

    pick(options, { onHover = () => {}, marks, focus, away } = {}) {
      session = stage.session;
      if (marks) stage.mark(marks);
      return new Promise((resolve) => {
        let hovered;
        const hover = (option) => {
          if (option === hovered) return;
          hovered = option;
          onHover(option);
          group.style.cursor = option ? 'pointer' : '';
        };
        const choose = (option) => {
          hover(undefined);
          end();
          resolve(option.id);
        };
        listen = {
          down: (now) => hover(nearest(options, now)),
          drag: (now) => hover(nearest(options, now)),
          over: (now) => hover(nearest(options, now)),
          up: (now, held, isLost) => {
            const option = isLost ? undefined : nearest(options, now);
            hover(undefined);
            if (option) choose(option);
            else if (away !== undefined && !isLost) choose({ id: away });
          },
          cancel() {
            if (away === undefined) return false;
            choose({ id: away });
            return true;
          },
          key: choose,
          focus: hover,
        };
        show(options, focus);
      });
    },

    roam({ over, steer, ...some }) {
      session = stage.session;
      listen = { ...some, over: (now) => { group.style.cursor = over(now); } };
      if (steer) {
        listen.nudge = (from, way) => {
          const id = steer(from, way);
          buttons.find(({ option }) => option.id === id)?.focus({ preventScroll: true });
        };
      }
      show(some.read());
    },

    slide({ read, onTake, onMove, onDrop, onKey, onNudge }) {
      session = stage.session;
      let isHeld = false;
      const again = () => show(read().items, document.activeElement?.option?.id);
      listen = {
        read: () => read().items,
        down(now) {
          const option = nearest(read().spots, now);
          isHeld = Boolean(option);
          if (!option) return;
          group.style.cursor = 'grabbing';
          onTake(option, stage.onLevel(now.x, now.y));
        },
        drag(now, held) { if (isHeld && held.isFar) onMove(stage.onLevel(now.x, now.y)); },
        over(now) { group.style.cursor = nearest(read().spots, now) ? 'grab' : ''; },
        up(now, held, isLost) {
          group.style.cursor = '';
          if (!isHeld) return;
          isHeld = false;
          onDrop(!held.isFar && !isLost);
          again();
        },
        key(option) {
          onKey(option);
          again();
        },
        nudge(option, way) {
          onNudge(option, way);
          again();
        },
      };
      show(read().items);
    },

    move({
      sources, targetsOf, pieceOf, rise = 0.5, marksFor, auto = () => undefined, onMiss = () => {},
    }) {
      session = stage.session;
      return new Promise((resolve) => {
        let from;
        let targets = [];
        let aimed;
        let seen;
        let wasHeld = false;
        let isFresh = false;
        const rest = () => stage.mark(marksFor(undefined, sources));
        const look = (target) => {
          if (!from || target === seen) return;
          seen = target;
          stage.mark(marksFor(from, targets, target));
        };
        const put = (isQuick) => {
          if (!from) return;
          const piece = pieceOf(from.id);
          const { home } = piece.userData;
          stage.hop(piece, home, { duration: isQuick ? 130 : 240, arc: 0 });
          from = undefined;
          targets = [];
        };
        const take = (option, isKey) => {
          if (from === option) return;
          put(true);
          from = option;
          seen = undefined;
          targets = targetsOf(option.id);
          const piece = pieceOf(option.id);
          piece.userData.home ??= piece.position.toArray();
          const { home } = piece.userData;
          stage.hop(piece, [home[0], home[1], home[2] + rise], { duration: 150, arc: 0 });
          sound.play('pick');
          heed({ from: option.id });
          stage.mark(marksFor(option, targets));
          if (isKey || group.contains(document.activeElement)) show([...targets, ...sources.filter((some) => some !== option)], targets[0]?.id);
          else show([...targets, ...sources.filter((some) => some !== option)]);
        };
        const finish = (target, isDragged) => {
          const { id } = from;
          group.style.cursor = '';
          end();
          stage.mark([]);
          resolve({ from: id, to: target.id, isDragged });
        };
        const drop = () => {
          put(false);
          heed({});
          rest();
          show(sources);
        };
        const allNow = () => (from ? [...targets, ...sources] : sources);
        listen = {
          down(now) {
            aimed = nearest(allNow(), now);
            wasHeld = Boolean(from) && aimed === from;
            isFresh = Boolean(aimed) && !targets.includes(aimed);
            if (isFresh) take(aimed);
          },
          drag(now, held) {
            if (!from || !isFresh || !held.isFar || reducedMotion.matches) return;
            const piece = pieceOf(from.id);
            const { home } = piece.userData;
            const spot = stage.onLevel(now.x, now.y, home[2] + rise * 0.6);
            piece.userData.hop = undefined;
            piece.position.set(spot.x, spot.y, home[2] + rise);
            heed({ from: from.id, x: spot.x, y: spot.y });
            group.style.cursor = 'grabbing';
            look(nearest(targets, now));
            stage.stir();
          },
          over(now) {
            const option = nearest(allNow(), now);
            const isTarget = targets.includes(option);
            group.style.cursor = isTarget ? 'pointer' : option ? 'grab' : '';
            look(isTarget ? option : undefined);
          },
          up(now, held, isLost) {
            group.style.cursor = '';
            if (!from) return;
            const target = isLost || (isFresh && !held.isFar) ? undefined : held.isFar && isFresh ? nearest(targets, now) : targets.find((some) => some === aimed);
            if (target) {
              finish(target, held.isFar && isFresh);
              return;
            }
            const only = !isLost && isFresh && !held.isFar && auto(targets);
            if (only) finish(only, false);
            else if (held.isFar || wasHeld || !aimed) {
              const isMiss = !isLost && !wasHeld && nearest([from], now) !== from;
              drop();
              if (isMiss) onMiss();
            }
          },
          key(option) {
            if (from && targets.includes(option)) finish(option, false);
            else {
              take(option, true);
              const only = auto(targets);
              if (only) finish(only, false);
            }
          },
          cancel() {
            if (!from) return false;
            drop();
            return true;
          },
        };
        rest();
        show(sources);
      });
    },
  };
}
