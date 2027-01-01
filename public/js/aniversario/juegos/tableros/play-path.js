import { loadPicture, readDay } from '../../comun/photos.js';
import { daresOf } from './path-dares.js';
import { buildProps, propPieces } from './path-props.js';
import {
  begin, effect, END, kindOf, spiral, walk,
} from './rules-path.js';
import { shuffled } from '../base/shuffle.js';
import { FINE } from '../../comun/sharpness.js';
import { createDie, throwDie } from '../base/table-dice.js';
import {
  drawHeart, heartPieces, joined, rounded, slab, THREE, tray, trayPieces,
} from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

const WEB = 2;
const HIGH = 0.12;
const DARE_CELLS = [3, 8, 11, 16, 21, 25, 29, 34, 38, 40, 44, 48, 52, 57, 61];
const TINTS = { heart: ['#ffd9a8', '#f2a35a'], bridge: ['#cfe8ff', '#93c6f5'], inn: ['#ffe3a8', '#ffc766'], dice: ['#eef8f4', '#b4dccd'], well: ['#d9ecff', '#a6cdf2'], maze: ['#e7d5ff', '#bf97ef'], jail: ['#dcd6e4', '#ada2ba'], broken: ['#ffb9a3', '#df6a4c'], goal: ['#fff0c2', '#ffd36b'], dare: ['#dcf1ee', '#93cfc6'], plain: ['#fffaf0', '#f3e8d0'] };
const NEWS = {
  heart: () => 'De corazón a corazón: sigue y tira otra vez',
  bridge: () => 'De puente a puente: cruza y tira otra vez',
  dice: () => 'De dado a dado: salta y tira otra vez',
};
const CARDS = {
  inn: ['El hotel', 'La cama estaba demasiado rica. Pierdes un turno.', 'Dormir un turno'],
  well: ['El pozo', 'Al agua. Pierdes dos turnos mientras consigues una cuerda.', 'Esperar dos turnos'],
  jail: ['La cárcel', 'Te arrestaron por robar corazones. Pierdes dos turnos.', 'Cumplir la condena'],
  maze: ['El laberinto', 'Todas las paredes se parecen. Sales por la casilla 30.', 'Volver a la 30'],
  broken: ['Corazón roto', 'Toca empezar otra vez desde la primera casilla.', 'Volver a la 1'],
};

const PLACES = { inn: 'el hotel', well: 'el pozo', jail: 'la cárcel', maze: 'el laberinto', broken: 'el corazón roto' };

function paintPath({ wide, tall, places, faces }) {
  const cell = 256;
  const fine = FINE / 8 / cell;
  return blank(wide * cell * fine, tall * cell * fine, (brush) => {
    brush.scale(fine, fine);
    places.forEach(([column, row], i) => {
      const number = i + 1;
      const kind = kindOf(number);
      const isDare = kind === 'plain' && DARE_CELLS.includes(number);
      const [x, y] = [column * cell, (tall - 1 - row) * cell];
      const coat = brush.createLinearGradient(x, y, x + cell * 0.6, y + cell);
      TINTS[isDare ? 'dare' : kind].forEach((color, k) => coat.addColorStop(k, color));
      brush.fillStyle = coat;
      brush.fillRect(x, y, cell, cell);
      const face = faces[number];
      if (kind === 'plain' && !isDare && face) {
        const [left, top, side] = [x + 34, y + 30, cell - 68];
        const least = Math.min(face.naturalWidth, face.naturalHeight);
        brush.drawImage(face, (face.naturalWidth - least) / 2, (face.naturalHeight - least) / 2, least, least, left, top, side, side);
        brush.strokeStyle = 'rgba(24, 48, 56, .22)';
        brush.lineWidth = 2;
        brush.strokeRect(left, top, side, side);
      }
      if (isDare) {
        brush.save();
        brush.translate(x + cell / 2, y + cell * 0.47);
        brush.rotate(-0.1);
        brush.shadowColor = 'rgba(24, 48, 56, .35)';
        brush.shadowBlur = 14 * fine;
        brush.shadowOffsetY = 6 * fine;
        brush.fillStyle = '#fffaf5';
        brush.beginPath();
        brush.roundRect(-58, -76, 116, 152, 14);
        brush.fill();
        brush.shadowColor = 'transparent';
        drawHeart(brush, 0, 6, 82, '#be1825');
        brush.fillStyle = '#fff';
        brush.font = '400 46px "Archivo Black", sans-serif';
        brush.textAlign = 'center';
        brush.textBaseline = 'middle';
        brush.fillText('?', 0, 2);
        brush.restore();
      }
      brush.font = '700 40px Bricolage, sans-serif';
      brush.textBaseline = 'middle';
      brush.textAlign = 'center';
      const across = brush.measureText(String(number)).width + 26;
      brush.fillStyle = 'rgba(255, 250, 245, .95)';
      brush.beginPath();
      brush.roundRect(x + 14, y + cell - 62, across, 48, 24);
      brush.fill();
      brush.fillStyle = '#1f3540';
      brush.fillText(String(number), x + 14 + across / 2, y + cell - 36);
    });
  });
}

