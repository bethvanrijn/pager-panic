import { windows } from "./summary.js";

const num = (n) => n.toLocaleString("en-US");
const two = (n) => String(n).padStart(2, "0");
const count = (n, noun) => num(n) + " " + noun + (n === 1 ? "" : "s");
const time = (s) => (s == null ? "—" : Math.floor(s / 60) + ":" + two(s % 60));
const pct = (n, total) =>
  total ? num(Math.round((1000 * n) / total) / 10) + "%" : "—";
const meter = (n, total) =>
  `<meter aria-label="${n} out of ${total}" value="${n}" min="0" max="${total || 1}"></meter>`;
const metric = (label, value, caption) =>
  `<div><dt>${label}</dt><dd>${value}</dd><small>${caption}</small></div>`;
const icon = (name) =>
  `<img width="48" height="48" alt="" src="/art/${name}.png">`;

function campaignRow(row, i, players) {
  return `<details>
    <summary class="progress">
      <span><b>${two(i + 1)}</b> ${row.name}</span>
      <span>${num(row.players)} ${meter(row.players, players)}</span>
      <span>${num(row.reached)}</span><span>${num(row.cleared)}</span>
      <span class="red">${num(row.deaths)}</span><span>${num(row.left)}</span>
    </summary>
    <div class="breakdown">${row.parts
      .map(
        (part) => `<div class="progress">
      <span>${part.name}</span><span>${num(part.deaths)}</span><span>${num(part.left)}</span>
    </div>`,
      )
      .join("")}</div>
  </details>`;
}

function clueRow(row, i) {
  return `<tr><th scope="row"><b>${two(row.shift + 1)}.${1 + (i % 3)}</b> ${row.title}</th>
    <td>${num(row.found)}</td><td>${num(row.viewed)}</td>
    <td class="green">${num(row.readers)}</td>
    <td>${pct(row.readers, row.viewed)} ${meter(row.readers, row.viewed)}</td>
    <td class="extra">${row.seconds == null ? "—" : row.seconds + "s"}</td></tr>`;
}

export function dashboard(r) {
  const { all, campaign: c, pocket: p, survival: s } = r;
  const modes = [
    ["Campaign", c],
    ["Shift select · 2–5", r.practice],
    ["Overtime", r.overtime],
    ["Survival", s],
  ];
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shift report · Pager Panic</title><link rel="stylesheet" href="/report.css"></head>
<body><main>
  <header><div>${icon("nell")} Pager Panic <span>/</span> Private</div>
    <nav aria-label="Report period">${windows.map((d) => `<a href="?days=${d}" ${r.days === d ? 'aria-current="page"' : ""}>${d} days</a>`).join("")}</nav>
  </header>
  <h1>Shift report</h1>
  <p>${r.from.slice(0, 10)} – ${r.now.slice(0, 10)} · <span class="stamp">Updated ${r.now.slice(11, 16)} UTC</span></p>
  ${r.visitors || all.runs || p.views || p.found ? "" : "<aside>Waiting for the first visit. Refresh to see new activity. Earlier saves stay on each device.</aside>"}
  <dl>
    ${metric("Visitors", num(r.visitors), num(r.returning) + " returned on a later day")}
    ${metric("Players", num(all.players), num(r.returned) + " played on a later day")}
    ${metric("Avg. play time", time(all.average), count(all.ended, "finished run"))}
    ${metric("Retries", num(all.retries), count(all.runs - all.ended, "run") + " still open")}
  </dl>
  <section>
    <h2>${icon("tyrant")} How far do players get?</h2>
    <p>${count(c.players, "player")} started in Shift 1. <strong>${num(c.winners)} beat the campaign${c.players ? " (" + pct(c.winners, c.players) + ")" : ""}.</strong> ${count(c.wins, "win")} in ${count(c.runs, "run")}${c.runs ? " (" + pct(c.wins, c.runs) + ")" : ""}.</p>
    <div class="panel">
      <div class="progress labels"><span>Shift</span><span>Players</span><span>Runs</span><span>Clears</span><span>Deaths</span><span>Left</span></div>
      ${r.progress.map((row, i) => campaignRow(row, i, c.players)).join("")}
    </div>
    <p class="hint">Open a shift for deaths and exits by leg and boss. The bars show how many campaign players reached each shift, counting each browser once. Runs include retries. A player can clear a shift and leave before the next one.</p>
  </section>
  <section>
    <h2>${icon("pencil-tag")} Who reads Celeste’s clues?</h2>
    <p>${count(p.found, "player")} found a clue. ${num(p.viewed)} viewed at least one. <strong>${num(p.readers)} likely read one${p.viewed ? " (" + pct(p.readers, p.viewed) + " of viewers)" : ""}.</strong></p>
    ${p.readers ? `<p>${count(r.several, "reader")} spent enough time with at least three different clues. ${num(r.complete)} likely read all ${r.clues.length} in this period.</p>` : ""}
    <div class="panel"><table>
      <thead><tr><th>Clue</th><th>Found</th><th>Viewed</th><th>Likely<br>read</th><th>Read %</th><th class="extra">Avg. view</th></tr></thead>
      <tbody>${r.clues.map(clueRow).join("")}</tbody>
    </table></div>
    <p class="hint">Found counts new discoveries. Viewed means the expanded text was visible in a focused tab for at least one second, including the newest page that opens automatically. A saved clue can have more viewers than new finders.</p>
    <p class="hint">Likely read means both ends of the text appeared on screen and the page was in view for one second per five words in one opening. Read % uses unique viewers as the denominator. This estimates attention. Someone can leave a page open without reading. Average time counts each view up to two minutes.</p>
  </section>
  <section><h2>${icon("agent")} Survival &amp; replays</h2>
    <p>Across ${count(all.runs, "run")}, ${count(r.repeated, "player")} played more than once${all.players ? " (" + pct(r.repeated, all.players) + ")" : ""}. ${num(s.players)} tried Survival${all.players ? " (" + pct(s.players, all.players) + ")" : ""}. ${s.wave ? `<strong>Highest wave ${num(s.wave)} · Longest run ${time(s.longest)}</strong>` : ""}</p>
    <div class="panel"><table><thead><tr><th>Mode</th><th>Players</th><th>Runs</th><th>Retries</th><th>Avg. time</th></tr></thead>
    <tbody>${modes.map(([name, m]) => `<tr><th scope="row">${name}</th><td>${num(m.players)}</td><td>${num(m.runs)}</td><td>${num(m.retries)}</td><td>${time(m.average)}</td></tr>`).join("")}</tbody></table></div>
  </section>
  <footer>
    <h3>Counting rules</h3>
    <p>Visitors are distinct browser IDs. Returning means visiting again on a different UTC day within the last 90 days. Players started a run. Clearing site data or changing devices can count someone twice. People who opt out or block collection are missing.</p>
    <p>Runs belong to the day they started. Retries count the Retry and Restart buttons. Average time uses active gameplay in minutes and seconds, excluding pauses, films and open runs. Left includes restarts, returns to the cabinet, page exits and 30 minutes without a checkpoint. A resumed run updates its previous result.</p>
  </footer>
</main></body></html>`;
}
