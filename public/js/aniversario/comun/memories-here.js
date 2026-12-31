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

export const readMemories = () => use('readonly', (shelf) => shelf.getAll()).then((all) => all ?? [], () => []);

export async function keepMemories(memories, { onSent, onKept } = {}) {
  navigator.storage?.persist?.().catch(() => {});
  for await (const memory of memories) {
    await use('readwrite', (shelf) => shelf.put(memory));
    onSent?.(memory.id, 1);
    onKept?.([memory.id]);
  }
}

export const dropMemory = (id) => use('readwrite', (shelf) => shelf.delete(id));
