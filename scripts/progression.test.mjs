import assert from "node:assert/strict";
import { test } from "node:test";
import { ShiftRun } from "../src/simulation.js";
import { shifts } from "../src/content.js";
import { readSave } from "../src/storage.js";
import { spawnBoss, spawnWave } from "../src/waves.js";

function dismissBoss(game) {
  spawnBoss(game);
  const boss = game.boss;
  Object.assign(boss, { y: 90, phase: 3 });
  game.damage(boss, boss.hp, false);
  for (let frame = 0; frame < 140; frame++) game.tick(1 / 60);
}

test("a campaign dispatch holds the crew until the next shift is accepted once", () => {
  const events = [];
  const g = new ShiftRun({
    story: true,
    seed: 3,
    emit: (name) => events.push(name),
  });
  g.reward("hire");
  const count = g.crew.length;
  for (let chapter = 0; chapter < shifts.length - 1; chapter++) {
    dismissBoss(g);
    assert.equal(g.phase, "intermission");
    const time = g.elapsed;
    for (let i = 0; i < 500; i++) g.tick(1 / 60);
    assert.equal(g.elapsed, time);
    g.nextChapter();
    g.nextChapter();
    assert.equal(g.chapter, chapter + 1);
    assert.equal(g.crew.length, count);
  }
  dismissBoss(g);
  assert.equal(g.phase, "victory");
  assert.equal(
    events.filter((event) => event === "intermission").length,
    shifts.length - 1,
  );
});

test("survival keeps its build and wave across repeated trips through every arena", () => {
  const events = [];
  const g = new ShiftRun({
    seed: 17,
    mode: "survival",
    story: true,
    emit: (name) => events.push(name),
  });
  g.reward("ai");
  const count = g.crew.length;
  for (let i = 0; i < 15; i++) {
    // Jump the encounter clock, then use the normal boss damage and clear path.
    g.elapsed = 65 * (i + 1);
    g.tick(1 / 60);
    const wave = g.survivalWave;
    dismissBoss(g);
    assert.equal(g.phase, "playing");
    assert.equal(g.chapter, (i + 1) % shifts.length);
    assert.equal(g.survivalWave, wave);
    assert.equal(g.crew.length, count);
  }
  assert.equal(g.lap, 15 / shifts.length);
  assert.ok(!events.includes("victory") && !events.includes("intermission"));
  g.hurt(101, false);
  assert.equal(g.phase, "defeat");
});

test("later survival waves send larger, tougher formations more frequently", () => {
  function sample(seconds) {
    const game = new ShiftRun({ seed: 17, mode: "survival" });
    game.elapsed = seconds;
    game.waveIn = 0;
    game.targets.length = 0;
    game.tick(1 / 60);
    const group = game.targets.filter((t) => t.type === "enemy");
    return { count: group.length, hp: group[0].max, interval: game.waveIn };
  }
  const early = sample(0),
    late = sample(180),
    veteran = sample(1800);
  assert.ok(
    late.count > early.count &&
      late.hp > early.hp &&
      late.interval < early.interval,
  );
  assert.ok(veteran.hp > late.hp);
  const game = new ShiftRun({ mode: "survival" });
  game.survivalWave = 10000;
  for (let i = 0; i < 50; i++) spawnWave(game);
  assert.ok(game.targets.length <= 310);
});

test("an old campaign win opens the vault, and a partial save keeps its place", () => {
  const data = {
    unlocked: 2,
    badges: [],
    best: 38510,
    muted: true,
    survival: { seconds: 42, wave: 3, score: 4950 },
  };
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => JSON.stringify(data) },
  });
  try {
    assert.equal(readSave().unlocked, 2);
    data.badges.push("win");
    const returning = readSave();
    assert.equal(returning.unlocked, 3);
    assert.deepEqual(returning.survival, data.survival);
    assert.equal(returning.best, data.best);
    assert.equal(returning.muted, true);
    data.unlocked = 4;
    assert.equal(readSave().unlocked, 4);
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});
