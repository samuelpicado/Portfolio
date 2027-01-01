import { createDie, throwDie } from '../base/table-dice.js';
import { FINE } from '../../comun/sharpness.js';
import {
  arcProfile, drawHeart, lathe, scatter, settle, sheet, THREE, tray, trayPieces,
} from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import {
  begin, choose, GOAL, helped, isDone, isSafe, LANE, moves, pass, play, sendHome, squareOf, worthOf,
} from './rules-parchis.js';

const WEB = 2;
const SIDE = 22;
const INKS = {
  rose: ['#f0666b', '#bd2033'], chrome: ['#efeaf4', '#b3a7c0'], gold: ['#ffd878', '#eaa52c'], violet: ['#a968ec', '#7a35c4'], none: ['#f6ecd6', '#ead9b6'],
};
const spin = (seat, [x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][seat];

function squareAt(square) {
  if (square === ROUND_END) return { at: [0, -10.5], seat: 0 };
  const seat = Math.floor(square / 17);
  const i = (square % 17) - 1;
  if (i < 0) return { at: spin(seat, [0, -10.5]), seat };
  if (i < 8) return { at: spin(seat, [2, i - 10.5]), seat };
  return { at: spin((seat + 1) % 4, [-2, 4.5 - i]), seat: (seat + 1) % 4 };
}
const ROUND_END = 68;
const homeAt = (seat, i) => {
  const [x, y] = spin(seat, [7, -7]);
  return [x + [-2.7, 2.7, 2.7, -2.7][i], y + [2.7, 2.7, -2.7, -2.7][i]];
};

function paintBoard(inks, pictures) {
  return blank(FINE, FINE, (brush, size) => {
    const unit = size / SIDE;
    const flat = ([x, y]) => [(x + SIDE / 2) * unit, (SIDE / 2 - y) * unit];
    brush.fillStyle = '#fffaf0';
    brush.fillRect(0, 0, size, size);
    const fill = (ink, x, y, reach) => {
      const coat = brush.createLinearGradient(x - reach, y - reach, x + reach, y + reach);
      INKS[ink].forEach((color, i) => coat.addColorStop(i, color));
      brush.fillStyle = coat;
    };
    const cell = (at, isAcross, ink, { mark, number, isBold } = {}) => {
      const [x, y] = flat(at);
      const [wide, tall] = isAcross ? [2 * unit, unit] : [unit, 2 * unit];
      const isDark = ink === 'chrome';
      if (ink) fill(ink, x, y, unit);
      else brush.fillStyle = mark ? '#e6f1ec' : '#fffdfb';
      brush.fillRect(x - wide / 2, y - tall / 2, wide, tall);
      brush.strokeStyle = 'rgba(64, 44, 28, .72)';
      brush.lineWidth = unit * 0.045;
      brush.strokeRect(x - wide / 2, y - tall / 2, wide, tall);
      if (mark) {
        brush.lineWidth = unit * 0.05;
        brush.strokeStyle = isDark ? '#3d2a1c' : ink ? 'rgba(255, 255, 255, .9)' : '#b41623';
        brush.beginPath();
        brush.arc(x, y, unit * 0.36, 0, Math.PI * 2);
        brush.stroke();
        drawHeart(brush, x, y + unit * 0.03, unit * 0.4, isDark ? '#3d2a1c' : ink ? '#fff' : '#b41623');
      }
      if (!number) return;
      brush.fillStyle = ink && !isDark ? 'rgba(255, 255, 255, .95)' : '#3d2a1c';
      brush.font = `${isBold ? 700 : 600} ${unit * 0.4}px Bricolage, sans-serif`;
      brush.textAlign = 'center';
      brush.textBaseline = 'middle';
      brush.fillText(String(number), x - (isAcross ? unit * 0.7 : 0), y + (isAcross ? unit * 0.03 : unit * 0.72));
    };
    for (let square = 1; square <= ROUND_END; square += 1) {
      const { at, seat } = squareAt(square);
      const starts = [5, 22, 39, 56].indexOf(square);
      cell(at, seat % 2 === 0, starts >= 0 && inks[starts] !== 'none' ? inks[starts] : undefined, { mark: isSafe(square), number: square });
    }
    for (let seat = 0; seat < 4; seat += 1) {
      for (let i = 0; i < 7; i += 1) cell(spin(seat, [0, i - 9.5]), seat % 2 === 0, inks[seat]);
      const [x, y] = flat(spin(seat, [7, -7]));
      const reach = 3.72 * unit;
      fill(inks[seat], x, y, reach);
      brush.beginPath();
      brush.roundRect(x - reach, y - reach, reach * 2, reach * 2, unit * 0.9);
      brush.fill();
      brush.lineWidth = unit * 0.07;
      brush.strokeStyle = 'rgba(255, 255, 255, .85)';
      brush.beginPath();
      brush.roundRect(x - reach * 0.93, y - reach * 0.93, reach * 1.86, reach * 1.86, unit * 0.7);
      brush.stroke();
      const picture = pictures[seat];
      const half = (inks[seat] === 'none' ? 3 : 1.95) * unit;
      brush.save();
      brush.shadowColor = 'rgba(40, 24, 10, .45)';
      brush.shadowBlur = unit * 0.3;
      brush.shadowOffsetY = unit * 0.1;
      brush.fillStyle = '#fffaf5';
      brush.fillRect(x - half, y - half, half * 2, half * 2);
      brush.restore();
      if (picture) {
        const room = half * 0.9;
        const least = Math.min(picture.naturalWidth, picture.naturalHeight);
        brush.drawImage(picture, (picture.naturalWidth - least) / 2, (picture.naturalHeight - least) / 2, least, least, x - room, y - room, room * 2, room * 2);
      } else drawHeart(brush, x, y, half * 1.1, '#8cbfb2');
      if (inks[seat] === 'none') continue;
      for (let i = 0; i < 4; i += 1) {
        const [left, top] = flat(homeAt(seat, i));
        brush.fillStyle = '#fffaf5';
        brush.beginPath();
        brush.arc(left, top, unit * 0.74, 0, Math.PI * 2);
        brush.fill();
        brush.lineWidth = unit * 0.08;
        fill(inks[seat], left, top, unit);
        brush.strokeStyle = brush.fillStyle;
        brush.beginPath();
        brush.arc(left, top, unit * 0.58, 0, Math.PI * 2);
        brush.stroke();
      }
    }
    const [middle] = flat([0, 0]);
    for (let seat = 0; seat < 4; seat += 1) {
      const corners = [[0, 0], spin(seat, [-3, -3]), spin(seat, [3, -3])].map(flat);
      const [x, y] = flat(spin(seat, [0, -2]));
      fill(inks[seat], x, y, unit * 1.6);
      brush.beginPath();
      corners.forEach((corner, i) => brush[i ? 'lineTo' : 'moveTo'](...corner));
      brush.closePath();
      brush.fill();
      brush.lineWidth = unit * 0.07;
      brush.strokeStyle = '#fffaf5';
      brush.stroke();
    }
    drawHeart(brush, middle, middle + unit * 0.05, unit * 1.9, '#fffaf5');
    drawHeart(brush, middle, middle + unit * 0.05, unit * 1.5, '#b41623');
  });
}

const TRAY = { wide: SIDE, tall: SIDE, thick: 0.7, rim: 0.5, radius: 0.9 };

export default {
  thick: 0.7,
  tilt: [0.3, 0.55],
  size: [SIDE + 1.3, SIDE + 1.3, 0.9],

  pieces: () => trayPieces(TRAY),

  async play({
    stage, hands, sound, pictures, mode, level, first, settings, names, setBar, press, say, showTurn, keep, decide, random, expect,
  }, kept) {
    const seats = mode === 'team' ? [0, 1, 2, 3] : [0, 2];
    const coatOf = mode === 'team' ? ['rose', 'gold', 'chrome', 'violet'] : ['rose', '', mode === 'versus' ? 'chrome' : 'gold', ''];
    const ownerOf = (seat) => (mode === 'team' ? [0, WEB, 1, WEB][seat] : seat ? (mode === 'versus' ? 1 : WEB) : 0);
    const isMate = (seat, other) => mode === 'team' && seat % 2 === other % 2;
    const nameOf = (seat) => {
      const who = ownerOf(seat);
      return who === WEB ? 'La web' : mode === 'solo' ? 'Tú' : names[who];
    };
    let state = kept?.state ?? begin({ seats, first: mode === 'team' ? first * 2 : first * 2, each: Number(settings.each ?? 4) });

    tray(stage, TRAY);
    sheet(stage, stage.picture(paintBoard(coatOf.map((coat) => coat || 'none'), pictures)), SIDE, SIDE);
    scatter(stage, pictures.slice(4), [SIDE + 1]);
    const pawn = lathe([[0, 0], [0.56, 0], [0.56, 0.12], [0.5, 0.2], [0.32, 0.42], [0.2, 0.82], [0.28, 0.9], [0.28, 0.96], [0.18, 1.02], ...arcProfile(1.29, 0.33, -0.95, Math.PI / 2)], { segments: 56, bevel: 0.02 });
    const pieces = state.steps.map((own, seat) => own.map(() => stage.add(pawn, stage.coats[coatOf[seat]])));
    const die = createDie(stage, { size: 1.7, sound });

    const placeOf = (seat, step, i) => {
      if (!step) return homeAt(seat, i);
      if (step === GOAL) return spin(seat, [(i - 1.5) * 1.12, -2.36]);
      if (step > LANE) return spin(seat, [0, step - LANE - 10.5]);
      return squareAt(squareOf(seat, step)).at;
    };
    const isAcross = (seat, step) => (step > LANE ? seat % 2 === 0 : squareAt(squareOf(seat, step)).seat % 2 === 0);
    function spots() {
      const groups = new Map();
      state.steps.forEach((own, seat) => own.forEach((step, i) => {
        const key = !step || step === GOAL ? `${seat}/${i}/home` : step > LANE ? `${seat}/${step}` : squareOf(seat, step);
        groups.set(key, [...(groups.get(key) ?? []), [seat, i]]);
      }));
      const found = state.steps.map((own) => own.map(() => undefined));
      groups.forEach((here) => here.forEach(([seat, i], order) => {
        const [x, y] = placeOf(seat, state.steps[seat][i], i);
        const off = here.length > 1 ? (order - 0.5) * 1.1 : 0;
        found[seat][i] = isAcross(seat, state.steps[seat][i] || 1) ? [x + off, y, 0] : [x, y + off, 0];
      }));
      return found;
    }
    const arrange = (isQuick) => Promise.all(spots().flatMap((own, seat) => own.map((at, i) => {
      const piece = pieces[seat][i];
      if (isQuick) {
        settle(piece, at);
        return undefined;
      }
      if (piece.position.distanceTo(new THREE.Vector3(...at)) < 0.01) return undefined;
      piece.userData.home = at;
      return stage.hop(piece, at, { duration: 170, arc: 0 });
    })));
    arrange(true);
    die.put(1, [0, 0, 0], 0.3);
    stage.render();

    async function travel(move) {
      const { seat } = state;
      const piece = pieces[seat][move.piece];
      const next = play(state, move);
      stage.mark([]);
      if (!move.from) {
        sound.play('fit', 0.6);
        await stage.hop(piece, [...placeOf(seat, 1), 0], { duration: 420, arc: 1.8 });
      } else {
        const count = move.to - move.from;
        for (let step = move.from + 1; step <= move.to; step += 1) {
          await stage.hop(piece, [...placeOf(seat, step, move.piece), 0], { duration: count > 9 ? 78 : 128, arc: 0.55 });
          sound.play('place', 0.45);
        }
      }
      state = next;
      if (move.taken.length) {
        sound.play('clack', 1);
        navigator.vibrate?.(30);
        await Promise.all(move.taken.map((some) => stage.hop(pieces[some.seat][some.piece], [...homeAt(some.seat, some.piece), 0], { duration: 620, arc: 4 })));
      }
      if (move.to === GOAL) sound.play('landing');
      await arrange();
    }

    const rolled = (who, count) => {
      if (count === 7) return 'El seis vale siete';
      return `${who === WEB ? 'La web sacó' : mode === 'solo' ? 'Sacaste' : 'Sacó'} ${count}`;
    };
    async function use(count, isRoll, who, why, isAgain) {
      const list = moves(state, count, isRoll);
      if (!list.length) {
        const text = isRoll ? `${rolled(who, count)}: ${mode === 'solo' && who !== WEB ? 'no puedes mover' : 'no puede mover'}` : `Ninguna ficha puede contar ${count}`;
        showTurn({ mode, who, note: text });
        say(text);
        await stage.wait(900);
        return;
      }
      const text = isRoll ? rolled(who, count) : `${why} cuenta ${count}`;
      showTurn({ mode, who, note: text });
      say(mode === 'solo' ? `${text}.` : `${nameOf(state.by ?? state.seat)}: ${text}.`);
      let [move] = list;
      if (who === WEB) {
        await stage.wait(stage.isStill ? 200 : 380);
        move = choose(state, list, { level, random, isMate: (other) => isMate(state.seat, other) });
      } else if (list.length > 1) {
        const { seat } = state;
        const options = list.map((some) => {
          const { x, y } = pieces[seat][some.piece].position;
          const goal = some.to === GOAL ? 'llega a la meta' : some.to > LANE ? 'entra al pasillo' : `va a la casilla ${squareOf(seat, some.to)}`;
          return { id: some.piece, x, y, r: 0.65, tall: 1.4, label: `${some.from ? `Ficha en ${some.from > LANE ? 'el pasillo' : squareOf(seat, some.from)}` : 'Sacar una ficha'}: ${goal}${some.taken.length ? ' y come' : ''}`, move: some };
        });
        const glow = (option) => stage.mark([
          ...options.map(({ x, y }) => ({ x, y, z: 0.02, kind: 'able', size: 1.75 })),
          ...(option ? [{ x: placeOf(seat, option.move.to, option.id)[0], y: placeOf(seat, option.move.to, option.id)[1], z: 0.02, kind: option.move.taken.length ? 'take' : 'goal', size: 1.5 }] : []),
        ]);
        glow();
        const stop = stage.isStill ? () => {} : stage.live((passed, time) => options.forEach(({ id }) => { pieces[seat][id].position.z = Math.abs(Math.sin(time * 4.2)) * 0.22; }));
        const id = await decide(who, 'piece', () => hands.pick(options, { onHover: glow }));
        stop();
        move = list.find((some) => some.piece === id);
        expect(isAgain || move.taken.length || move.to === GOAL ? who : 1 - who);
      } else await stage.wait(stage.isStill ? 150 : 260);
      await travel(move);
    }

    for (;;) {
      state = helped(state);
      const seat = state.by ?? state.seat;
      const who = ownerOf(seat);
      const aid = seat !== state.seat && who !== WEB ? `Mueve las fichas de ${names[ownerOf(state.seat)]}` : '';
      keep({ state });
      showTurn({ mode, who, note: state.sixes ? (who === WEB ? 'La web tira otra vez' : 'Seis: tira otra vez') : aid });
      say(state.sixes ? 'Tira otra vez.' : who === WEB ? 'Le toca a la web.' : mode === 'solo' ? 'Te toca tirar.' : `Le toca a ${names[who]}. ${aid}`);
      stage.mark([]);
      if (who === WEB) await stage.wait(stage.isStill ? 200 : 420);
      else {
        await decide(who, 'roll', async () => {
          setBar({ buttons: [{ id: 'roll', label: 'Tirar el dado', isMain: true }] });
          const { x, y } = die.die.position;
          await Promise.race([hands.pick([{ id: 'roll', x, y, r: 1.5, label: 'Tirar el dado' }]), press('roll')]);
          hands.end();
          setBar();
          return true;
        });
      }
      const value = throwDie(random);
      if (who !== WEB) expect((value === 6 && state.sixes < 2) || moves(state, worthOf(state, value), true).length > 1 ? who : 1 - who);
      const from = spin(seat, [3.2, -7]);
      await die.roll(value, { from, to: [(Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7], high: 4.4 });
      state = { ...state, sixes: value === 6 ? state.sixes + 1 : 0 };
      if (state.sixes === 3) {
        const next = sendHome(state);
        const text = next ? 'Tres seises: la última ficha vuelve a casa' : 'Tres seises: pierde el turno';
        showTurn({ mode, who, note: text });
        say(text);
        sound.play('clack', 1);
        if (next) {
          state = next;
          await arrange();
        }
        await stage.wait(1100);
        state = pass(state);
        continue;
      }
      const queue = [[worthOf(state, value), true]];
      while (queue.length) {
        const [count, isRoll, why] = queue.shift();
        state = helped(state);
        await use(count, isRoll, who, why, value === 6);
        queue.push(...state.owed.map((owed) => [owed, false, owed === 20 ? 'Por comer' : 'Por llegar a la meta']));
        state = { ...state, owed: [] };
        const team = seats.filter((some) => some === seat || isMate(some, seat));
        if (team.every((some) => isDone(state, some))) {
          const winner = who === WEB ? 1 : mode === 'team' ? 0 : who;
          const rest = state.steps.flatMap((own, some) => (team.includes(some) ? [] : own)).filter((step) => step !== GOAL).length;
          await Promise.all(team.flatMap((some) => pieces[some].map((piece, i) => stage.hop(piece, piece.position.toArray(), { duration: 520, arc: 1.4, delay: i * 90 }))));
          return { winner, text: `Todas sus fichas llegaron a la meta. Al otro lado le ${rest === 1 ? 'faltaba 1' : `faltaban ${rest}`}.`, at: [0, 0] };
        }
      }
      if (value !== 6) state = pass(state);
    }
  },
};
