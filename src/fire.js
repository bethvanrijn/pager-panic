import { CORE_Y, CORE_RADIUS, clamp } from "./content.js";

export class ShotPool {
  constructor(max) {
    this.max = max;
    this.active = [];
    this.free = [];
  }
  add(data) {
    if (this.active.length >= this.max) return;
    this.active.push(Object.assign(this.free.pop() || {}, data));
    return true;
  }
  sweep() {
    let w = 0;
    for (const p of this.active) {
      if (p.dead) this.free.push(p);
      else this.active[w++] = p;
    }
    this.active.length = w;
  }
  clear() {
    this.free.push(...this.active);
    this.active.length = 0;
  }
}
// Heading is measured from the downward axis. Once a round leaves the barrel
// it keeps that heading, so a player can bait a volley into an empty lane.
function shot(g, x, y, angle, speed, heavy = false) {
  if (
    g.hostileShots.add({
      x,
      y,
      vx: Math.sin(angle) * speed,
      vy: Math.cos(angle) * speed,
      r: heavy ? 4.2 : 3.2,
      heavy,
      dead: false,
    })
  )
    g.hostileFired++;
}
function aim(g, t, lead = 0) {
  const intercept = g.x + clamp(g.velocity * lead, -38, 38);
  return clamp(Math.atan2(intercept - t.x, CORE_Y - t.y), -1.02, 1.02);
}
function fan(g, t, heading, count, spacing, speed, heavy = false) {
  for (let i = 0; i < count; i++) {
    const angle = clamp(heading + (i - (count - 1) / 2) * spacing, -1.3, 1.3);
    shot(g, t.x, t.y + t.r * 0.52, angle, speed, heavy);
  }
}
export function enemyVolley(g, t) {
  const speed = 99 + 12 * g.chapter + Math.min(28, g.lap * 5);
  switch (t.kind) {
    case "chime":
      fan(g, t, 0, 2, 0.48, speed);
      break;
    case "tank":
    case "relay":
      fan(g, t, aim(g, t, 0.18), 3, 0.19, speed, true);
      break;
    case "wing":
      fan(g, t, aim(g, t, 0.13), g.chapter === 2 ? 3 : 2, 0.115, speed * 1.09);
      break;
    case "wisp":
    case "hacker":
      fan(g, t, aim(g, t), 2, 0.15, speed * 1.13);
      break;
    case "fork":
      fan(g, t, 0, 3, 0.24, speed * 0.92);
      break;
    default:
      fan(g, t, aim(g, t), 1, 0, speed);
  }
  g.emit("enemyFire");
}
export function curtain(g, gap) {
  // Guaranteed opening inside the narrowest movement range of a full crew.
  for (let x = -180; x <= 180; x += 15) {
    if (Math.abs(x - gap) > 26) shot(g, x, 10, 0, 103 + g.chapter * 9, true);
  }
  g.emit("curtain");
}
export function replayFan(g, t) {
  fan(
    g,
    { x: t.echoX, y: t.echoY, r: t.r },
    t.echoHeading,
    t.echoCount,
    0.18,
    t.echoSpeed,
    true,
  );
  g.emit("enemyFire");
}
export function bossVolley(g, t) {
  const speed = 117 + g.chapter * 10 + Math.min(30, g.lap * 6);
  const heading = aim(g, t);
  if (t.kind === "worm") {
    t.echoX = t.x + (t.volley % 2 ? 24 : -24);
    t.echoY = t.y;
    t.echoHeading = heading;
    t.echoSpeed = speed;
    t.echoCount = t.phase === 1 ? 4 : 6;
    t.echoIn = 0.52;
    replayFan(g, t);
    return;
  } else if (t.kind === "director") {
    const side = t.volley % 2 ? -1 : 1;
    for (const bank of [-1, 1]) {
      if (
        bank === 1 &&
        g.mode === "campaign" &&
        !g.lap &&
        t.phase === 3 &&
        t.loosePaperAt === undefined
      ) {
        t.loosePaperAt = t.age;
        continue;
      }
      const horn = { x: t.x + bank * 35, y: t.y, r: 13 };
      fan(
        g,
        horn,
        bank * -0.22 + side * 0.2,
        t.phase + 2,
        0.17,
        speed,
        bank === side,
      );
    }
  } else if (t.kind === "tyrant") {
    fan(g, t, heading, t.phase === 1 ? 3 : 5, 0.145, speed, true);
  } else if (t.kind === "bearer") {
    for (const side of [-1, 1]) {
      const head = { x: t.x + side * 29, y: t.y + 5, r: 14 };
      fan(
        g,
        head,
        aim(g, head, 0.17) + side * 0.085,
        t.phase === 1 ? 2 : 3,
        0.16,
        speed,
      );
    }
  } else if (t.phase >= 2 && t.volley % 3 === 0) {
    curtain(g, [-60, 0, 60][Math.floor(t.volley / 3) % 3]);
  } else {
    fan(g, t, heading, 3 + t.phase * 2, 0.135, speed, true);
  }
  g.emit("enemyFire");
}
export function advanceFire(g, dt) {
  for (const p of g.hostileShots.active) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.y > 417 || Math.abs(p.x) > 207) {
      p.dead = true;
      continue;
    }
    const radius = CORE_RADIUS + p.r;
    if ((p.x - g.x) ** 2 + (p.y - CORE_Y) ** 2 <= radius * radius) {
      p.dead = true;
      g.hitCore(p.heavy ? 12 : 8);
      if (g.phase === "defeat") break;
    }
  }
  g.hostileShots.sweep();
}
