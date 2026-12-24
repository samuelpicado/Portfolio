// The photos of the two of them, for the wall of the lobby and for the album.
//
// They are private, like the film: `fotos` in datos.json says which file lists
// them. Without it there are some drawings in their place, with made-up days.

const PRIVATE = new URL('../../assets/privado/', import.meta.url);
const DRAWINGS = new URL('../../assets/imagenes/muestra/', import.meta.url);
const SAMPLES = [
  ['mar', 920, 690, '2024-02-18', 'Una tarde en el mar'],
  ['cine', 690, 920, '2024-04-06', 'Noche de cine'],
  ['montana', 966, 644, '2024-08-24', 'Bajo las estrellas'],
  ['cafe', 805, 805, '2024-11-02', 'Café para dos'],
  ['lluvia', 690, 920, '2025-03-15', 'Un paraguas para los dos'],
  ['picnic', 966, 644, '2025-06-22', 'Día de picnic'],
  ['feria', 690, 920, '2025-10-11', 'La rueda de la fortuna'],
  ['ciudad', 920, 690, '2026-02-28', 'La ciudad de noche'],
  ['pastel', 805, 805, '2026-05-16', 'Tres velas'],
  ['globo', 690, 920, '2026-08-08', 'Por encima de todo'],
  ['flores', 690, 920, '2026-11-21', 'Flores en la ventana'],
].map(([file, width, height, date, title]) => ({
  source: new URL(`${file}.webp`, DRAWINGS).href,
  medium: new URL(`${file}.webp`, DRAWINGS).href,
  small: new URL(`mini/${file}.webp`, DRAWINGS).href,
  width,
  height,
  date,
  title,
  text: 'Aquí irá lo que estaban viviendo ese día.',
}));

// The white edge of a print, as a part of its height
export const EDGE = 0.04;
export const printRatio = ({ width, height }) => EDGE * 2 + (1 - EDGE * 2) * (width / height);

export const readDay = (date) => {
  const day = date && new Date(date.length > 10 ? date : `${date}T12:00`);
  return day && !Number.isNaN(day.getTime()) ? day : undefined;
};

// Whatever is private about the two of them, or nothing
export const readData = () => fetch(new URL('datos.json', PRIVATE))
  .then((response) => (response.ok ? response.json() : {})).catch(() => ({}));

// [{ archivo, medio, mini, video, ancho, alto, titulo, fecha, lugar, texto, favorita }]
// `mini` is the same photo, 380 pixels tall, for the wall, and `medio` the one
// for the pages of the album. A video has its first frame as a photo.
export async function readPhotos(file) {
  if (!file) return SAMPLES;
  try {
    const address = new URL(file, PRIVATE);
    const response = await fetch(address);
    if (!response.ok) return SAMPLES;
    const at = (path) => new URL(path, address).href;
    const photos = (await response.json()).filter(({ archivo, ancho, alto }) => archivo && ancho && alto);
    return photos.length ? photos.map((photo) => ({
      source: at(photo.archivo),
      medium: at(photo.medio || photo.archivo),
      small: at(photo.mini || photo.archivo),
      video: photo.video && at(photo.video),
      width: photo.ancho,
      height: photo.alto,
      title: photo.titulo,
      date: photo.fecha,
      place: photo.lugar,
      text: photo.texto,
      favorite: Boolean(photo.favorita),
    })) : SAMPLES;
  } catch {
    return SAMPLES;
  }
}
