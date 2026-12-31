import { addressOf, ask, inside, Refusal, session } from './server.js';

const FILES = ['source', 'medium', 'small', 'live', 'video'];
const AT_ONCE = 3;
const TOGETHER = 20;
const LONG = 30000;
const ALMOST = 0.99;
const TRIES = 3;
const MANY_TRIES = 9;
const LONGEST_REST = 20000;
const FINAL = [400, 401, 403, 413];
const REFUSED = [400, 413];

const toMemory = ({ files, ...memory }) => ({ ...memory, ...Object.fromEntries(Object.entries(files).map(([name, file]) => [name, addressOf(file)])) });

const sent = new WeakMap();
let heard = inside.then(session);
export async function readMemories() {
  const answer = heard ?? ask('recuerdos');
  heard = undefined;
  return (await answer).memories.map(toMemory);
}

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
      reject(new Refusal('Un archivo no se pudo subir. Vuelve a intentarlo.', request.status === 401 ? 502 : request.status));
    };
    request.onerror = () => reject(new Refusal('Se cortó la conexión. Vuelve a intentarlo.', 0));
    request.send(form);
  });
}

const rest = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
async function insist(act, isPatient) {
  for (let turn = 1; ; turn += 1) {
    try {
      return await act();
    } catch (problem) {
      if (turn >= (isPatient ? MANY_TRIES : TRIES) || FINAL.includes(problem.status)) throw problem;
      await rest(Math.min(LONGEST_REST, 900 * turn ** 1.6));
      if (isPatient && !navigator.onLine) await new Promise((resolve) => { window.addEventListener('online', resolve, { once: true }); });
    }
  }
}

async function keepFiles(memory, isPatient, onProgress) {
  const news = FILES.filter((name) => memory[name] instanceof Blob);
  const files = Object.fromEntries(FILES.filter((name) => memory[name] === null).map((name) => [name, null]));
  const parts = new Map();
  const total = news.reduce((sum, name) => sum + memory[name].size, 0);
  const tell = (name, part) => {
    parts.set(name, memory[name].size * part);
    onProgress(Math.min(ALMOST, [...parts.values()].reduce((sum, value) => sum + value, 0) / total));
  };
  if (!news.length) return files;
  await insist(async () => {
    news.filter((name) => sent.has(memory[name])).forEach((name) => { files[name] = sent.get(memory[name]); });
    const wanted = news.filter((name) => !files[name]);
    if (!wanted.length) return;
    const { uploads } = await ask('subidas', { files: wanted.map((name) => ({ type: memory[name].type, size: memory[name].size })) });
    await Promise.all(wanted.map(async (name, i) => {
      const { public_id: id, version, signature, resource_type: kind, format } = await send(uploads[i], memory[name], (part) => tell(name, part));
      files[name] = { public_id: id, version, signature, resource_type: kind, format };
      sent.set(memory[name], files[name]);
      tell(name, 1);
    }));
  }, isPatient);
  return files;
}

export async function keepMemories(memories, { onSent = () => {}, onKept = () => {}, onRefused, isPatient = false } = {}) {
  const source = memories[Symbol.asyncIterator]?.() ?? memories[Symbol.iterator]();
  const ready = [];
  let since = Date.now();
  let broken;
  let writing = Promise.resolve();
  const register = () => {
    const some = ready.splice(0);
    since = Date.now();
    if (!some.length) return writing;
    writing = writing.then(async () => {
      heard = await insist(() => ask('recuerdos', { memories: some }), isPatient);
      onKept(some.map(({ id }) => id));
    });
    writing.catch(() => {});
    return writing;
  };
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (!broken) {
      const { value: memory, done } = await source.next();
      if (done || broken) return;
      let files;
      try {
        files = await keepFiles(memory, isPatient, (part) => onSent(memory.id, part));
      } catch (problem) {
        if (onRefused && REFUSED.includes(problem.status)) onRefused(memory.id, problem);
        else broken ??= problem;
        continue;
      }
      try {
        const { source: _source, medium, small, live, video, ...words } = memory;
        ready.push({ ...words, files });
        onSent(memory.id, 1);
        if (ready.length >= TOGETHER || Date.now() - since > LONG) await register();
      } catch (problem) {
        broken ??= problem;
      }
    }
  }));
  await register().catch((problem) => { broken ??= problem; });
  if (broken) throw broken;
}

export const dropMemory = async (id) => { heard = await ask('recuerdos', { memories: [{ id, drop: true }] }); };
