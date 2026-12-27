import { fitText, paragraphs } from './fit.js';

const HEART = 'M12 20.3C5.9 15.7 3 12.7 3 9.1A4.7 4.7 0 0 1 7.7 4.3c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4A4.7 4.7 0 0 1 21 9.1c0 3.6-2.9 6.6-9 11.2Z';
const HINTS = ['Toca el papel para desdoblarlo', 'Falta un doblez'];

const leaf = (name, inside = '') => `
  <div class="fold fold-${name}">
    <div class="fold-side fold-front"><div class="fold-sheet"></div></div>
    <div class="fold-side fold-back">${name === 'tr' ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg>` : ''}</div>
    ${inside}
  </div>`;

export function create({ stage, detail, sound, still, say, act, done }) {
  stage.innerHTML = `<div class="note" data-step="0"><div class="note-paper" aria-hidden="true">${leaf('tl', leaf('bl'))}${leaf('tr', leaf('br'))}</div></div>`;
  const note = stage.querySelector('.note');
  const paper = stage.querySelector('.note-paper');
  const text = paragraphs(detail.text, 'note-text');
  const probe = document.createElement('div');
  probe.className = 'note-probe fold-sheet';
  probe.append(text);
  paper.append(probe);
  const area = { clientHeight: probe.clientHeight - parseFloat(getComputedStyle(probe).paddingTop) * 2, clientWidth: text.clientWidth };
  fitText(text, area, [12, 34]);
  stage.querySelectorAll('.fold-front .fold-sheet').forEach((sheet) => sheet.append(text.cloneNode(true)));
  probe.remove();

  const read = paragraphs(detail.text, 'unseen');
  let step = 0;
  function open() {
    if (step > 1) return;
    step += 1;
    note.dataset.step = step;
    sound.play('unfold', step === 1 ? 0.7 : 0.9);
    if (step === 1) {
      say(HINTS[1]);
      return;
    }
    say();
    act();
    note.append(read);
    setTimeout(done, still ? 0 : 900);
  }
  paper.addEventListener('click', open);
  say(HINTS[0]);
  act('Desdoblar', open);
}
