const KEY = 'volumen';
const FAINT = 0.04;
const CLEAR = 0.15;
const HALF = 0.5;
const followers = new Set();
const clamp = (value) => Math.min(1, Math.max(0, value));

let level = 1;
let before = 1;
let isMuted = false;

function read(saved) {
  try {
    const { nivel, callado } = JSON.parse(saved);
    if (!Number.isFinite(nivel)) return;
    level = clamp(nivel);
    before = level >= CLEAR ? level : HALF;
    isMuted = callado === true;
  } catch {}
}

const tell = () => followers.forEach((run) => run());

function keep() {
  if (level >= CLEAR) before = level;
  if (level < FAINT) {
    level = before;
    isMuted = true;
  }
  tell();
  try { localStorage.setItem(KEY, JSON.stringify({ nivel: level, callado: isMuted })); } catch {}
}

try { read(localStorage.getItem(KEY)); } catch {}

window.addEventListener('storage', ({ key, newValue }) => {
  if (key !== KEY || !newValue) return;
  read(newValue);
  tell();
});

export const volume = {
  get level() { return isMuted ? 0 : level; },
  get gain() { return isMuted ? 0 : level ** 2; },
  set(value) {
    level = clamp(value);
    isMuted = false;
    tell();
  },
  toggle() {
    isMuted = !isMuted;
    keep();
  },
  keep,
  follow(run) { followers.add(run); },
};
