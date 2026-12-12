import { shifts } from "../src/content.js";
import { finds } from "../src/finds.js";

export const windows = [7, 30, 90];
export const period = (value) =>
  windows.find((days) => String(days) === value) ?? 30;

export async function readReport(sql, days, now = new Date()) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const from = start.toISOString();
  // Only aggregates leave Postgres. Keep all panels on one consistent snapshot.
  const [[visits], players, groups, depth, clues, [replays], [books]] =
    await sql.transaction(
      [
        sql`WITH seen AS (
      SELECT visitor, min(day) AS first_day, max(day) AS latest
      FROM arcade_visits GROUP BY visitor
      HAVING max(day) >= ${from.slice(0, 10)}::date
    ) SELECT count(*)::int AS visitors, count(*) FILTER(WHERE first_day < latest)::int AS returning FROM seen`,
        sql`SELECT mode, count(DISTINCT visitor)::int AS players
       FROM arcade_runs WHERE started_at >= ${from}
       GROUP BY ROLLUP(mode)`,
        sql`WITH runs AS (
      SELECT *, CASE WHEN outcome = 'active' AND updated_at < now() - interval '30 minutes'
        THEN 'idle' ELSE outcome END AS state
      FROM arcade_runs WHERE started_at >= ${from}
    ) SELECT mode, shift, leg, stage, state, count(*)::int AS n,
       count(*) FILTER(WHERE retry)::int AS retries, sum(seconds)::float8 AS seconds,
       max(wave) AS wave, max(seconds) AS longest
       FROM runs GROUP BY mode, shift, leg, stage, state`,
        sql`WITH best AS (
        SELECT visitor,max(shift) AS furthest, bool_or(outcome = 'victory') AS won
        FROM arcade_runs WHERE mode = 'campaign' AND started_at >= ${from} GROUP BY visitor
      ) SELECT furthest, count(*)::int AS n, count(*) FILTER(WHERE won)::int AS wins
      FROM best GROUP BY furthest`,
        sql`SELECT clue, count(DISTINCT visitor) FILTER(WHERE kind='found')::int AS found,
       count(DISTINCT visitor) FILTER(WHERE kind='view')::int AS viewed,
       count(DISTINCT visitor) FILTER(WHERE likely_read)::int AS readers,
       count(*) FILTER(WHERE kind='view')::int AS views,
       round(avg(seconds) FILTER(WHERE kind='view'))::int AS seconds
       FROM arcade_clues WHERE recorded_at >= ${from} GROUP BY ROLLUP(clue)`,
        sql`WITH played AS (
        SELECT visitor, min(started_at AT TIME ZONE 'UTC')::date AS first_day,
           max(started_at AT TIME ZONE 'UTC')::date AS latest,
           count(*) FILTER(WHERE started_at >= ${from}) AS tries
        FROM arcade_runs GROUP BY visitor
      ) SELECT count(*) FILTER(WHERE tries > 1)::int AS repeated,
        count(*) FILTER(WHERE tries > 0 AND latest > first_day)::int AS returned FROM played`,
        sql`WITH pocket AS (
          SELECT count(DISTINCT clue) AS pages FROM arcade_clues
          WHERE likely_read AND recorded_at >= ${from} GROUP BY visitor
        ) SELECT count(*) FILTER(WHERE pages >= 3)::int AS several,
          count(*) FILTER(WHERE pages = ${finds.length})::int AS complete FROM pocket`,
      ],
      { isolationLevel: "RepeatableRead", readOnly: true },
    );
  return {
    days,
    from,
    now: now.toISOString(),
    ...visits,
    ...replays,
    ...books,
    ...summarize({ players, groups, depth, clues }),
  };
}

const sum = (rows, key = "n") =>
  rows.reduce((total, row) => total + row[key], 0);

export function summarize({ players, groups, depth, clues }) {
  function modeStats(mode) {
    const runs = groups.filter((row) => !mode || row.mode === mode);
    const finished = runs.filter((row) => row.state !== "active");
    const ended = sum(finished);
    return {
      players: players.find((row) => row.mode === mode)?.players ?? 0,
      runs: sum(runs),
      ended,
      retries: sum(runs, "retries"),
      average: ended ? Math.round(sum(finished, "seconds") / ended) : null,
      wave: runs.reduce((max, row) => Math.max(max, row.wave), 0),
      longest: runs.reduce((max, row) => Math.max(max, row.longest), 0),
      wins: sum(runs.filter((row) => row.state === "victory")),
    };
  }
  function exits(rows) {
    return {
      deaths: sum(rows.filter((row) => row.state === "defeat")),
      left: sum(
        rows.filter((row) =>
          ["idle", "left", "quit", "restart"].includes(row.state),
        ),
      ),
    };
  }
  const campaign = groups.filter((row) => row.mode === "campaign");
  const progress = shifts.map((shift, i) => {
    const n = i + 1;
    const here = campaign.filter((row) => row.shift === n);
    const parts = shift.legs.map((leg, j) => ({
      name: leg.name,
      ...exits(here.filter((row) => row.stage === "leg" && row.leg === j + 1)),
    }));
    parts.push(
      {
        name: "Boss · " + shift.bossName,
        ...exits(here.filter((row) => row.stage === "boss")),
      },
      {
        name: "After clear",
        ...exits(here.filter((row) => row.stage === "clear")),
      },
    );
    return {
      name: shift.name,
      parts,
      ...exits(here),
      players: sum(depth.filter((row) => row.furthest >= n)),
      reached: sum(campaign.filter((row) => row.shift >= n)),
      cleared: sum(
        campaign.filter(
          (row) => row.shift > n || (row.shift === n && row.stage === "clear"),
        ),
      ),
    };
  });
  const counts = (id) =>
    clues.find((row) => row.clue === id) ?? {
      found: 0,
      viewed: 0,
      readers: 0,
      views: 0,
      seconds: null,
    };
  return {
    all: modeStats(null),
    campaign: { ...modeStats("campaign"), winners: sum(depth, "wins") },
    practice: modeStats("practice"),
    overtime: modeStats("overtime"),
    survival: modeStats("survival"),
    progress,
    pocket: counts(null),
    clues: finds.map(({ title, id, shift }) => ({
      title,
      shift,
      ...counts(id),
    })),
  };
}