const sidesOf = (isUpright) => (isUpright ? [7, 9] : [9, 7]);
const trayOf = (wide, tall) => ({ wide: wide + 0.06, tall: tall + 0.06, thick: 0.55, rim: 0.6, radius: 0.6 });
const centerOf = ([x, y], wide, tall) => [x - (wide - 1) / 2, y - (tall - 1) / 2];

const floorOf = (stage, wide, tall) => stage.model(`path-floor-${wide}`, () => {
  const tile = slab(rounded(0.93, 0.93, 0.09), HIGH - 0.03, 0.015, { segments: 3, curve: 8 });
  const floor = joined(spiral(wide, tall).map((place) => [tile, [...centerOf(place, wide, tall), HIGH / 2]]));
  const { position } = floor.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) uv.set([position.getX(i) / wide + 0.5, position.getY(i) / tall + 0.5], i * 2);
  floor.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return floor;
});
const fenceOf = (stage, wide, tall) => stage.model(`path-fence-${wide}`, () => {
  const places = spiral(wide, tall);
  const order = new Map(places.map(([x, y], i) => [`${x},${y}`, i]));
  return joined(places.flatMap(([x, y], i) => [[1, 0], [0, 1]].flatMap(([right, up]) => {
    const next = order.get(`${x + right},${y + up}`);
    if (next === undefined || Math.abs(next - i) === 1) return [];
    const [left, low] = centerOf([x, y], wide, tall);
    return [[new THREE.BoxGeometry(right ? 0.045 : 1.045, right ? 1.045 : 0.045, HIGH + 0.07), [left + right / 2, low + up / 2, (HIGH + 0.07) / 2]]];
  })));
});

