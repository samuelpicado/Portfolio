import { heartPoints } from './heart-shape.js';

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (start, end, t) => start + (end - start) * t;

function ease(start, end, time) {
  const t = clamp((time - start) / (end - start));
  return t ** 3 * (t * (6 * t - 15) + 10);
}

export const heartFlightDuration = 3.05;
// Before this point the previous scene is still fading to black.
export const heartFlightDark = .28;
// On the way back the small heart takes over from the opening here.
const landing = .72;
const returnRate = 1.6;
// The word then comes out of the black without hurry.
const revealRate = .5;
const outline = heartPoints(180);

// Seconds it takes to fly back until the small heart is lit
export const heartFlightReturn = (time = heartFlightDuration) => Math.max(.4, (time - heartFlightDark) / returnRate);

// Smallest radius at which the heart, corners and notch included, covers the view.
function coverRadius(x, y, width, height) {
  const reach = outline.reduce((radius, point) => {
    const across = (point.x > 0 ? width - x : x) / Math.max(Math.abs(point.x), .001);
    const down = (point.y > 0 ? height - y : y) / Math.max(Math.abs(point.y), .001);
    return Math.max(radius, Math.min(across, down));
  }, 0);
  return reach * 1.06 + 28;
}

function zoomAt(time) {
  const near = ease(.66, 1.9, time);
  const land = ease(1.76, heartFlightDuration, time);
  return mix(mix(.18, .34, near), 1, land);
}

function drawFlight(host, tunnel, origin, time, velocity, clock) {
  const width = host.clientWidth;
  const height = host.clientHeight;
  const center = ease(.42, 1.92, time);
  const x = mix(origin.x, width / 2, center);
  const y = mix(origin.y, height / 2, center);
  const approach = ease(.66, 1.9, time);
  const arrival = ease(1.76, heartFlightDuration, time);
  const fill = coverRadius(x, y, width, height);
  const distantWidth = mix(origin.rx, Math.min(width, height) * .145, approach);
  const distantHeight = distantWidth * mix(origin.ry / origin.rx, .92, approach);

  tunnel.draw({
    x, y,
    rx: mix(distantWidth, fill, arrival),
    ry: mix(distantHeight, fill, arrival),
    shade: ease(0, heartFlightDark, time),
    aperture: ease(heartFlightDark, landing, time),
    opacity: ease(heartFlightDark, .7, time) * (1 - ease(2.72, heartFlightDuration, time)),
    zoom: zoomAt(time),
    trailingZoom: zoomAt(time - .095 * velocity),
    pointsOpacity: ease(.36, .95, time) * (1 - ease(2.82, heartFlightDuration, time)),
    time: clock,
  });
}

// One flight that can run both ways. `origin` is read on every frame, so the
// heart stays in place if the window changes size.
export function playHeartFlight({
  host, tunnel, origin, signal, inbound = false, home = 0, onFrame, onTurn, onLanding, onArrive, onHome,
}) {
  let frame = 0;
  let returning = inbound;
  let landed = false;
  let time = inbound ? heartFlightDuration : 0;
  let velocity = inbound ? 0 : 1;
  let clock = time;
  let last = performance.now();

  function render() {
    onFrame?.(time);
    drawFlight(host, tunnel, origin(), time, velocity, clock);
  }

  function tick(now) {
    // A long stall delays the flight instead of making it jump.
    const step = Math.min(.16, Math.max(0, (now - last) / 1000));
    last = now;
    clock += step;
    const pace = returning ? -(time <= heartFlightDark ? revealRate : returnRate) : 1;
    velocity += (pace - velocity) * (1 - Math.exp(-9 * step));
    time = Math.max(home, Math.min(heartFlightDuration, time + velocity * step));
    render();

    if (returning && !landed && time <= landing) {
      landed = true;
      onLanding?.();
    }
    if (returning && time <= home) onHome();
    else if (!returning && time >= heartFlightDuration) onArrive();
    else frame = requestAnimationFrame(tick);
  }

  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
  render();
  frame = requestAnimationFrame(tick);

  return {
    turnBack() {
      if (returning) return;
      returning = true;
      onTurn?.(heartFlightReturn(time));
    },
  };
}
