import assert from "node:assert/strict";
import { test } from "node:test";
import { ShiftRun } from "../src/simulation.js";
import { dropPair, spawnBoss } from "../src/waves.js";
import { bossVolley } from "../src/fire.js";
import { keepFind, readPocket } from "../src/storage.js";

test("a supply pair pays exactly one reward and the paper follows the marked box", () => {
  for (const marked of [true, false]) {
    const events = [];
    const run = new ShiftRun({ emit: (name) => events.push(name) });
    run.targets = [];
    dropPair(run);
    assert.equal(run.targets.filter((t) => t.marked).length, 1);
    const target = run.targets.find((t) => t.marked === marked);
    run.damage(target, target.hp, false);
    assert.equal(events.filter((e) => e === "packing").length, Number(marked));
    assert.equal(run.opened, 1);
    assert.ok(run.targets.every((t) => t.dead));
  }
});

test("one late campaign horn misfires, then both banks work again", () => {
  for (const mode of ["campaign", "survival"]) {
    const g = new ShiftRun({ chapter: 4, mode });
    spawnBoss(g);
    const t = g.boss;
    t.phase = 3;
    t.age = 11;
    bossVolley(g, t);
    assert.equal(g.hostileShots.active.length, mode === "campaign" ? 5 : 10);
    const before = g.hostileShots.active.length;
    bossVolley(g, t);
    assert.equal(g.hostileShots.active.length - before, 10);
  }
});

test("found objects survive independent writes, corrupted entries and blocked storage", () => {
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (k, v) => memory.set(k, v),
  };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  try {
    keepFind("ten-past");
    keepFind("web-study");
    keepFind("ten-past");
    memory.set("pager-panic.pocket.v1.brush", "broken");
    assert.deepEqual(readPocket(), ["ten-past", "web-study"]);
    keepFind("brush");
    assert.deepEqual(readPocket(), ["ten-past", "web-study", "brush"]);
    storage.getItem = () => {
      throw new Error("Disabled");
    };
    assert.doesNotThrow(() => keepFind("pears"));
    assert.deepEqual(readPocket(), []);
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});
