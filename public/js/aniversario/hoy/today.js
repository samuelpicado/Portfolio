import { readDay } from '../comun/photos.js';

const NAME = /^hoy-\d{4}$/;
const STAYS = 7;
const DAY = 864e5;
const COUNTS = ['Un año', 'Dos años', 'Tres años', 'Cuatro años', 'Cinco años', 'Seis años', 'Siete años', 'Ocho años', 'Nueve años', 'Diez años'];

export function readToday(photos, juntos, now = new Date()) {
  const start = readDay(juntos);
  const year = now.getFullYear();
  const own = photos.filter(({ id }) => NAME.test(id)).sort((a, b) => a.id.localeCompare(b.id));
  if (!start) return { id: `hoy-${year}`, isOpen: true, days: 0, photo: own.at(-1), title: 'Hoy' };
  const midnight = new Date(year, now.getMonth(), now.getDate());
  const [before, here, after] = [year - 1, year, year + 1].map((some) => new Date(some, start.getMonth(), start.getDate()));
  const last = here <= now ? here : before;
  const next = here <= now ? after : here;
  const years = last.getFullYear() - start.getFullYear();
  const isOpen = years > 0 && Math.round((midnight - last) / DAY) < STAYS;
  const id = `hoy-${last.getFullYear()}`;
  const photo = isOpen ? own.find((some) => some.id === id) : own.at(-1);
  return {
    id,
    isOpen,
    last,
    next,
    photo,
    days: isOpen ? 0 : Math.round((next - midnight) / DAY),
    title: years > 0 ? `${COUNTS[years - 1] ?? `${years} años`} juntos` : 'Hoy',
  };
}
