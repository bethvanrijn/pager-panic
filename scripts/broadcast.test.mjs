import assert from "node:assert/strict";
import { test } from "node:test";
import { ShiftRun } from "../src/simulation.js";
import { echoStrike, carrierSweep, spawnBoss } from "../src/waves.js";

test("Cold Storage repeats the marked lane even if Nell changes lanes", () => {
  const hits = [];
  const g = new ShiftRun({
    chapter: 3,
    emit: (name, e) => {
      if (name === "stamp") hits.push(e.x);
    },
  });
  g.x = 55;
  echoStrike(g);
  g.aim = -55;
  for (let i = 0; i < 160; i++) g.tick(1 / 60);
  assert.deepEqual(hits, [55, 55]);
});

test("the carrier sweep leaves the first band open before the last one fires", () => {
  const g = new ShiftRun({ chapter: 4 });
  for (const direction of [-1, 1]) {
    g.strikes.length = 0;
    carrierSweep(g, direction);
    assert.deepEqual(
      g.strikes.map((s) => s.beat),
      [1, 2, 3],
    );
    assert.ok(g.strikes[2].x * direction > 0);
    assert.ok(g.strikes[2].remaining - g.strikes[0].remaining > 0.9);
    assert.ok(
      Math.abs(g.strikes[1].x - g.strikes[0].x) > g.strikes[0].half * 2,
    );
  }
});

test("Tape Worm replays a fan from the recorded reel position", () => {
  const g = new ShiftRun({ chapter: 3 });
  spawnBoss(g);
  const boss = g.boss;
  Object.assign(boss, { y: 97, fireIn: 0, attack: 100 });
  g.moveBoss(boss, 1 / 60);
  const first = g.hostileShots.active.map(({ x, y, vx, vy }) => [x, y, vx, vy]);
  assert.equal(first.length, 4);
  g.x = 100;
  boss.phase = 2; // A phase change must not alter an already recorded volley.
  boss.age += 0.6;
  g.moveBoss(boss, 0.6);
  assert.deepEqual(
    g.hostileShots.active.slice(4).map(({ x, y, vx, vy }) => [x, y, vx, vy]),
    first,
  );
});
