import { personOf, planOf, tell } from './culprit-clues.js';
import { MOTIVES } from './culprit-people.js';

const TOOLS = [
  ['place', 'Colocar', '<path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.7" r="2.3"/>'],
  ['note', 'Anotar', '<path d="m4.5 19.5 1-4.2L15.8 5a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L8.7 18.5l-4.2 1Z"/><path d="m13.8 7 3.2 3.2"/>'],
  ['cross', 'Tachar', '<path d="m6 6 12 12M18 6 6 18"/>'],
];
export const LETTERS = 'ABCDEFGH';
export const letterOf = (file, who) => (who === file.cast.length - 1 ? 'V' : LETTERS[who]);
export const nameOf = (file, who) => personOf(file, who).name;
export const roomOf = (file, at) => {
  const { cells, scene } = planOf(file.scene);
  return scene.rooms[cells[at].room][0];
};
export const titleOf = (file) => planOf(file.scene).scene.titles[file.title];
export const weaponOf = (file) => planOf(file.scene).scene.weapons[file.weapon];
export const motiveOf = (file) => MOTIVES[file.motive];

function spell(text, place) {
  text.split('*').forEach((words, i) => {
    if (!words) return;
    if (i % 2) {
      const strong = document.createElement('strong');
      strong.textContent = words;
      place.append(strong);
    } else place.append(words);
  });
  return place;
}
function make(name, className, ...children) {
  const element = document.createElement(name);
  element.className = className;
  element.append(...children);
  return element;
}

export function createSheet(file, portraits, {
  onPick, onTool, onHover,
}) {
  const victim = file.cast.length - 1;
  const root = make('div', 'case');
  root.style.setProperty('--count', file.cast.length);
  const list = make('div', 'case-list');
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Personas del caso');
  const cards = file.cast.map((_, who) => {
    const card = make('button', 'suspect');
    card.type = 'button';
    card.dataset.who = who;
    if (who === victim) card.dataset.victim = '';
    const face = make('span', 'suspect-face', portraits[who], make('i', 'suspect-letter', letterOf(file, who)));
    face.setAttribute('aria-hidden', 'true');
    card.append(face, make('b', 'suspect-name', nameOf(file, who)), spell(tell(file, who), make('span', 'suspect-clue')));
    return card;
  });
  list.append(...cards);
  const spoken = make('div', 'case-clue');
  spoken.setAttribute('role', 'status');
  const whole = make('button', 'case-whole');
  whole.type = 'button';
  const tools = make('div', 'case-tools');
  tools.setAttribute('role', 'group');
  tools.setAttribute('aria-label', 'Qué hacer al tocar el plano');
  const buttons = TOOLS.map(([name, label, drawing]) => {
    const button = make('button', 'case-tool');
    button.type = 'button';
    button.dataset.tool = name;
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${drawing}</svg>`;
    button.append(label);
    return button;
  });
  tools.append(...buttons);
  root.append(list, spoken, whole, tools);

  const isNarrow = () => getComputedStyle(spoken).display !== 'none';
  function open(isOpen) {
    root.toggleAttribute('data-open', isOpen);
    whole.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${isOpen ? 'm6 6 12 12M18 6 6 18' : 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01'}"/></svg>`;
    whole.setAttribute('aria-label', isOpen ? 'Cerrar las pistas' : 'Ver todas las pistas');
    whole.setAttribute('aria-expanded', String(isOpen));
  }
  open(false);
  list.addEventListener('click', (event) => {
    const card = event.target.closest('.suspect');
    if (!card) return;
    open(false);
    onPick(Number(card.dataset.who));
  });
  ['pointerover', 'focusin'].forEach((type) => list.addEventListener(type, (event) => {
    if (event.pointerType !== 'touch') onHover(Number(event.target.closest('.suspect')?.dataset.who ?? -1));
  }));
  ['pointerleave', 'focusout'].forEach((type) => list.addEventListener(type, () => onHover(-1)));
  tools.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) onTool(button.dataset.tool);
  });
  whole.addEventListener('click', () => open(!root.hasAttribute('data-open')));

  let shown;
  return {
    root,
    close: () => open(false),
    show({
      chosen, theirs, spots, tool, cleared, isNaming, idle,
    }) {
      root.toggleAttribute('data-naming', Boolean(isNaming));
      cards.forEach((card, who) => {
        card.setAttribute('aria-pressed', String(who === chosen));
        card.toggleAttribute('data-placed', spots[who] >= 0);
        card.toggleAttribute('data-theirs', who === theirs && who !== chosen);
        card.toggleAttribute('data-cleared', cleared.includes(who));
        card.disabled = Boolean(isNaming) && (who === victim || cleared.includes(who));
      });
      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.tool === tool)));
      const news = chosen === undefined ? idle : `${chosen}`;
      if (news === shown) return;
      shown = news;
      const line = document.createElement('p');
      if (chosen === undefined) line.append(idle);
      else line.append(make('b', '', nameOf(file, chosen)), ' ', spell(tell(file, chosen), document.createElement('span')));
      spoken.replaceChildren(line);
      if (chosen !== undefined && !isNarrow()) {
        const [card, { scrollTop, clientHeight }] = [cards[chosen], list];
        const [top, low] = [card.offsetTop, card.offsetTop + card.offsetHeight];
        if (top < scrollTop || low > scrollTop + clientHeight) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    },
  };
}
