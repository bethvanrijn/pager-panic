import assert from "node:assert/strict";
import { test } from "node:test";
import { ShiftRun } from "../src/simulation.js";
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
  for (let chapter = 0; chapter < 2; chapter++) {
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
  assert.equal(events.filter((event) => event === "intermission").length, 2);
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
    assert.equal(g.chapter, (i + 1) % 3);
    assert.equal(g.survivalWave, wave);
    assert.equal(g.crew.length, count);
  }
  assert.equal(g.lap, 5);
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
