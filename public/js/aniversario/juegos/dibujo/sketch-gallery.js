import { createReplay, createSheet, pictureOf } from './sketch-sheet.js';
import { HEART, make } from './sketch-view.js';

const SMALL = 380;
const LARGE = 1200;
const EDGE = 60;
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';

const slug = (word) => word.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
const heartsRow = (hearts) => `<span class="sketch-hearts" aria-hidden="true">${[0, 1, 2].map((i) => `<i${i < hearts ? ' data-on' : ''}>${HEART}</i>`).join('')}</span>`;

async function savePicture({ word, codes }) {
  const canvas = pictureOf(codes, LARGE, { edge: EDGE });
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
  const file = new File([blob], `${slug(word)}.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 20000);
}

export function createGallery(parent, { sound, reducedMotion, onSpeed }) {
  const dialog = make('dialog', 'sketch-show');
  dialog.setAttribute('aria-labelledby', 'sketch-show-title');
  dialog.innerHTML = `
    <div class="sketch-show-page"></div>
    <div class="sketch-show-side">
      <h2 id="sketch-show-title"></h2>
      <p></p>
      <div class="games-row">
        <button class="games-main" type="button" data-act="replay">Verlo dibujarse</button>
        <button class="games-plain" type="button" data-act="save">Guardar</button>
        <button class="games-plain" type="button" data-act="close">Cerrar</button>
      </div>
    </div>
    <button class="sketch-step" type="button" data-way="-1" aria-label="Dibujo anterior">${ARROW}</button>
    <button class="sketch-step" type="button" data-way="1" aria-label="Dibujo siguiente">${ARROW}</button>`;
  parent.append(dialog);
  const page = dialog.querySelector('.sketch-show-page');
  const sheet = createSheet(page, { reducedMotion });
  const replay = createReplay(sheet, { onSpeed });
  let works = [];
  let at = 0;

  function show(next, isMoving = true) {
    replay.stop();
    at = (next + works.length) % works.length;
    const { word, codes, text } = works[at];
    dialog.querySelector('h2').textContent = word;
    dialog.querySelector('p').textContent = text;
    dialog.querySelector('[data-act="replay"]').disabled = !codes.length;
    sheet.clear();
    sheet.resize(page.clientWidth);
    if (isMoving && !reducedMotion.matches && codes.length) replay.play(codes);
    else sheet.set(codes);
  }
  new ResizeObserver(() => { if (dialog.open) sheet.resize(page.clientWidth); }).observe(page);
  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (event.target === dialog || button?.dataset.act === 'close') dialog.close();
    else if (button?.dataset.way) {
      sound.play('paper', 0.3, 0.45);
      show(at + Number(button.dataset.way));
    } else if (button?.dataset.act === 'replay') replay.play(works[at].codes);
    else if (button?.dataset.act === 'save') savePicture(works[at]);
  });
  dialog.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (way) show(at + way);
  });
  dialog.addEventListener('close', () => {
    replay.stop();
    onSpeed();
  });

  return {
    get isOpen() { return dialog.open; },
    close: () => dialog.close(),
    prints(list) {
      works = list;
      dialog.toggleAttribute('data-one', list.length < 2);
      return list.map(({ word, codes, hearts }, i) => {
        const figure = make('figure', 'sketch-print');
        const button = make('button', 'memory', { type: 'button' });
        button.setAttribute('aria-label', `Ver «${word}» en grande. ${hearts ? `${hearts} de 3 corazones` : 'No salió'}`);
        const canvas = pictureOf(codes, SMALL);
        canvas.setAttribute('aria-hidden', 'true');
        button.append(canvas);
        button.addEventListener('click', () => {
          sound.wake();
          sound.play('paper', 0.3, 0.5);
          dialog.showModal();
          show(i);
        });
        figure.append(button);
        figure.insertAdjacentHTML('beforeend', `<figcaption><b></b>${heartsRow(hearts)}</figcaption>`);
        figure.querySelector('b').textContent = word;
        return figure;
      });
    },
  };
}
