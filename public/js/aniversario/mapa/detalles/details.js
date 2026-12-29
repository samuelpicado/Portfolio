import { createVolumeButton } from '../../../corazon/volume-button.js';
import { icon, KINDS } from './kinds.js';

const LEAVING = 220;
const PARTS = `
  <button class="detail-close" type="button" aria-label="Cerrar">${icon('m6.5 6.5 11 11M17.5 6.5l-11 11')}</button>
  <div class="detail-volume"></div>
  <div class="detail-stage"></div>
  <footer class="detail-foot">
    <p class="detail-hint" role="status"></p>
    <div class="detail-doing">
      <button class="detail-act" type="button"></button>
      <button class="detail-again" type="button" hidden>${icon('M5 12a7 7 0 1 1 2.2 5.1M5 19v-3.8h3.8')}<span>Otra vez</span></button>
    </div>
  </footer>`;

const load = {
  chat: () => import('./chat.js'),
  velas: () => import('./velas.js'),
  boleto: () => import('./boleto.js'),
  rasca: () => import('./rasca.js'),
  nota: () => import('./nota.js'),
  postal: () => import('./postal.js'),
  estrellas: () => import('./estrellas.js'),
  candado: () => import('./candado.js'),
};

export function createDetails(host, { sound, reducedMotion }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'detail';
  dialog.innerHTML = PARTS;
  host.append(dialog);
  const part = (name) => dialog.querySelector(`.detail-${name}`);
  const [closing, hint, act, again] = ['close', 'hint', 'act', 'again'].map(part);
  let stage = part('stage');
  createVolumeButton(part('volume'), { sample: (level) => sound.play('gauge', level) });
  let now;
  let turn = 0;
  let hold;
  let isLeaving = false;

  const say = (text = '') => { if (hint.textContent !== text) hint.textContent = text; };
  function setAct(label, handler, { holds = false } = {}) {
    hold?.(false);
    act.hidden = !label;
    act.textContent = label ?? '';
    act.onclick = holds ? null : handler ?? null;
    hold = holds ? handler : undefined;
    act.toggleAttribute('data-holds', holds);
  }
  act.addEventListener('pointerdown', (event) => {
    if (!hold || event.button) return;
    act.setPointerCapture(event.pointerId);
    hold(true);
  });
  ['pointerup', 'pointercancel', 'blur'].forEach((name) => act.addEventListener(name, () => hold?.(false)));
  act.addEventListener('contextmenu', (event) => event.preventDefault());
  act.addEventListener('keydown', (event) => {
    if (!hold || event.repeat || ![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    hold(true);
  });
  act.addEventListener('keyup', (event) => { if ([' ', 'Enter'].includes(event.key)) hold?.(false); });

  async function build() {
    turn += 1;
    const mine = turn;
    now.stop?.();
    now.stop = undefined;
    const fresh = document.createElement('div');
    fresh.className = 'detail-stage';
    stage.replaceWith(fresh);
    stage = fresh;
    again.hidden = true;
    dialog.removeAttribute('data-done');
    say();
    setAct();
    const { moment, names, me, onDone } = now;
    const { create } = await load[moment.detail.kind]();
    if (mine !== turn || !dialog.open) return;
    now.stop = create({
      stage: fresh,
      moment,
      detail: moment.detail,
      names,
      me,
      sound,
      still: reducedMotion.matches,
      say,
      act: setAct,
      done() {
        if (mine !== turn) return;
        const wasAct = document.activeElement === act;
        dialog.dataset.done = '';
        setAct();
        again.hidden = false;
        if (wasAct) again.focus({ preventScroll: true });
        onDone?.();
      },
    });
  }

  function close() {
    if (!dialog.open || isLeaving) return;
    isLeaving = true;
    turn += 1;
    hold?.(false);
    dialog.dataset.leaving = '';
    setTimeout(() => {
      now?.stop?.();
      now = undefined;
      stage.replaceChildren();
      isLeaving = false;
      delete dialog.dataset.leaving;
      dialog.close();
    }, reducedMotion.matches ? 0 : LEAVING);
  }
  closing.addEventListener('click', close);
  again.addEventListener('click', () => {
    sound.play('paper', 0.3, 0.4);
    build().then(() => { (act.hidden ? closing : act).focus({ preventScroll: true }); });
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  return {
    get isOpen() { return dialog.open; },
    close,
    open(moment, { names = [], me = 0, onDone } = {}) {
      if (dialog.open) return undefined;
      const { kind } = moment.detail;
      now = { moment, names, me, onDone };
      dialog.dataset.kind = kind;
      dialog.setAttribute('aria-label', moment.title ? `${KINDS[kind].name}: ${moment.title}` : KINDS[kind].name);
      dialog.showModal();
      closing.focus({ preventScroll: true });
      sound.play('unfold', 0.6);
      return build();
    },
  };
}
