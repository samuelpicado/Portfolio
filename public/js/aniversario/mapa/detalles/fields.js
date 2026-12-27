import { icon } from './kinds.js';

const LINES = 40;
const LETTERS = 300;

const FIELDS = {
  velas: [
    { name: 'count', label: 'Cuántas velas', from: 1, to: 9, start: 3 },
    { name: 'text', label: 'Lo que aparece en el humo', most: 160, rows: 2 },
  ],
  boleto: [
    { name: 'name', label: 'Lo que dice el boleto', hint: 'La película, el concierto o el lugar.', most: 50 },
    { name: 'line', label: 'Sala, asiento u hora', isOptional: true, most: 70 },
    { name: 'text', label: 'Mensaje que sale al rasgarlo', isOptional: true, most: 300, rows: 3 },
  ],
  rasca: [
    { name: 'ask', label: 'Frase de arriba', isOptional: true, most: 70 },
    { name: 'text', label: 'Lo que hay debajo de la lámina', most: 160, rows: 2 },
  ],
  nota: [{ name: 'text', label: 'Lo que dice la nota', most: 900, rows: 7 }],
  postal: [
    { name: 'place', label: 'Lugar que sale en la postal', hint: 'Si lo dejas vacío, usa el lugar de este momento.', isOptional: true, most: 40 },
    { name: 'text', label: 'Lo que dice por detrás', most: 280, rows: 4 },
  ],
  estrellas: [{ name: 'text', label: 'Lo que aparece al unirlas', most: 140, rows: 2 }],
  candado: [
    { name: 'ask', label: 'Pregunta', isOptional: true, most: 70 },
    { name: 'text', label: 'Lo que guarda dentro', most: 240, rows: 3 },
  ],
};

const make = (tag, name, text) => {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text) element.textContent = text;
  return element;
};

export const grow = (area) => {
  area.style.height = 'auto';
  area.style.height = `${area.scrollHeight + 2}px`;
};

function textField({ name, label, hint, isOptional, most, rows }, detail, onChange) {
  const block = make('div', 'pen-field');
  const id = `pen-detail-${name}`;
  const title = make('label', '', label);
  title.htmlFor = id;
  if (isOptional) title.append(' ', make('span', '', 'opcional'));
  const input = make(rows ? 'textarea' : 'input');
  Object.assign(input, { id, maxLength: most, value: detail[name] ?? '', autocomplete: 'off' });
  if (rows) input.rows = rows;
  else input.type = 'text';
  input.addEventListener('input', () => {
    detail[name] = input.value;
    onChange();
  });
  block.append(title, input);
  if (hint) {
    const note = make('p', 'pen-hint', hint);
    note.id = `${id}-hint`;
    input.setAttribute('aria-describedby', note.id);
    block.append(note);
  }
  return block;
}

function countField({ name, label, from, to, start }, detail, onChange) {
  detail[name] ??= start;
  const block = make('div', 'pen-field pen-count');
  const title = make('span', '', label);
  title.id = `pen-detail-${name}`;
  const value = make('output', '', String(detail[name]));
  value.setAttribute('aria-labelledby', title.id);
  const step = (by, line, said) => {
    const button = make('button', 'pen-round');
    button.type = 'button';
    button.setAttribute('aria-label', said);
    button.innerHTML = icon(line);
    button.addEventListener('click', () => {
      detail[name] = Math.min(to, Math.max(from, detail[name] + by));
      value.textContent = detail[name];
      onChange();
    });
    return button;
  };
  const row = make('div', 'pen-steps');
  row.append(step(-1, 'M6 12h12', 'Una menos'), value, step(1, 'M12 6v12M6 12h12', 'Una más'));
  block.append(title, row);
  return block;
}

