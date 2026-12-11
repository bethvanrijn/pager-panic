import assert from "node:assert/strict";
import { test } from "node:test";
import { ShiftRun } from "../src/simulation.js";
import { aimPilot } from "./pilot.mjs";

function fly(steer) {
  let result;
  const game = new ShiftRun({
    chapter: 2,
    seed: 17,
    emit(name, event) {
      if (name === "assaultClear") result = event;
    },
  });
  game.recruit("dev", 25);
  game.recruit("agent", 26);
  game.recruit("oracle", 30);
  assert.equal(game.crew.length, 96);
  Object.assign(game, {
    power: 7,
    rate: 2.65,
    pierce: 4,
    splash: 3,
    crit: 0.18,
    targets: [],
    time: 114,
    legIndex: 3,
    assaultNo: 1,
    dropIn: 99,
    waveIn: 99,
  });
  let peak = 0;
  for (let i = 0; i < 60 * 32 && !result; i++) {
    if (steer && i % 12 === 0) game.aim = aimPilot(game);
    game.tick(1 / 60);
    peak = Math.max(
      peak,
      game.targets.filter((t) => t.assault && !t.dead).length,
    );
  }
  assert.equal(result.total, 320);
  assert.ok(peak >= 20);
  assert.equal(result.relief, result.stopped >= Math.ceil(result.total * 0.35));
  return {
    stopped: result.stopped,
    crewLost: game.assaultLoss,
    clockDamage: game.assaultDamage,
    peak,
  };
}

test("the orbital assault can break a fully equipped crew and rewards interception", () => {
  const parked = fly(false),
    piloted = fly(true);
  assert.ok(parked.crewLost > 0 && parked.clockDamage > 0);
  assert.ok(
    piloted.stopped > parked.stopped &&
      piloted.crewLost < parked.crewLost &&
      piloted.clockDamage < parked.clockDamage,
  );
  console.log({ parked, piloted });
});
