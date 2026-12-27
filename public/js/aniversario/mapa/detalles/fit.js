export function paragraphs(text, name = '') {
  const block = document.createElement('div');
  block.className = name;
  text.split(/\n+/).forEach((line) => {
    if (!line.trim()) return;
    const paragraph = document.createElement('p');
    paragraph.textContent = line.trim();
    block.append(paragraph);
  });
  return block;
}

export function fitText(block, box, [least, most]) {
  let [low, high] = [least, most];
  while (high - low > 0.25) {
    const middle = (low + high) / 2;
    block.style.fontSize = `${middle}px`;
    if (block.scrollHeight <= box.clientHeight && block.scrollWidth <= box.clientWidth + 1) low = middle;
    else high = middle;
  }
  block.style.fontSize = `${low}px`;
  return low;
}

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function createLoop(step) {
  let frame = 0;
  let last = 0;
  const run = (time) => {
    frame = 0;
    const seconds = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    if (step(seconds, time / 1000) === false) last = 0;
    else frame = requestAnimationFrame(run);
  };
  return {
    start() { if (!frame) frame = requestAnimationFrame(run); },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    },
  };
}
