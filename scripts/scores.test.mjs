import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { ShiftRun } from "../src/simulation.js";
import { ScoreTape, entries, maxFrames } from "../src/score-tape.js";
import { verify } from "../leaderboard/verify.js";
import scores, { playerId } from "../api/scores.js";
import { aimPilot } from "./pilot.mjs";

function play({
  mode = "campaign",
  chapter = 0,
  full = false,
  seed = 17,
} = {}) {
  const options = { mode, chapter, seed, story: true };
  const game = new ShiftRun(options);
  const tape = new ScoreTape(options);
  for (let i = 0; i < 90000; i++) {
    if (game.phase === "intermission") game.nextChapter();
    if (full && i % 12 === 0) game.aim = aimPilot(game);
    if (!full && i > 100) game.direction = i % 120 < 60 ? 1 : -1;
    tape.capture(game);
    game.tick(1 / 60);
    if (["defeat", "victory"].includes(game.phase)) break;
  }
  const { proof, rows } = tape.snapshot(game);
  assert.deepEqual(verify(JSON.parse(JSON.stringify(proof))), rows);
  return { game, proof, rows };
}
test("the replay confirms an entire five-shift run, isolating points and excluding overtime", () => {
  const { game, rows } = play({ full: true });
  assert.equal(game.phase, "victory");
  assert.equal(rows.length, 6);
  assert.equal(rows[0].board, "campaign");
  assert.equal(
    rows[0].score,
    rows.slice(1).reduce((s, r) => s + r.score, 0),
  );
  assert.deepEqual(
    rows.slice(1).map((r) => r.board),
    ["shift-1", "shift-2", "shift-3", "shift-4", "shift-5"],
  );
  game.overtime();
  assert.deepEqual(entries(game), []);
});
test("direct starts only post the shifts played, Survival posts points and time", () => {
  const direct = play({ chapter: 4 });
  assert.deepEqual(direct.rows, [
    { board: "shift-5", score: direct.game.score },
  ]);
  const { game, rows } = play({ mode: "survival", full: true });
  assert.equal(game.phase, "defeat");
  assert.deepEqual(
    rows.map((r) => r.board),
    ["survival", "survival-time"],
  );
  assert.equal(rows[0].wave, game.survivalWave);
  assert.equal(rows[1].seconds, Math.floor(game.elapsed));
});
test("invalid totals, extra frames after death and corrupt input cannot post", () => {
  const { proof } = play();
  for (const change of [
    { score: proof.score + 100 },
    { frames: proof.frames + 1 },
    { frames: maxFrames + 1 },
    { chapter: 8 },
    { mode: "x" },
    { moves: [1, 5000] },
    { moves: [1, 0, 1, 0] },
    { moves: [1, null] },
    { moves: [2, 0] },
    { moves: [] },
  ]) {
    assert.equal(verify({ ...proof, ...change }), null);
  }
});
test("only explicit posts with a separate key and three initials can submit", async () => {
  const key = crypto.randomUUID();
  assert.notEqual(playerId(key), key);
  assert.equal(playerId("CAB"), null);
  const headers = {
    host: "pager-panic.bethbot.dev",
    origin: "https://pager-panic.bethbot.dev",
    "content-type": "application/json",
    "x-arcade-key": key,
  };
  const send = async (initials, overrides = {}) => {
    let value;
    const req = Readable.from([Buffer.from(JSON.stringify({ initials }))]);
    req.method = "POST";
    req.headers = { ...headers, ...overrides };
    await scores(req, {
      setHeader() {},
      status(n) {
        value = n;
        return this;
      },
      end() {},
    });
    return value;
  };
  assert.equal(await send("CAB", { origin: "https://example.org" }), 403);
  assert.equal(await send("CAB", { "x-arcade-key": "" }), 400);
  assert.equal(await send("A".repeat(3_500_000)), 413);
  assert.equal(await send("CAB", { "content-type": "text/plain" }), 415);
  for (const s of ["ABCDEF", "<x>", "", null, "A 1", ["BOB"]])
    assert.equal(await send(s), 400);
  assert.equal(await send("CAB"), 422);
});
