import assert from "node:assert/strict";
import test from "node:test";
import { Readable } from "node:stream";
import { finds, readingSeconds } from "../src/finds.js";
import { shifts } from "../src/content.js";
import play, { validEvent } from "../api/play.js";
import report from "../api/report.js";
import { dashboard } from "../analytics/dashboard.js";
import { summarize, period } from "../analytics/summary.js";

const visitor = crypto.randomUUID();
const id = crypto.randomUUID();
const run = {
  type: "run",
  visitor,
  id,
  seq: 1,
  mode: "campaign",
  start: 1,
  shift: 1,
  leg: 1,
  stage: "leg",
  wave: 0,
  retry: false,
  seconds: 0,
  outcome: "active",
};
const empty = { players: [], depth: [], groups: [], clues: [] };

test("collector accepts the game vocabulary and bounds all stored quantities", () => {
  assert.ok(validEvent(run));
  assert.ok(validEvent({ ...run, mode: "survival", wave: 3 }));
  assert.ok(validEvent({ ...run, mode: "practice", start: 2, shift: 4 }));
  assert.ok(
    validEvent({
      ...run,
      shift: shifts.length,
      stage: "clear",
      outcome: "victory",
    }),
  );
  for (const bad of [
    { visitor: "name" },
    { start: 3 },
    { shift: 6 },
    { leg: 0 },
    { seq: 0 },
    { wave: 1 },
    { stage: "unsafe" },
    { retry: 1 },
    { seconds: -2 },
    { outcome: "victory" },
    { mode: "practice" },
  ]) {
    assert.equal(validEvent({ ...run, ...bad }), false);
  }
  for (const clue of finds) {
    const view = {
      type: "view",
      visitor,
      id,
      clue: clue.id,
      bothEnds: true,
      seconds: readingSeconds(clue),
    };
    assert.ok(validEvent(view));
    assert.ok(validEvent({ type: "found", visitor, clue: clue.id }));
    for (const bad of [
      { clue: "anything" },
      { seconds: 121 },
      { seconds: 1.5 },
      { bothEnds: null },
    ]) {
      assert.equal(validEvent({ ...view, ...bad }), false);
    }
  }
});

test("funnel separates people, repeat attempts, intermission exits, direct starts and endless play", () => {
  const row = {
    mode: "campaign",
    shift: 1,
    leg: 1,
    stage: "leg",
    state: "active",
    n: 1,
    retries: 0,
    wave: 0,
    seconds: 16,
    longest: 16,
  };
  const r = summarize({
    ...empty,
    players: [
      { mode: null, players: 3 },
      { mode: "campaign", players: 2 },
    ],
    depth: [
      { furthest: 1, n: 1, wins: 0 },
      { furthest: 5, n: 1, wins: 1 },
    ],
    groups: [
      { ...row, state: "idle", leg: 2, seconds: 40 },
      { ...row, state: "defeat", stage: "boss", shift: 2, seconds: 200 },
      { ...row, state: "quit", stage: "clear", shift: 1, seconds: 140 },
      {
        ...row,
        state: "victory",
        stage: "clear",
        shift: 5,
        seconds: 740,
        retries: 1,
      },
      { ...row, state: "victory", stage: "clear", shift: 5, mode: "practice" },
      {
        ...row,
        state: "active",
        mode: "survival",
        wave: 6,
        seconds: 112,
        longest: 112,
      },
      row,
    ],
    clues: [
      { clue: null, readers: 1 },
      { clue: finds[1].id, readers: 1 },
    ],
  });
  assert.deepEqual(
    r.progress.map((s) => s.reached),
    [5, 2, 1, 1, 1],
  );
  assert.deepEqual(
    r.progress.map((s) => s.cleared),
    [3, 1, 1, 1, 1],
  );
  assert.deepEqual(
    r.progress.map((s) => s.players),
    [2, 1, 1, 1, 1],
  );
  assert.equal(r.progress[0].left, 2);
  assert.equal(r.progress[0].parts[1].left, 1);
  assert.equal(r.progress[1].parts[4].deaths, 1);
  assert.equal(r.campaign.average, 280);
  assert.equal(r.campaign.wins, 1);
  assert.equal(r.campaign.retries, 1);
  assert.equal(r.survival.wave, 6);
  assert.equal(r.survival.average, null);
  assert.equal(r.clues[0].readers, 0);
  assert.equal(r.clues[1].readers, 1);
  assert.equal(r.pocket.readers, 1);
});

test("the dashboard has an empty state, bounded periods and all fifteen clues", () => {
  assert.equal(period("7"), 7);
  assert.equal(period("90"), 90);
  assert.equal(period("evil"), 30);
  const now = new Date().toISOString();
  const page = dashboard({
    ...summarize(empty),
    visitors: 0,
    returning: 0,
    repeated: 0,
    returned: 0,
    days: 30,
    now,
    from: now,
  });
  assert.match(page, /Waiting for the first visit/);
  assert.doesNotMatch(page, /NaN|undefined|Infinity/);
  for (const clue of finds) assert.ok(page.includes(clue.title));
});

async function status(handler, method, headers, chunks = []) {
  let code;
  const req = Readable.from(chunks);
  req.method = method;
  req.headers = headers;
  await handler(req, {
    setHeader() {},
    status(value) {
      code = value;
      return this;
    },
    end() {},
  });
  return code;
}
test("collector caps actual bytes before parsing even without a length header", async () => {
  const headers = {
    host: "pager-panic.bethbot.dev",
    origin: "https://pager-panic.bethbot.dev",
    "content-type": "application/json",
  };
  const chunks = [Buffer.alloc(1023, " "), Buffer.from("{}")];
  assert.equal(await status(play, "POST", headers, chunks), 413);
  assert.equal(
    await status(play, "POST", { ...headers, "content-length": "2" }, chunks),
    413,
  );
});
test("public hosts cannot serve the report, and the collector honors privacy signals and origin", async () => {
  for (const host of ["pager-panic.bethbot.dev", "pager-panic.vercel.app"]) {
    const headers = {
      host,
      origin: "https://" + host,
      "content-type": "application/json",
    };
    assert.equal(await status(report, "GET", headers), 404);
    assert.equal(
      await status(play, "POST", { ...headers, origin: "https://example.org" }),
      403,
    );
    assert.equal(
      await status(play, "POST", { ...headers, "content-length": "1025" }),
      413,
    );
    assert.equal(
      await status(play, "POST", { ...headers, "sec-gpc": "1" }),
      204,
    );
    assert.equal(await status(play, "POST", { ...headers, dnt: "1" }), 204);
  }
});
