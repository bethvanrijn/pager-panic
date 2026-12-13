import { shifts, LIMIT } from "../src/content.js";
import { ShiftRun } from "../src/simulation.js";
import { entries, maxFrames, maxMoves, steer } from "../src/score-tape.js";

const integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

export function verify(proof) {
  const { seed, mode, chapter, frames, moves, score } = proof ?? {};
  if (
    !["campaign", "survival"].includes(mode) ||
    !integer(seed, 0, 0xffffffff) ||
    !integer(chapter, 0, mode === "campaign" ? shifts.length - 1 : 0) ||
    !integer(score, 1, 2147483647) ||
    !integer(frames, 1, maxFrames) ||
    !Array.isArray(moves) ||
    moves.length > maxMoves ||
    moves.length % 2 ||
    moves[0] !== 1
  )
    return null;
  for (let i = 0; i < moves.length; i += 2) {
    const aim = moves[i + 1];
    if (
      !integer(moves[i], i === 0 ? 1 : moves[i - 2] + 1, frames) ||
      !Number.isFinite(aim) ||
      (Math.abs(aim) > LIMIT && Math.abs(aim) !== steer)
    )
      return null;
  }
  // Run identical fixed steps headlessly. Chapter films and pauses do not
  // consume play ticks. Ignore client totals except as a consistency check.
  const game = new ShiftRun({ seed, chapter, mode });
  let i = 0,
    command = 0;
  for (let tick = 1; tick <= frames; tick++) {
    while (game.phase === "clear") game.tick(1 / 60);
    if (game.phase !== "playing") return null;
    if (moves[i] === tick) {
      command = moves[i + 1];
      i += 2;
    }
    game.direction = Math.abs(command) === steer ? Math.sign(command) : 0;
    if (!game.direction) game.aim = command;
    game.tick(1 / 60);
  }
  return game.score === score ? entries(game) : null;
}
