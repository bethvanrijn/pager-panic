import { LANES, enemies, clamp } from "./content.js";
import { curtain } from "./fire.js";
export function addEnemy(g, kind, x, y, phase = 0, armed = false) {
  if (g.targets.length >= 310) return;
  const def = enemies[kind],
    mult = 1 + 0.28 * g.chapter + 0.1 * g.legIndex + g.lap * 0.35;
  const hp = Math.ceil(
    def.hp * (mult + Math.max(0, g.survivalWave - 1) * 0.065),
  );
  const enemy = {
    id: g.id++,
    type: "enemy",
    kind,
    x,
    base: x,
    y,
    r: def.radius,
    hp,
    max: hp,
    size: def.size,
    speed: def.speed * (1 + Math.min(0.75, g.lap * 0.085)),
    age: 0,
    armed,
    fireIn: kind === "wing" ? 0.54 : 0.95 + (g.id % 6) * 0.12,
    phase,
    flash: 0,
  };
  g.targets.push(enemy);
  return enemy;
}
export function crate(g, key, x, y, hp, marked = false) {
  g.targets.push({
    id: g.id++,
    type: "crate",
    marked: marked && g.mode === "campaign",
    kind: "crate",
    key,
    x,
    y,
    r: 22,
    size: 54,
    hp,
    max: hp,
    age: 0,
    flash: 0,
  });
}
export function dropPair(g) {
  const deck = g.level.drops,
    side = g.random() < 0.5 ? 1 : -1;
  let a = deck[Math.floor(g.random() * deck.length)],
    b = deck[Math.floor(g.random() * deck.length)];
  if (g.dropNo === 0)
    [a, b] =
      g.chapter === 0
        ? ["ai", "gpu"]
        : g.chapter === 1
          ? ["rover", "pierce"]
          : ["oracle", "double"];
  if (g.dropNo === 1 && g.chapter === 0) {
    a = "double";
    b = "power";
  }
  if (g.crew.length < 4 && g.dropNo > 1) a = "hire";
  if (g.integrity < 42) b = "repair";
  if (a === b) b = a === "shield" ? "power" : "shield";
  const hp =
    3 +
    g.chapter * 4 +
    Math.min(32, Math.floor(g.crew.length * 0.36)) +
    g.lap * 4;
  crate(g, a, side * LANES[1], 20, hp, g.dropNo % 2 === 0);
  crate(g, b, side * LANES[4], 18, hp + 1, g.dropNo % 2 === 1);
  for (const box of g.targets.slice(-2)) box.pair = g.dropNo;
  g.dropNo++;
}
export function addRelay(g, x, linked = false) {
  const hp = (linked ? g.level.shieldHP : g.level.relayHP) * (1 + g.lap * 0.32);
  g.targets.push({
    type: "relay",
    marked: linked && g.mode === "campaign" && g.chapter >= 3,
    kind: "relay",
    id: g.id++,
    x,
    y: linked ? 128 : 10,
    r: 17,
    size: 49,
    hp,
    max: hp,
    age: 0,
    flash: 0,
    linked,
    armed: true,
    fireIn: 1.35,
    upload: 6.8,
  });
}
export function stamp(g, x, half, windup, marking) {
  g.strikes.push({
    x,
    half,
    remaining: windup,
    total: windup,
    hit: false,
    ...marking,
  });
}
export function echoStrike(g) {
  stamp(g, clamp(g.x, -155, 155), 30, 1.28, { echo: true });
  g.emit("echo");
}
export function carrierSweep(g, direction) {
  for (let i = 0; i < 3; i++) {
    stamp(g, direction * (i - 1) * 78, 32, 1.25 + i * 0.48, { beat: i + 1 });
  }
  g.emit("sweep");
}
export function incident(g) {
  const set = g.leg.incident,
    seq = g.incidentNo++;
  const kind = set === "mixed" ? ["uplink", "scan", "curtain"][seq % 3] : set;
  if (kind === "echo") echoStrike(g);
  else if (kind === "sweep") carrierSweep(g, seq % 2 ? -1 : 1);
  else if (kind === "uplink") {
    addRelay(g, (seq % 2 ? 1 : -1) * (104 + g.random() * 34));
    g.emit("uplink");
  } else if (kind === "scan") {
    stamp(g, clamp(g.x, -155, 155), 29 + g.chapter * 3, 1.34);
    g.emit("warn", { x: g.x });
  } else if (kind === "curtain") {
    curtain(g, [-60, 0, 60][Math.floor(g.random() * 3)]);
  }
}
export function spawnWave(g, escort = false) {
  const seq = g.waveNo++,
    deck = g.level.deck;
  const n = Math.min(
    40,
    (escort ? 3 + g.chapter * 2 : g.level.count + 2 * g.legIndex) +
      Math.min(12, g.lap * 2) +
      Math.min(14, Math.floor(g.survivalWave * 0.7)),
  );
  const center = LANES[Math.floor(g.random() * 5)],
    sign = center < 0 ? -1 : 1;
  const formation = escort ? "pincer" : g.leg.formation;
  const kind = deck[seq % deck.length];
  for (let i = 0; i < n; i++) {
    const col = i % 5,
      row = Math.floor(i / 5),
      spread = (col - (Math.min(5, n - row * 5) - 1) / 2) * 17;
    let x = center + spread,
      y = -5 - row * 21,
      k = kind;
    switch (formation) {
      case "ribbon":
        x =
          (i % 2 ? 1 : -1) *
          (65 + 38 * Math.sin(Math.floor(i / 2) * 0.7 + seq));
        y -= Math.floor(i / 2) * 12;
        break;
      case "chevron":
        x = clamp(center * 0.4 + ((i % 7) - 3) * 28, -176, 176);
        y -= Math.abs((i % 7) - 3) * 21 + Math.floor(i / 7) * 22;
        break;
      case "pincer":
        x = (i % 2 ? 1 : -1) * (126 - (Math.floor(i / 2) % 4) * 16);
        y -= Math.floor(i / 2) * 5;
        break;
      case "echelon":
        x = sign * (135 - (i % 7) * 23);
        y -= (i % 7) * 9;
        break;
      case "escort":
        x = clamp(center, -100, 100) + spread;
        k =
          i % 6 === 0
            ? "tank"
            : i % 3 === 0
              ? "fork"
              : deck[(seq + 1) % deck.length];
        break;
      case "cross":
        x = (i % 2 ? 1 : -1) * (145 - (Math.floor(i / 2) % 4) * 14);
        k = i % 4 === 0 ? "hacker" : "wisp";
        y -= Math.floor(i / 2) * 8;
        break;
    }
    if (k === "tank" && i % 6 !== 0) k = "drone";
    if (k === "fork" && i % 3 !== 0) k = "kid";
    const armed =
      i % (g.survivalWave >= 6 ? 3 : 4) === 0 ||
      (formation === "cross" && i % 4 === 1);
    addEnemy(g, k, clamp(x, -179, 179), y, seq * 0.7 + row * 0.3, armed);
  }
  // Aircraft enter from the shoulder at altitude, cross the lane and depart.
  // Alternating entry points let a player pre-aim or leave the flank to dodge.
  if ((g.chapter > 0 || g.legIndex > 0) && seq % 3 === 1) {
    const side = seq % 2 ? 1 : -1;
    addEnemy(g, "wing", 208 * side, 59 + (seq % 4) * 14, 0, true);
    if (g.chapter > 0) addEnemy(g, "wing", -220 * side, 96, 0, true);
    if (g.chapter === 2) addEnemy(g, "wing", 244 * side, 71, 0, true);
  }
  if (!escort && seq % 4 === 2) {
    const anchor = center > 0 ? -96 : 96,
      rows = 2 + g.chapter * 2 + Math.min(3, g.lap);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < 5; c++) {
        addEnemy(
          g,
          g.chapter ? "swarm" : "kid",
          anchor + (c - 2) * 14 + (r % 2) * 7,
          -12 - r * 18,
          seq,
          r === 0 && c === 2,
        );
      }
  }
}
export function spawnBoss(g) {
  const hp = Math.round(g.level.hp * (1 + g.lap * 0.65));
  const boss = {
    id: g.id++,
    type: "boss",
    kind: g.level.boss,
    x: 0,
    y: -35,
    r: 48,
    size: g.level.bossSize,
    age: 0,
    flash: 0,
    hp,
    max: hp,
    phase: 1,
    attack: 0.15,
    stamp: 0,
    volley: 0,
    fireIn: 0.7,
    armed: true,
    linked: false,
    guard: 0,
  };
  g.boss = boss;
  g.targets.push(boss);
  g.emit("boss", { text: g.level.bossName });
}
