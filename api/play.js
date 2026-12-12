import { neon } from "@neondatabase/serverless";
import { shifts } from "../src/content.js";
import { finds, readingSeconds } from "../src/finds.js";

const uuid = (id) =>
  typeof id === "string" &&
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(id);
const inRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function validEvent(e) {
  if (!uuid(e?.visitor)) return false;
  if (e.type === "visit") return true;
  if (e.type === "view" || e.type === "found") {
    if (!finds.some((item) => item.id === e.clue)) return false;
    return (
      e.type === "found" ||
      (uuid(e.id) &&
        inRange(e.seconds, 1, 120) &&
        typeof e.bothEnds === "boolean")
    );
  }
  if (e.type !== "run" || !uuid(e.id) || !inRange(e.seq, 1, 1e7)) return false;
  if (!["campaign", "practice", "survival", "overtime"].includes(e.mode))
    return false;
  if (
    !inRange(e.start, 1, shifts.length) ||
    !inRange(e.shift, e.start, shifts.length)
  )
    return false;
  if ((e.mode === "practice") !== e.start > 1) return false;
  if (
    !inRange(e.leg, 1, shifts[e.shift - 1].legs.length) ||
    typeof e.retry !== "boolean"
  )
    return false;
  if (!inRange(e.seconds, 0, 31536000) || !inRange(e.wave, 0, 2000000))
    return false;
  if ((e.mode === "survival") !== e.wave > 0) return false;
  if (!["leg", "boss", "clear"].includes(e.stage)) return false;
  if (e.outcome === "victory")
    return (
      e.mode !== "survival" && e.shift === shifts.length && e.stage === "clear"
    );
  return ["active", "quit", "left", "restart", "defeat"].includes(e.outcome);
}

export async function record(sql, e) {
  if (e.type === "visit") {
    // Keep at most ninety UTC days, trimming expired rows when a visitor arrives.
    await sql.transaction([
      sql`DELETE FROM arcade_visits WHERE day < (now() AT TIME ZONE 'UTC')::date - 89`,
      sql`DELETE FROM arcade_runs WHERE started_at < ((now() AT TIME ZONE 'UTC')::date - 89) AT TIME ZONE 'UTC'`,
      sql`DELETE FROM arcade_clues WHERE recorded_at < ((now() AT TIME ZONE 'UTC')::date - 89) AT TIME ZONE 'UTC'`,
      sql`INSERT INTO arcade_visits (visitor) VALUES (${e.visitor}) ON CONFLICT DO NOTHING`,
    ]);
  } else if (e.type === "found") {
    await sql`INSERT INTO arcade_clues (visitor,clue,kind)
      VALUES (${e.visitor},${e.clue},'found') ON CONFLICT DO NOTHING`;
  } else if (e.type === "view") {
    const clue = finds.find((item) => item.id === e.clue);
    const likely = e.bothEnds && e.seconds >= readingSeconds(clue);
    await sql`INSERT INTO arcade_clues (id,visitor,clue,kind,seconds,likely_read)
      VALUES (${e.id},${e.visitor},${e.clue},'view',${e.seconds},${likely})
      ON CONFLICT (id) DO UPDATE SET
        seconds = greatest(arcade_clues.seconds,excluded.seconds),
        likely_read = arcade_clues.likely_read OR excluded.likely_read
      WHERE arcade_clues.visitor=excluded.visitor AND arcade_clues.clue=excluded.clue AND arcade_clues.kind='view'`;
  } else {
    // A later checkpoint can overtake an earlier one during a slow connection.
    await sql`INSERT INTO arcade_runs
      (id, visitor, seq, mode, retry, first_shift, shift, leg, stage, seconds, wave, outcome)
      VALUES (${e.id}, ${e.visitor}, ${e.seq}, ${e.mode}, ${e.retry}, ${e.start}, ${e.shift},
        ${e.leg}, ${e.stage}, ${e.seconds}, ${e.wave}, ${e.outcome})
      ON CONFLICT (id) DO UPDATE SET
        seq = excluded.seq, shift = excluded.shift, leg = excluded.leg, stage = excluded.stage,
        seconds = excluded.seconds, wave = excluded.wave, outcome = excluded.outcome, updated_at = now()
      WHERE arcade_runs.visitor = excluded.visitor AND arcade_runs.seq < excluded.seq
        AND arcade_runs.outcome = 'active' AND arcade_runs.mode = excluded.mode`;
  }
}

export default async function play(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  if (
    !["pager-panic.bethbot.dev", "pager-panic.vercel.app"].includes(
      req.headers.host,
    ) ||
    req.headers.origin !== "https://" + req.headers.host
  )
    return res.status(403).end();
  if (req.headers["sec-gpc"] === "1" || req.headers.dnt === "1")
    return res.status(204).end();
  if (Number(req.headers["content-length"]) > 1024)
    return res.status(413).end();
  if (req.headers["content-type"]?.split(";")[0] !== "application/json")
    return res.status(415).end();
  let event;
  try {
    event = req.body;
    if (!validEvent(event)) return res.status(400).end();
  } catch {
    return res.status(400).end();
  }
  try {
    await record(neon(process.env.DATABASE_URL), event);
    res.status(204).end();
  } catch {
    res.status(503).end();
  }
}
