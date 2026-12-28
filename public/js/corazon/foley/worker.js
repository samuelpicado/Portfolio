import { render, takesOf } from './recipes.js';

const waiting = [];
let isBusy = false;

function next() {
  const job = waiting.shift();
  isBusy = Boolean(job);
  if (!job) return;
  const { tape, rate } = render(job.name, job.k);
  self.postMessage({ ...job, tape, rate }, [tape.buffer]);
  setTimeout(next);
}

self.addEventListener('message', ({ data }) => {
  const most = Math.max(...data.map(takesOf));
  for (let k = 0; k < most; k += 1) data.forEach((name) => { if (k < takesOf(name)) waiting.push({ name, k }); });
  if (!isBusy) next();
});