function linesField(detail, names, onChange) {
  detail.lines ??= [];
  const block = make('div', 'pen-field');
  const title = make('span', '', 'Mensajes, en orden');
  const list = make('ol', 'pen-lines');
  const more = make('button', 'pen-more', 'Añadir mensaje');
  more.type = 'button';
  const hint = make('p', 'pen-hint', `Toca el nombre para cambiar quién lo dice. Si pegas varias líneas a la vez, cada una será un mensaje.`);
  block.append(title, list, more, hint);

  function split(text, who) {
    let now = who;
    return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const [, name, rest] = line.match(/^(?:\[[^\]]*\]\s*)?([^:\]]{1,40}):\s+(.+)$/) ?? [];
      const found = name ? names.findIndex((one) => name.trim().toLowerCase().startsWith(one.toLowerCase())) : -1;
      if (found >= 0) now = found;
      return { who: now, text: (found >= 0 ? rest : line).slice(0, LETTERS) };
    });
  }

  function row(line) {
    const item = make('li');
    const who = make('button', 'pen-who');
    who.type = 'button';
    const area = make('textarea');
    Object.assign(area, { rows: 1, maxLength: LETTERS, value: line.text });
    const drop = make('button', 'pen-round');
    drop.type = 'button';
    drop.setAttribute('aria-label', 'Quitar este mensaje');
    drop.innerHTML = icon('m7.5 7.5 9 9M16.5 7.5l-9 9');
    const paint = () => {
      who.textContent = names[line.who];
      who.dataset.who = line.who;
      who.setAttribute('aria-label', `Lo dice ${names[line.who]}. Cambiar`);
      area.setAttribute('aria-label', `Mensaje de ${names[line.who]}`);
    };
    who.addEventListener('click', () => {
      line.who = 1 - line.who;
      paint();
      onChange();
    });
    area.addEventListener('input', () => {
      line.text = area.value;
      grow(area);
      onChange();
    });
    area.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      add(detail.lines.indexOf(line) + 1);
    });
    area.addEventListener('paste', (event) => {
      const text = event.clipboardData?.getData('text/plain') ?? '';
      const lines = split(text, line.who);
      if (lines.length < 2) return;
      event.preventDefault();
      const at = detail.lines.indexOf(line);
      detail.lines.splice(at, line.text.trim() ? 0 : 1, ...lines);
      detail.lines.length = Math.min(LINES, detail.lines.length);
      render();
      onChange();
    });
    drop.addEventListener('click', () => {
      detail.lines.splice(detail.lines.indexOf(line), 1);
      render();
      more.focus();
      onChange();
    });
    paint();
    item.append(who, area, drop);
    return item;
  }
  function render() {
    list.replaceChildren(...detail.lines.map(row));
    list.hidden = !detail.lines.length;
    more.hidden = detail.lines.length >= LINES;
    requestAnimationFrame(() => list.querySelectorAll('textarea').forEach(grow));
  }
  function add(at = detail.lines.length) {
    if (detail.lines.length >= LINES) return;
    const before = detail.lines[at - 1];
    detail.lines.splice(at, 0, { who: before ? 1 - before.who : 0, text: '' });
    render();
    list.children[at].querySelector('textarea').focus();
    onChange();
  }
  more.addEventListener('click', () => add());
  render();
  return block;
}

export function createFields(kind, detail, names, onChange) {
  if (kind === 'chat') return [linesField(detail, names, onChange)];
  return FIELDS[kind].map((field) => (field.from ? countField : textField)(field, detail, onChange));
}

export function packDetail({ kind, ...detail }) {
  if (!kind) return undefined;
  const own = kind === 'chat' ? ['lines'] : FIELDS[kind].map(({ name }) => name);
  const packed = Object.fromEntries(own.map((name) => {
    const value = detail[name];
    if (name === 'lines') return [name, (value ?? []).map(({ who, text }) => ({ who, text: text.trim() })).filter(({ text }) => text)];
    return [name, typeof value === 'string' ? value.trim() : value];
  }).filter(([, value]) => value !== undefined && value !== ''));
  return { kind, ...packed };
}
