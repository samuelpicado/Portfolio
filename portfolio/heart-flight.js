const clamp = value => Math.max(0, Math.min(1, value));
const mix = (start, end, t) => start + (end - start) * t;

function ease(start, end, time) {
  const t = clamp((time - start) / (end - start));
  return t ** 3 * (t * (6 * t - 15) + 10);
}

export const heartFlightDuration = 3.05;

export function playHeartFlight({ dialog, tunnel, origin, startedAt, finish, signal }) {
  let frame = 0;

  function draw(now) {
    const time = Math.max(0, Math.min(heartFlightDuration, (now - startedAt) / 1000));
    const width = dialog.clientWidth;
    const height = dialog.clientHeight;
    const center = ease(.42, 1.92, time);
    const x = mix(origin.x, width / 2, center);
    const y = mix(origin.y, height / 2, center);
    const approach = ease(.66, 1.9, time);
    const arrival = ease(1.76, heartFlightDuration, time);
    const fill = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 28;
    const distantWidth = mix(origin.rx, Math.min(width, height) * .145, approach);
    const distantHeight = mix(origin.ry, distantWidth * .92, approach);
    const rx = mix(mix(origin.rx, distantWidth, approach), fill, arrival);
    const ry = mix(mix(origin.ry, distantHeight, approach), fill, arrival);
    const zoomAt = t => {
      const near = ease(.66, 1.9, t);
      const land = ease(1.76, heartFlightDuration, t);
      return mix(mix(.18, .34, near), 1, land);
    };
    const exposureStart = time - .095;

    tunnel.draw({
      x, y, rx, ry,
      progress: clamp((time - .5) / (heartFlightDuration - .5)),
      opacity: ease(.1, .58, time) * (1 - ease(2.72, heartFlightDuration, time)),
      zoom: zoomAt(time),
      trailingZoom: zoomAt(exposureStart),
      pointsOpacity: ease(.36, .95, time) * (1 - ease(2.82, heartFlightDuration, time)),
      time,
    });

    if (time >= heartFlightDuration) {
      finish();
      return;
    }
    frame = requestAnimationFrame(draw);
  }

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
  }, { once: true });

  draw(startedAt);
}
