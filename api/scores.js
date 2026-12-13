import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { verify } from "../leaderboard/verify.js";

const browserKey =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function playerId(key) {
  if (typeof key !== "string" || !browserKey.test(key)) return null;
  return createHash("sha256")
    .update("pager-panic.score.v1." + key)
    .digest("hex");
}

export async function rankings(sql, player, initials, rows = []) {
  const queries = [];
  if (rows.length) {
    // A single transaction posts the relevant boards. Reposting a tied
    // best can correct initials without resetting the original tie order.
    queries.push(sql`
      INSERT INTO arcade_scores AS old (board,player,initials,score,seconds,wave)
      SELECT board, ${player}, ${initials}, score, coalesce(seconds,0), coalesce(wave,0)
      FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
        AS runs(board text,score integer,seconds integer,wave integer)
      ORDER BY board
      ON CONFLICT (board,player) DO UPDATE SET
        initials=excluded.initials, score=excluded.score, seconds=excluded.seconds, wave=excluded.wave,
        posted_at=CASE WHEN (excluded.score,excluded.seconds)=(old.score,old.seconds)
          THEN old.posted_at ELSE now() END
      WHERE CASE WHEN old.board='survival-time'
        THEN (excluded.seconds,excluded.score) >= (old.seconds,old.score)
        ELSE (excluded.score,excluded.seconds) >= (old.score,old.seconds) END`);
  }
  queries.push(sql`
    WITH ranked AS (
      SELECT board,initials,score,seconds,wave,coalesce(player=${player},false) AS mine,
        row_number() OVER(PARTITION BY board ORDER BY
          CASE WHEN board='survival-time' THEN seconds ELSE score END DESC,
          CASE WHEN board='survival-time' THEN score ELSE seconds END DESC,
          posted_at,player)::int AS rank
      FROM arcade_scores
    ) SELECT * FROM ranked WHERE rank<=20 OR mine ORDER BY board,rank`);
  const result = await sql.transaction(queries);
  return result.at(-1);
}

export default async function scores(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  const host = req.headers.host;
  if (!["pager-panic.bethbot.dev", "pager-panic.vercel.app"].includes(host))
    return res.status(404).end();
  if (!["GET", "POST"].includes(req.method)) return res.status(405).end();
  const player = playerId(req.headers["x-arcade-key"]);
  let initials, rows;
  if (req.method === "POST") {
    if (req.headers.origin !== "https://" + host) return res.status(403).end();
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      return res.status(415).end();
    if (Number(req.headers["content-length"]) > 3500000)
      return res.status(413).end();
    try {
      const body = req.body;
      initials = body?.initials;
      if (
        !player ||
        typeof initials !== "string" ||
        !/^[A-Z]{3}$/.test(initials)
      )
        return res.status(400).end();
      rows = verify(body?.proof);
      if (!rows?.length) return res.status(422).end();
    } catch {
      return res.status(400).end();
    }
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    const board = await rankings(sql, player, initials, rows);
    res.status(200).json(board);
  } catch {
    res.status(503).end();
  }
}