export default {
  isLate: true,
  thick: 0.55,
  tilt: [0.34, 0.6],
  frame(width, height) {
    const [wide, tall] = sidesOf(height > width);
    if (width / height > 1.7) return { size: [wide + 4.4, tall + 1.4, 0.8], at: [0, 0] };
    return { size: [wide + 1.4, tall + 3, 0.8], at: [0, -0.8] };
  },
  pieces(stage, [width, height]) {
    const sides = sidesOf(height > width);
    return [...trayPieces(trayOf(...sides)), ...heartPieces, () => floorOf(stage, ...sides), () => fenceOf(stage, ...sides), ...propPieces(stage)];
  },

  async play({
    stage, hands, sound, mode, names, first, photos, data, setBar, press, say, showTurn, showCard, shareCard, keep, coatsOf, isUpright, reducedMotion, seat, isFar, decide, random, expect,
  }, kept) {
    const [wide, tall] = sidesOf(isUpright);
    const isAside = stage.view.width / stage.view.height > 1.7;
    const places = spiral(wide, tall);
    const dares = daresOf(data, isFar);
    let state = kept?.state ?? { ...begin({ first }), dares: shuffled(dares.keys(), random), shift: Math.floor(random() * 100) };
    const nameOf = (side) => (mode === 'solo' ? ['Tú', 'La web'][side] : names[side]);
    const whoOf = (side) => (mode === 'solo' && side ? WEB : side);
    const plain = places.map((_, i) => i + 1).filter((cell) => kindOf(cell) === 'plain' && (mode === 'solo' || !DARE_CELLS.includes(cell)));
    const photoOf = Object.fromEntries(plain.map((cell, i) => [cell, photos[(i + state.shift) % photos.length]]));
    const small = await stage.bound(Promise.race([
      Promise.all(plain.map((cell) => loadPicture(photoOf[cell].small).catch(() => null))), new Promise((resolve) => { setTimeout(() => resolve([]), 6000); }),
    ]));
    const faces = Object.fromEntries(plain.map((cell, i) => [cell, small[i]]));

    tray(stage, trayOf(wide, tall));
    const where = (cell) => (cell ? centerOf(places[cell - 1], wide, tall) : [-(wide - 1) / 2 - 0.24, -tall / 2 - 0.33]);
    const floor = floorOf(stage, wide, tall);
    stage.add(floor, stage.keep(stage.kit.shiny({ map: stage.picture(paintPath({ wide, tall, places, faces })), color: '#f5f5f0', roughness: 0.55, envMapIntensity: 0.12, clearcoat: 0.2, specularIntensity: 0.5 })));
    stage.add(fenceOf(stage, wide, tall), stage.coats.gold);

    const props = buildProps(stage);
    const extras = {};
    for (let cell = 1; cell <= END; cell += 1) {
      const kind = kindOf(cell);
      if (kind === 'plain') continue;
      const [x, y] = where(cell);
      if (kind === 'dice') {
        [[-0.17, 0.1, 5, 0.3], [0.17, 0.2, 3, -0.4]].forEach(([left, up, value, lean], i) => {
          const die = createDie(stage, { size: 0.3, sound, coat: i ? 'ivory' : 'cream' });
          die.put(value, [x + left, y + up, HIGH], lean);
        });
        continue;
      }
      const prop = props[kind]();
      prop.position.set(x, y + (kind === 'goal' ? 0 : 0.12), HIGH);
      if (kind !== 'goal') prop.scale.setScalar(kind === 'heart' ? 1 : 0.95);
      stage.world.add(prop);
      extras[cell] = prop;
    }
    const tokens = coatsOf.map((coat) => {
      const token = props.token(coat);
      stage.world.add(token);
      return token;
    });
    const spotOf = (side, cell, isTogether) => {
      const [x, y] = where(cell);
      if (cell === END) return [x + (side ? 0.3 : -0.3), y - 0.4, HIGH];
      if (!cell) return [x + side * 0.46, y, 0.03];
      return [x + (isTogether ? (side ? 0.25 : -0.25) : 0), y - 0.16, HIGH];
    };
    const spots = () => [0, 1].map((side) => spotOf(side, state.at[side], state.at[0] === state.at[1]));
    spots().forEach((at, side) => tokens[side].position.set(...at));
    const rest = isAside ? [wide / 2 + 1.9, -tall * 0.18, -0.55] : [0, -tall / 2 - 1.62, -0.55];
    const die = createDie(stage, { size: 0.95, sound });
    die.put(1, rest, 0.3);
    const { heart } = extras[END].userData;
    if (!reducedMotion.matches) stage.live((passed, time) => { heart.rotation.set(-0.35, Math.sin(time * 0.9) * 0.55, 0); });
    await stage.compile();

    const words = (side, theirs, yours) => {
      if (mode === 'versus') return theirs;
      return side ? `La web ${theirs[0].toLowerCase()}${theirs.slice(1)}` : yours;
    };
    const tell = (side, note) => {
      showTurn({ mode, who: whoOf(side), note });
      say(mode === 'versus' ? `${nameOf(side)}: ${note}.` : `${note}.`);
    };
    const settleBoth = () => Promise.all(spots().map((at, side) => (tokens[side].position.distanceTo(new THREE.Vector3(...at)) < 0.01 ? undefined : stage.hop(tokens[side], at, { duration: 190, arc: 0.12 }))));
    async function go(side, steps, quick) {
      for (const cell of steps) {
        await stage.hop(tokens[side], spotOf(side, cell), { duration: quick ? 90 : 190, arc: quick ? 0.4 : 0.52 });
        sound.play('place', 0.5);
      }
      state = { ...state, at: state.at.map((cell, i) => (i === side ? steps.at(-1) : cell)) };
      await settleBoth();
    }
    async function leap(side, cell) {
      sound.play('fit', 0.8);
      state = { ...state, at: state.at.map((now, i) => (i === side ? cell : now)) };
      await stage.hop(tokens[side], spots()[side], { duration: 700, arc: 2 });
      sound.play('place', 0.9);
      await settleBoth();
    }

    async function trouble(side, kind) {
      const [title, text, main] = CARDS[kind];
      if (whoOf(side) === WEB) {
        tell(side, `La web cayó en ${PLACES[kind]}`);
        await stage.wait(1300);
        return false;
      }
      const left = mode === 'versus' ? state.kisses[side] : 0;
      if (isFar && side !== seat) tell(side, `Cayó en ${PLACES[kind]}`);
      const choice = await decide(side, 'trouble', () => showCard({
        title, text, buttons: [[main, main], ...(left ? [['kiss', 'Librarse con un beso']] : [])],
        note: left ? `A ${nameOf(side)} le ${left === 1 ? 'queda 1 beso' : `quedan ${left} besos`} para librarse.` : '',
      }));
      expect(nextOf(side));
      if (choice !== 'kiss') return false;
      state = { ...state, kisses: state.kisses.map((count, i) => count - Number(i === side)) };
      sound.play('beat');
      return true;
    }

    const nextOf = (side) => (state.held[1 - side] ? side : 1 - side);
    async function moment(side, photo) {
      const picture = await stage.bound(loadPicture(photo.medium).catch(() => undefined));
      const day = readDay(photo.date)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
      await shareCard(side, 'moment', {
        picture, title: photo.title || day || 'Una parada en el camino', text: [photo.title && day && `${day}.`, !photo.isSample && photo.text].filter(Boolean).join(' '), buttons: [['on', 'Seguir']],
      });
      expect(nextOf(side));
    }

    async function dare(side) {
      const [index, ...rest] = state.dares;
      state = { ...state, dares: [...rest, index] };
      const text = dares[index % dares.length].replaceAll('{otro}', names[1 - side]).replaceAll('{yo}', names[side]);
      const choice = await shareCard(side, 'dare', {
        title: `Reto para ${names[side]}`, text, note: 'Si lo cumples, avanzas dos casillas.', buttons: [['done', 'Cumplido'], ['skip', 'Mejor no']],
      }, { note: 'Si lo cumple, avanza dos casillas.' });
      expect(choice === 'done' ? side : nextOf(side));
      return choice === 'done';
    }

    async function land(side, isCalm) {
      const cell = state.at[side];
      const { kind, to, isAgain, held } = effect(cell);
      if (kind === 'goal') return false;
      if (NEWS[kind]) {
        tell(side, NEWS[kind]());
        sound.play('beat');
        await stage.wait(420);
        await leap(side, to);
        return isAgain;
      }
      if (kind !== 'plain') {
        sound.play('clack', 0.9);
        if (await trouble(side, kind)) return false;
        if (held) state = { ...state, held: state.held.map((count, i) => (i === side ? held : count)) };
        else await leap(side, to);
        return false;
      }
      if (isCalm || whoOf(side) === WEB) return false;
      if (photoOf[cell]) await moment(side, photoOf[cell]);
      else if (await dare(side)) {
        await go(side, walk(cell, 2));
        return land(side, true);
      }
      return false;
    }

    let isAgain = false;
    for (;;) {
      const { side } = state;
      const who = whoOf(side);
      keep({ state });
      if (state.held[side]) {
        const left = state.held[side] - 1;
        const place = PLACES[kindOf(state.at[side])];
        tell(side, words(side, `Sigue en ${place}${left ? ': le falta otro turno' : ''}`, `Sigues en ${place}${left ? ': te falta otro turno' : ''}`));
        state = { ...state, held: state.held.map((count, i) => (i === side ? left : count)), side: 1 - side };
        await stage.wait(1500);
        continue;
      }
      showTurn({ mode, who, note: isAgain ? (who === WEB ? 'La web tira otra vez' : 'Tira otra vez') : '' });
      say(isAgain ? 'Tira otra vez.' : who === WEB ? 'Le toca a la web.' : mode === 'solo' ? 'Te toca tirar.' : `Le toca a ${names[who]}.`);
      if (who === WEB) await stage.wait(reducedMotion.matches ? 200 : 700);
      else {
        await decide(who, 'roll', async () => {
          setBar({ buttons: [{ id: 'roll', label: 'Tirar el dado', isMain: true }] });
          await Promise.race([hands.pick([{ id: 'roll', x: rest[0], y: rest[1], z: rest[2], r: 0.9, label: 'Tirar el dado' }]), press('roll')]);
          hands.end();
          setBar();
          return true;
        });
      }
      const value = throwDie(random);
      const goal = walk(state.at[side], value).at(-1);
      expect(side, [goal, effect(goal).to].includes(END) && { winner: side });
      await die.roll(value, { from: isAside ? [rest[0] + 1.4, rest[1] - 2.6] : [rest[0] - 3, rest[1] - 0.6], to: [rest[0] + (Math.random() - 0.5) * 0.3, rest[1] + (Math.random() - 0.5) * 0.2], z: rest[2], high: 2 });
      state = { ...state, rolls: state.rolls.map((count, i) => count + Number(i === side)) };
      const steps = walk(state.at[side], value);
      const isBounce = steps.at(-1) !== END && steps.includes(END);
      tell(side, words(side, `Sacó ${value}${isBounce ? ' y rebota' : ''}`, `Sacaste ${value}${isBounce ? ' y rebotas' : ''}`));
      await go(side, steps);
      isAgain = await land(side);
      if (state.at[side] === END) {
        keep();
        sound.play('landing');
        await stage.wait(300);
        state = { ...state, at: [END, END] };
        await stage.hop(tokens[1 - side], spotOf(1 - side, END), { duration: 1100, arc: 2.6 });
        sound.play('beat');
        await stage.wait(500);
        const other = mode === 'versus' ? names[1 - side] : 'la web';
        const count = `${state.rolls[side]} ${state.rolls[side] === 1 ? 'tirada' : 'tiradas'}`;
        return {
          winner: side,
          text: mode === 'versus' ? `Llegó en ${count}, y ${other} fue detrás: el camino es de los dos.` : side ? `Llegó en ${count}.` : `Llegaste en ${count}.`,
          at: where(END),
        };
      }
      if (!isAgain) state = { ...state, side: 1 - side };
    }
  },
};
