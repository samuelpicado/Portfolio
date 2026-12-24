// What the two of them add to the album from the web itself. For now each browser
// keeps its own, with everything already made small: nothing leaves this device.
// Nobody else knows where they are kept, so that they can live somewhere else.
//
// A memory is { id, date, title, text, favorite, width, height, origin } and its
// files: source, medium and small, and `live` or `video` if it moves. One that is
// only a correction of a photo of the list has no files, and `gone` takes it away.

const NAME = 'aniversario';
const SHELF = 'recuerdos';

let opening;
function open() {
  opening ??= new Promise((resolve, reject) => {
    const asked = indexedDB.open(NAME, 1);
    asked.onupgradeneeded = () => asked.result.createObjectStore(SHELF, { keyPath: 'id' });
    asked.onsuccess = () => resolve(asked.result);
    asked.onerror = () => reject(asked.error);
  });
  opening.catch(() => { opening = undefined; });
  return opening;
}

async function use(mode, act) {
  const base = await open();
  return new Promise((resolve, reject) => {
    const work = base.transaction(SHELF, mode);
    const asked = act(work.objectStore(SHELF));
    work.oncomplete = () => resolve(asked?.result);
    work.onerror = () => reject(work.error);
    work.onabort = () => reject(work.error);
  });
}

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// A browser without a place for them has none.
export const readMemories = () => use('readonly', (shelf) => shelf.getAll()).then((all) => all ?? [], () => []);

export async function keepMemories(memories) {
  // So that the browser does not throw them away when it needs room
  navigator.storage?.persist?.().catch(() => {});
  await use('readwrite', (shelf) => { memories.forEach((memory) => shelf.put(memory)); });
}

export const dropMemory = (id) => use('readwrite', (shelf) => shelf.delete(id));
