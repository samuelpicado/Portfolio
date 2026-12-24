// A live photo that moves in its own place, over its picture and in silence. There
// is only one of them at a time: the next one stops the one before.

export function createMoving() {
  let film;
  let host;

  function stop() {
    if (!film) return;
    const old = film;
    film = undefined;
    host = undefined;
    delete old.dataset.on;
    old.pause();
    setTimeout(() => {
      old.remove();
      old.removeAttribute('src');
      old.load();
    }, 260);
  }

  return {
    // Again and again, or only once
    start(element, address, again) {
      if (host === element) {
        film.loop = again;
        return;
      }
      stop();
      const own = document.createElement('video');
      Object.assign(own, { src: address, muted: true, playsInline: true, loop: again, className: 'moving', disableRemotePlayback: true });
      own.setAttribute('aria-hidden', 'true');
      own.addEventListener('playing', () => { if (own === film) own.dataset.on = ''; }, { once: true });
      own.addEventListener('ended', () => { if (own === film) stop(); });
      [film, host] = [own, element];
      element.querySelector('img').after(own);
      own.play().catch(() => { if (own === film) stop(); });
    },
    stop,
    get host() { return host; },
  };
}
