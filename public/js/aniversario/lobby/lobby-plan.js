export const DISTANCE = 9;

export function layOut(width, height) {
  const upright = width / height < 0.85;
  const room = height < 480 ? height - 36 : height;
  const k = upright ? Math.min(width / 300, room / 600) : Math.min(room / 380, width / 680);
  const plan = upright
    ? { middle: 0.5, heartAt: 0.437, reachX: 128, reachY: 44, rise: 82, size: 126, least: 0.5, growth: 2.2, heart: 222, faint: 0.42 }
    : { middle: 0.4526, heartAt: 0.437, reachX: 238, reachY: 88, rise: 88, size: 128, least: 0.55, growth: 1, heart: 155, faint: 1 };
  const top = room * plan.middle;
  return {
    upright,
    width,
    height,
    x: width / 2,
    y: top,
    heartY: room * plan.heartAt,
    reachX: plan.reachX * k,
    reachY: plan.reachY * k,
    rise: plan.rise * k,
    growth: plan.growth,
    size: plan.size * k,
    least: plan.least,
    heart: plan.heart * k,
    faint: plan.faint,
    name: Math.min(top + (plan.reachY + plan.size * 0.5 + 28) * k, height - 30),
  };
}
