import { COLORS, TOOLS, WIDTHS, GRID } from './sketch-ink.js';
import { paintPaper } from './sketch-paint.js';

export const HEART = '<svg viewBox="-46 -44 92 84" aria-hidden="true"><path d="M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z"/></svg>';
const DRAWN = {
  pencil: '<path fill="#f2cf9f" d="M22 6 11 36h22Z"/><path fill="#e0b27a" d="M22 6 27 36h6Z"/><path class="ink" d="M22 4 18.4 15.6c2.4 1.6 4.8 1.6 7.2 0Z"/><path class="ink" d="M10 36c2-3 5-3 7 0 2-3 8-3 10 0 2-3 5-3 7 0v90H10Z"/><path fill="#fff" fill-opacity=".34" d="M17 36c1.6-2.4 3-3 5-2.9V126h-5Z"/><path fill="#1a0b06" fill-opacity=".2" d="M27 36c2-3 5-3 7 0v90h-7Z"/>',
  marker: '<path class="ink" d="M17 20 25 6c1-1.6 3-1 3 1v13Z"/><path fill="#4b3a52" d="M14 20h17l2 14H12Z"/><path fill="#fefbf9" d="M9 34h27v92H9Z"/><path class="ink" d="M9 42h27v12H9ZM9 58h27v3H9Z"/><path fill="#1a0b06" fill-opacity=".14" d="M28 34h8v92h-8Z"/><path fill="#fff" fill-opacity=".8" d="M13 34h4v92h-4Z"/>',
  crayon: '<path class="ink" d="M17 8c0-3 10-3 10 0l5 24H12Z"/><path class="ink" d="M10 32h24v94H10Z"/><path fill="#fff" fill-opacity=".74" d="M8 40h28v86H8Z"/><path class="ink" fill-opacity=".9" d="M8 47c5-5 9 5 14 0s9 5 14 0v8c-5 5-9-5-14 0s-9-5-14 0Z"/><path class="ink" fill-opacity=".9" d="M8 47c5-5 9 5 14 0s9 5 14 0v8c-5 5-9-5-14 0s-9-5-14 0Z" transform="translate(0 16)"/><path fill="#1a0b06" fill-opacity=".14" d="M28 32h8v94h-8Z"/>',
  wash: '<path class="ink" d="M22 3c-3 9-10 15-10 25 0 7 4 11 10 11s10-4 10-11c0-10-7-16-10-25Z"/><path fill="#fff" fill-opacity=".4" d="M19 13c-2 5-4 9-3 15 2-5 2-9 3-15Z"/><path fill="#e9d8c0" d="M14 36h16l-1.5 14h-13Z"/><path fill="#c79a4e" d="M15 40h14v3H15ZM15.5 45h13v2.5h-13Z"/><path fill="#ad3741" d="M16 50h12l3 76H13Z"/><path fill="#fff" fill-opacity=".34" d="M18 50h3v76h-4Z"/>',
  eraser: '<path fill="#f8cba3" d="M8 14c0-5 3-8 8-8h12c5 0 8 3 8 8v28H8Z"/><path fill="#fff" fill-opacity=".5" d="M12 14c0-3 1-4 4-4v32h-4Z"/><path fill="#5a7fd8" d="M6 40h32v86H6Z"/><path fill="#fff" d="M6 52h32v10H6Z"/><path fill="#1a0b06" fill-opacity=".16" d="M29 40h9v86h-9Z"/>',
};
const NAMES = {
  pencil: 'Lápiz', marker: 'Plumón', crayon: 'Crayón', wash: 'Acuarela: pinta por dentro', eraser: 'Goma',
};
const ICONS = {
  undo: '<path d="M9 7 4 12l5 5M4.5 12H14a5.5 5.5 0 0 1 0 11h-2" transform="translate(0 -3)"/>',
  clear: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 10.5v6M13.5 10.5v6"/>',
  letter: '<path d="M6 18 11.5 5h1L18 18M8 13.5h8"/>',
  eye: '<path d="M3 12c4-7 14-7 18 0-4 7-14 7-18 0Z"/><circle cx="12" cy="12" r="2.6"/>',
};
const WIRES = [7, 15].map((x) => [[3.6, '#7f7690'], [2.3, '#c3bccd'], [0.9, '#fff']].map(([wide, color], i) => `<path stroke="${color}" stroke-width="${wide}" d="M${x - i * 0.35} 37.5V6c0-3.2 1.8-4.6 3.4-4.6"/>`).join('')).join('');
const COIL = `<svg viewBox="0 0 24 46" aria-hidden="true"><rect x="2" y="30.5" width="19.4" height="12" rx="3.4" fill="#3f8fb5"/><path fill="#1f5f80" d="M2 36v-2a3.4 3.4 0 0 1 3.4-3.5H18a3.4 3.4 0 0 1 3.4 3.5v2c-4-2.6-15.4-2.6-19.4 0Z"/><path fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".9" d="M3.6 42.4h16.2"/><g fill="none" stroke-linecap="round">${WIRES}</g></svg>`;
const KEYS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
export const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
export const toolPicture = (tool) => `<svg viewBox="0 0 44 126" aria-hidden="true">${DRAWN[tool]}</svg>`;

