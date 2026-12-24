import { addressOf, ask, inside, Refusal, session } from './server.js';

// The photos kept by the server, the same ones for the two of them. The files go
// straight to Cloudinary, with a permission that the server gives for each one.

const FILES = ['source', 'medium', 'small', 'live', 'video'];
const AT_ONCE = 3;
const TOGETHER = 8;
const TRIES = 3;

const toMemory = ({ files, ...memory }) => ({ ...memory, ...Object.fromEntries(Object.entries(files).map(([name, file]) => [name, addressOf(file)])) });

// What the server has just said, which is not asked again: at first, what came with
// the padlock, and then what there was after each change
let heard = inside.then(session);
export async function readMemories() {
  const answer = heard ?? ask('recuerdos');
  heard = undefined;
  return (await answer).memories.map(toMemory);
}

// Straight to where it is kept, without going through our server
function send({ address, fields }, file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    Object.entries(fields).forEach(([name, value]) => form.set(name, value));
    form.set('file', file);
    const request = new XMLHttpRequest();
    request.open('POST', address);
    request.responseType = 'json';
    request.upload.onprogress = ({ loaded, total }) => onProgress(loaded / total);
    request.onload = () => {
      if (request.status === 200 && request.response) {
        resolve(request.response);
        return;
      }
      console.warn(request.response?.error?.message);
      reject(new Refusal('Un archivo no se pudo subir. Vuelve a intentarlo.', request.status));
    };
    request.onerror = () => reject(new Refusal('Se cortó la conexión. Vuelve a intentarlo.', 0));
    request.send(form);
  });
}

async function keepFiles(memory, onProgress) {
  const news = FILES.filter((name) => memory[name] instanceof Blob);
  const files = Object.fromEntries(FILES.filter((name) => memory[name] === null).map((name) => [name, null]));
  for (let turn = 1; news.length; turn += 1) {
    try {
      const wanted = news.filter((name) => !files[name]);
      const { uploads } = await ask('subidas', { files: wanted.map((name) => ({ type: memory[name].type, size: memory[name].size })) });
      await Promise.all(wanted.map(async (name, i) => {
        const { public_id: id, version, signature, resource_type: kind, format } = await send(uploads[i], memory[name], (part) => onProgress(name, part));
        files[name] = { public_id: id, version, signature, resource_type: kind, format };
        onProgress(name, 1);
      }));
      break;
    } catch (problem) {
      // Out of the padlock, or a file that nobody wants: asking again is no use.
      if (turn === TRIES || [401, 403, 413].includes(problem.status)) throw problem;
      await new Promise((resolve) => { setTimeout(resolve, 900 * turn); });
    }
  }
  return files;
}

// A few at a time. If something fails on the way, the error says in `kept` which
// ones are already safe.
export async function keepMemories(memories, onProgress = () => {}) {
  const parts = new Map();
  const total = memories.reduce((sum, memory) => sum + FILES.reduce((all, name) => all + (memory[name]?.size ?? 0), 0), 0);
  const kept = [];
  try {
    for (let from = 0; from < memories.length; from += TOGETHER) {
      const some = memories.slice(from, from + TOGETHER);
      const ready = [];
      const queue = [...some];
      let broken;
      await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        while (queue.length && !broken) {
          const memory = queue.shift();
          try {
            const files = await keepFiles(memory, (name, part) => {
              parts.set(`${memory.id} ${name}`, memory[name].size * part);
              onProgress([...parts.values()].reduce((sum, value) => sum + value, 0) / total);
            });
            const { source, medium, small, live, video, ...words } = memory;
            ready.push({ ...words, files });
          } catch (problem) {
            broken ??= problem;
          }
        }
      }));
      if (ready.length) {
        heard = await ask('recuerdos', { memories: ready });
        kept.push(...ready.map(({ id }) => id));
      }
      if (broken) throw broken;
    }
  } catch (problem) {
    problem.kept = kept;
    throw problem;
  }
}

export const dropMemory = async (id) => { heard = await ask('recuerdos', { memories: [{ id, drop: true }] }); };
