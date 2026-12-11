import { LANES, enemies, clamp } from "./content.js";
export function addEnemy(g, kind, x, y, phase = 0) {
  if (g.targets.length >= 310) return;
  const def = enemies[kind],
    mult = 1 + 0.15 * g.chapter + g.lap * 0.35;
  const hp = Math.ceil(def.hp * mult);
  g.targets.push({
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
    phase,
    flash: 0,
  });
}
export function crate(g, key, x, y, hp) {
  g.targets.push({
    id: g.id++,
    type: "crate",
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
    Math.min(22, Math.floor(g.crew.length * 0.23)) +
    g.lap * 4;
  crate(g, a, side * LANES[1], 20, hp);
  crate(g, b, side * LANES[4], 18, hp + 1);
  for (const box of g.targets.slice(-2)) box.pair = g.dropNo;
  g.dropNo++;
}
export function spawnWave(g, escort = false) {
  const seq = g.waveNo++,
    n = escort
      ? 3 + g.chapter * 2
      : Math.min(48, g.level.count + Math.floor(g.time / 10) + g.lap * 3);
  const deck = g.level.deck,
    center = LANES[Math.floor(g.random() * 5)],
    kind = deck[seq % deck.length];
  // Set-piece rushes spread across two lanes and read as a crowd at first sight.
  if (!escort && seq % 4 === 2) {
    const anchor = center > 0 ? -94 : 94,
      rows = 2 + g.chapter * 2 + Math.min(3, g.lap);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < 5; c++)
        addEnemy(
          g,
          g.chapter ? "swarm" : "kid",
          anchor + (c - 2) * 14 + (r % 2) * 7,
          -12 - r * 18,
          seq,
        );
  }
  const columns = kind === "swarm" ? 7 : Math.min(5, n);
  for (let i = 0; i < n; i++) {
    const col = i % columns,
      row = Math.floor(i / columns);
    const spread =
      (col - (Math.min(columns, n - row * columns) - 1) / 2) *
      (kind === "swarm" ? 15 : 21);
    const x = clamp(center + spread + (row % 2) * 6, -180, 180);
    const k =
      kind === "tank" && i > Math.max(1, g.chapter)
        ? "drone"
        : kind === "fork" && i % 3
          ? "kid"
          : kind;
    addEnemy(
      g,
      k,
      x,
      -5 - row * 23 - (kind === "swarm" ? Math.abs(spread) * 0.48 : 0),
      seq * 0.7 + row * 0.3,
    );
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
    size: [148, 157, 174][g.chapter],
    age: 0,
    flash: 0,
    hp,
    max: hp,
    phase: 1,
    attack: 0.15,
    stamp: 0,
    guard: 0,
  };
  g.boss = boss;
  g.targets.push(boss);
  g.emit("boss", { text: g.level.bossName });
}