const make = (tag, name, more = {}) => Object.assign(document.createElement(tag), name ? { className: name } : {}, more);
export const inkOf = (color) => COLORS[color][1];

export function createView(table) {
  table.innerHTML = `
    <div class="sketch-desk">
      <div class="sketch-info">
        <p class="sketch-round"></p>
        <div class="sketch-time" hidden><span class="sketch-stub"><i></i></span><b></b></div>
        <p class="sketch-word"></p>
        <button class="sketch-peek games-plain" type="button" aria-label="Ver la palabra mientras lo mantengas apretado" hidden>${icon('eye')}<span>Ver la palabra</span></button>
        <div class="sketch-talk">
          <ol class="sketch-said" aria-live="polite"></ol>
          <p class="sketch-typing" hidden></p>
          <div class="sketch-warm" role="group" aria-label="Decir si va cerca" hidden>
            <button type="button" data-warm="0">Frío</button><button type="button" data-warm="1">Tibio</button><button type="button" data-warm="2">Caliente</button>
          </div>
        </div>
      </div>
      <div class="sketch-place">
        <div class="sketch-book">
          <span class="sketch-back"></span><span class="sketch-under"></span><span class="sketch-under"></span>
          <div class="sketch-leaf">
            <div class="sketch-page" role="application" tabindex="0"></div>
            <span class="sketch-ring" hidden></span>
            <span class="sketch-tip" aria-hidden="true" hidden></span>
            <div class="sketch-note" hidden></div>
          </div>
          <span class="sketch-coil" aria-hidden="true">${Array.from({ length: 13 }, () => `<i>${COIL}</i>`).join('')}</span>
        </div>
      </div>
      <div class="sketch-panel">
        <div class="sketch-tools" hidden>
          <div class="sketch-pens" role="radiogroup" aria-label="Con qué dibujar"></div>
          <div class="sketch-colors" role="radiogroup" aria-label="Color"></div>
          <div class="sketch-row">
            <div class="sketch-sizes" role="radiogroup" aria-label="Grosor"></div>
            <button class="sketch-small" type="button" data-act="undo" aria-label="Deshacer el último trazo">${icon('undo')}</button>
            <button class="sketch-small" type="button" data-act="clear" aria-label="Borrar toda la hoja">${icon('clear')}</button>
            <button class="sketch-small" type="button" data-act="letter" aria-label="Dar una letra. Cuesta un corazón">${icon('letter')}</button>
          </div>
          <div class="sketch-row sketch-ends">
            <button class="games-main" type="button" data-act="hit">¡Adivinó!</button>
            <button class="games-plain" type="button" data-act="out">No salió</button>
          </div>
        </div>
        <form class="sketch-guess" hidden autocomplete="off">
          <label class="unseen" for="sketch-guess">¿Qué es?</label>
          <div class="sketch-slip"><input id="sketch-guess" type="text" maxlength="36" placeholder="¿Qué es?" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="games-main" type="submit">Decir</button></div>
          <div class="sketch-keys" aria-hidden="true"></div>
          <div class="sketch-row">
            <button class="games-plain" type="button" data-act="letter" aria-label="Pedir una letra. Cuesta un corazón"><span class="sketch-long">Pedir una&nbsp;</span>letra</button>
            <button class="games-plain" type="button" data-act="give">Me rindo</button>
          </div>
        </form>
        <div class="sketch-end" hidden>
          <p class="sketch-stamp" aria-hidden="true">${[0, 1, 2].map(() => `<span>${HEART}</span>`).join('')}</p>
          <p class="sketch-tells"></p>
          <button class="games-main" type="button" data-act="next"></button>
        </div>
      </div>
    </div>`;
  const find = (name) => table.querySelector(name);
  const [pens, colors, sizes, keys] = ['.sketch-pens', '.sketch-colors', '.sketch-sizes', '.sketch-keys'].map(find);
  const radio = (name, label, more) => {
    const button = make('button', name, { type: 'button', ...more });
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-label', label);
    return button;
  };
  pens.append(...TOOLS.map((tool) => {
    const button = radio('sketch-pen', NAMES[tool], { innerHTML: toolPicture(tool) });
    button.dataset.tool = tool;
    return button;
  }));
  colors.append(...COLORS.map(([name, color], i) => {
    const button = radio('sketch-color', name[0].toUpperCase() + name.slice(1));
    button.dataset.color = i;
    button.style.setProperty('--hue', color);
    return button;
  }));
  sizes.append(...['Fino', 'Mediano', 'Grueso'].map((name, i) => {
    const button = radio('sketch-size', name);
    button.dataset.size = i;
    return button;
  }));
  const press = (text, value, name = '') => {
    const button = make('button', name, { type: 'button', textContent: text, tabIndex: -1 });
    button.dataset.key = value;
    return button;
  };
  keys.append(...KEYS.map((row, i) => {
    const line = make('div', '');
    line.append(...[...row].map((letter) => press(letter, letter)), ...(i === 2 ? [press('⌫', 'back', 'is-wide')] : []));
    return line;
  }));
  const last = make('div', '');
  last.append(press('espacio', ' ', 'is-space'), press('Decir', 'send', 'is-send'));
  keys.append(last);

  const page = find('.sketch-page');
  let hasPaper = false;
  const walk = (group) => group.addEventListener('keydown', (event) => {
    const way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!way) return;
    event.preventDefault();
    const all = [...group.children];
    const next = all[(all.indexOf(document.activeElement) + way + all.length) % all.length];
    next.focus();
    next.click();
  });
  [pens, colors, sizes].forEach(walk);

  return {
    find,
    page,
    leaf: find('.sketch-leaf'),
    book: find('.sketch-book'),
    paper() {
      if (hasPaper) return;
      hasPaper = true;
      const canvas = paintPaper(512);
      canvas.className = 'sketch-paper';
      canvas.setAttribute('aria-hidden', 'true');
      page.prepend(canvas);
    },
    hold({ tool, color, size }) {
      table.style.setProperty('--ink', inkOf(color));
      const mark = (group, isIt) => [...group.children].forEach((button) => {
        const isOn = isIt(button);
        button.setAttribute('aria-checked', String(isOn));
        button.tabIndex = isOn ? 0 : -1;
      });
      mark(pens, ({ dataset }) => dataset.tool === tool);
      mark(colors, ({ dataset }) => Number(dataset.color) === color);
      mark(sizes, ({ dataset }) => Number(dataset.size) === size);
      sizes.toggleAttribute('data-off', tool === 'wash');
      colors.toggleAttribute('data-off', tool === 'eraser');
    },
    ring(point, { tool, size }) {
      const ring = find('.sketch-ring');
      ring.hidden = !point;
      if (!point) return;
      ring.dataset.tool = tool;
      ring.style.setProperty('--wide', tool === 'wash' ? 0 : (WIDTHS[tool][size] / GRID).toFixed(4));
      ring.style.left = `${(point[0] / GRID) * 100}%`;
      ring.style.top = `${(point[1] / GRID) * 100}%`;
    },
    tip(point, op) {
      const tip = find('.sketch-tip');
      tip.hidden = !point;
      if (!point) return;
      if (tip.dataset.tool !== op.tool) {
        tip.dataset.tool = op.tool;
        tip.innerHTML = toolPicture(op.tool);
      }
      tip.style.setProperty('--ink', inkOf(op.color));
      tip.style.left = `${(point[0] / GRID) * 100}%`;
      tip.style.top = `${(point[1] / GRID) * 100}%`;
    },
    word(blanks, label) {
      const place = find('.sketch-word');
      place.setAttribute('aria-label', label);
      const words = [[]];
      blanks.forEach((blank) => {
        if (blank.char === ' ') words.push([]);
        else words.at(-1).push(blank);
      });
      place.style.setProperty('--letters', Math.max(6, blanks.length));
      place.style.setProperty('--longest', Math.max(6, ...words.map(({ length }) => length)));
      let late = 0;
      place.replaceChildren(...words.map((word) => {
        const group = make('span', 'sketch-letters');
        group.setAttribute('aria-hidden', 'true');
        group.append(...word.map(({ char, isShown, isGap }) => {
          const letter = make('i', isGap ? 'is-gap' : isShown ? 'is-shown' : '', { textContent: isShown || isGap ? char : '' });
          letter.style.setProperty('--late', late);
          late += Number(isShown);
          return letter;
        }));
        return group;
      }));
    },
    time(left, all) {
      const place = find('.sketch-time');
      place.hidden = !all;
      if (!all) return;
      const seconds = Math.ceil(left / 1000);
      place.style.setProperty('--left', Math.max(0, left / all).toFixed(4));
      place.toggleAttribute('data-late', seconds <= 10);
      find('.sketch-time b').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    },
    note(name, nodes) {
      const note = find('.sketch-note');
      note.hidden = !name;
      if (note.dataset.name === name && name) return note;
      note.dataset.name = name ?? '';
      note.replaceChildren(...(name ? nodes() : []));
      return note;
    },
  };
}
export { make };
