import { ShiftRun } from "../src/simulation.js";
import { aimPilot } from "./pilot.mjs";

const seeds = process.argv.slice(2).map(Number);
for (const seed of seeds.length ? seeds : [3, 8, 17, 29, 41]) {
  for (const dodge of [false, true]) {
    let hitsAtBoss = [],
      splits = [],
      g;
    g = new ShiftRun({
      seed,
      emit(event) {
        if (event === "boss")
          hitsAtBoss.push([
            g.chapter + 1,
            Math.round(g.integrity),
            g.crew.length,
            g.coreHits,
          ]);
        if (event === "bossDown") splits.push(Math.round(g.elapsed));
      },
    });
    for (
      let i = 0;
      i < 60 * 1300 && (g.phase === "playing" || g.phase === "clear");
      i++
    ) {
      if (i % 12 === 0) g.aim = aimPilot(g, dodge);
      g.tick(1 / 60);
    }
    console.log(
      JSON.stringify({
        seed,
        pilot: dodge ? "dodge" : "aim only",
        outcome: g.phase,
        seconds: Math.round(g.elapsed),
        shift: g.chapter + 1,
        leg: g.legIndex + 1,
        crew: g.peak,
        lost: g.lost,
        coreHits: g.coreHits,
        clock: Math.round(g.integrity),
        relays: g.relaysCut,
        hitsAtBoss,
        splits,
      }),
    );
  }
}
