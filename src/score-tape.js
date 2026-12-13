import { LIMIT, clamp } from "./content.js";

// A run can carry its crew into the next shift, but points on each shift
// board always start at zero. The first victory ends ranked campaign play.
export function entries(game) {
  const { score } = game;
  if (!score) return [];
  if (game.mode === "survival") {
    const result = {
      score,
      seconds: Math.floor(game.elapsed),
      wave: game.survivalWave,
    };
    return ["survival", "survival-time"].map((board) => ({ board, ...result }));
  }
  if (game.lap) return [];
  const rows = [];
  if (game.shiftStarts[0] === 0) rows.push({ board: "campaign", score });
  game.shiftStarts.forEach((base, i) => {
    const points = (game.shiftStarts[i + 1] ?? score) - base;
    if (points > 0) rows.push({ board: "shift-" + (i + 1), score: points });
  });
  return rows;
}

// Store changes in the game controls only, never raw keys, pointer events,
// wall time or page activity. Send this only when the player posts a score.
export const steer = LIMIT + 1;
export const maxFrames = 60 * 60 * 60;
export const maxMoves = 200000;
export class ScoreTape {
  constructor({ seed, mode, chapter }) {
    this.seed = seed >>> 0;
    this.mode = mode;
    this.chapter = chapter;
    this.frames = 0;
    this.moves = [];
  }
  capture(game) {
    if (game.phase !== "playing" || (game.mode === "campaign" && game.lap))
      return;
    if (++this.frames > maxFrames || this.moves.length > maxMoves) return;
    const value = game.direction
      ? game.direction * steer
      : clamp(game.aim, -LIMIT, LIMIT);
    if (value !== this.moves.at(-1)) this.moves.push(this.frames, value);
  }
  snapshot(game) {
    const rows = entries(game);
    if (!rows.length) return null;
    const { seed, mode, chapter, frames, moves } = this;
    return {
      rows,
      board:
        mode === "survival"
          ? "survival"
          : chapter
            ? "shift-" + (chapter + 1)
            : "campaign",
      proof:
        frames <= maxFrames && moves.length <= maxMoves
          ? {
              seed,
              mode,
              chapter,
              frames,
              moves: moves.slice(),
              score: game.score,
            }
          : null,
    };
  }
}
