globalThis.window = { matchMedia: () => ({ matches: false }) };
const ready = import('./place-press.js');

globalThis.addEventListener('message', async ({ data: name }) => {
  const { press } = await ready;
  const steps = press(name);
  let step = steps.next();
  while (!step.done) step = steps.next();
  const parts = step.value;
  const lists = Object.values(parts).flatMap((part) => Object.values(part).filter((value) => value?.buffer).map(({ buffer }) => buffer));
  globalThis.postMessage({ name, parts }, lists);
});
