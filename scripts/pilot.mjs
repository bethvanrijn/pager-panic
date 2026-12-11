// A reproducible test player. It chooses an aim point from current enemies,
// on-screen rounds and painted warnings at discrete reaction intervals.
export function aimPilot(g, dodge = true) {
  const edge = 181 - g.half;
  let goal = g.x,
    best = -Infinity;
  for (const t of g.targets) {
    if (t.dead) continue;
    let value;
    if (t.type === "relay") value = t.linked ? 735 : 595;
    else if (t.type === "boss") value = t.linked ? -1 : 452;
    else if (t.type === "crate") {
      value = 485;
      if (t.key === "repair") value += g.integrity < 70 ? 120 : -100;
      if (t.key === "double") value += g.crew.length < 75 ? 65 : -70;
      if (t.key === "hire" && g.crew.length < 7) value += 65;
    } else value = t.y + (t.y > 250 ? 145 : 0);
    value -= Math.abs(t.x - g.x) * 0.24;
    if (value > best) {
      best = value;
      goal =
        t.type === "boss"
          ? t.x + (t.phase === 1 ? -17 : t.phase === 2 ? 19 : 0)
          : t.x;
    }
  }
  goal = Math.max(-edge, Math.min(edge, goal));
  if (!dodge) return goal;
  let aim = goal,
    least = Infinity;
  const speed = 360 * g.speed;
  for (let x = -edge; x <= edge + 0.001; x += 4) {
    let cost = 0.74 * Math.abs(x - goal) + 0.16 * Math.abs(x - g.x);
    const positionAt = (dt) =>
      g.x +
      Math.sign(x - g.x) * Math.min(Math.abs(x - g.x), Math.max(0, dt) * speed);
    for (const p of g.hostileShots.active) {
      const dt = (344 - p.y) / p.vy;
      if (dt < -0.06 || dt > 0.78) continue;
      const dx = Math.abs(positionAt(dt) - (p.x + p.vx * dt));
      if (dx < 16) cost += (16 - dx) * (17 + 35 * (0.78 - dt));
    }
    for (const s of g.strikes) {
      if (s.hit || s.remaining > 0.84) continue;
      const dx = Math.abs(positionAt(s.remaining) - s.x);
      if (dx < s.half + 10) cost += (s.half + 10 - dx) * 19;
    }
    if (cost < least) {
      least = cost;
      aim = x;
    }
  }
  return aim;
}
