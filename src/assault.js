import { addEnemy, crate } from "./waves.js";
import { clamp, FRONT } from "./content.js";

// A rank enters as soon as there is room in the shared enemy budget. Count
// every unit announced on the warning, including ranks still off the bridge.
export function advanceAssault(g, dt) {
  const spec = g.level.assaults[g.assaultNo];
  if (!g.assault && spec && g.time >= spec.at) {
    const rows = spec.rows + Math.min(3, g.lap);
    g.assault = {
      ...spec,
      rows,
      total: rows * spec.cols,
      remaining: rows * spec.cols,
      sent: 0,
      stopped: 0,
      warning: 2.8,
      nextRank: 0,
      contact: 0,
      leaks: 0,
      impactIn: 0,
      side: g.random() < 0.5 ? -1 : 1,
    };
    g.assaultNo++;
    g.assaults++;
    g.emit("assault", { name: spec.name, count: g.assault.total });
  }
  const a = g.assault;
  if (!a) return;
  a.warning -= dt;
  if (a.warning > 0 || a.sent === a.total) return;
  a.nextRank -= dt;
  if (a.nextRank > 0) return;
  const row = Math.floor(a.sent / a.cols);
  const end = (row + 1) * a.cols;
  while (a.sent < end) {
    const col = a.sent % a.cols;
    const x = (col / (a.cols - 1) - 0.5) * 356 + (row % 2 ? 3 : -3);
    const armored = (col + row * 2) % 7 === 0;
    const kind = armored
      ? "tank"
      : g.chapter === 0
        ? "kid"
        : col % 4
          ? "swarm"
          : "drone";
    const t = addEnemy(
      g,
      kind,
      clamp(x, -181, 181),
      8 + Math.abs(x) * 0.15,
      0,
      armored && row % 3 === 0,
    );
    if (!t) return;
    t.assault = true;
    t.weight = armored ? (g.chapter === 0 ? 2 : 3) : 1;
    if (g.chapter > 0 && row % 3 === 1) {
      // Flank detachments converge below the main column. Both shoulders
      // are telegraphed on the assault banner before any rank enters.
      t.x = (col % 2 ? 1 : -1) * (188 + (col % 4) * 4);
      t.y = 82 + (col % 5) * 13;
      t.flankTarget = x * 0.74;
    }
    t.speed = a.speed * (1 + (col % 3) * 0.04 + Math.min(4, g.lap) * 0.045);
    t.hp = t.max = armored ? [11, 27, 48][g.chapter] : [2, 6, 11][g.chapter];
    t.size = armored ? 40 : 29;
    // The shoulders fold inward as the rear ranks catch the armored vanguard.
    t.drift =
      -Math.sign(x) * (row % 3 === 0 ? 0.26 : 0.13) +
      a.side * (row % 2 ? 0.08 : -0.08);
    a.sent++;
  }
  a.nextRank = [0.24, 0.18, 0.13][g.chapter];
}

// Compact ranks push as a group. Ordinary contact grace still protects the
// player from frame-rate-dependent damage elsewhere in the game.
export function resolvePressure(g, dt) {
  const a = g.assault;
  if (!a) return;
  a.impactIn -= dt;
  if ((a.contact || a.leaks) && (a.impactIn <= 0 || a.remaining === 0)) {
    const bodies = Math.ceil(a.contact / [9, 6, 5][g.chapter]);
    const blocked = Math.min(g.shield, bodies);
    g.shield -= blocked;
    const lost = Math.min(g.crew.length - 1, bodies - blocked);
    if (lost) {
      g.crew.length -= lost;
      g.lost += lost;
      g.layout();
    }
    const clock =
      Math.ceil(a.leaks / (g.chapter === 0 ? 10 : 7)) +
      2 * (bodies - blocked - lost);
    g.assaultLoss += lost;
    g.assaultDamage += clock;
    g.sinceHurt = 0;
    const impact = [
      lost ? "Crew −" + lost : "",
      blocked ? "Shield −" + blocked : "",
    ]
      .filter(Boolean)
      .join(" · ");
    if (clock) g.hurt(clock, false, impact);
    else g.emit("hurt", { x: g.x, y: FRONT, text: impact, contact: true });
    a.contact = 0;
    a.leaks = 0;
    a.impactIn = 0.56;
  }
  if (g.phase === "playing" && a.remaining === 0) {
    g.assault = null;
    g.waveIn = 2.8;
    g.incidentIn = Math.max(4, g.incidentIn);
    const relief = a.stopped >= Math.ceil(a.total * 0.35);
    if (relief) {
      crate(
        g,
        g.crew.length < 26 ? "union" : g.integrity < 80 ? "repair" : "shield",
        g.x,
        132,
        5 + g.chapter * 3,
      );
      g.dropIn = Math.max(6, g.dropIn);
    }
    g.emit("assaultClear", {
      name: a.name,
      stopped: a.stopped,
      total: a.total,
      relief,
    });
  }
}
