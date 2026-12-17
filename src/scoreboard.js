import { shifts } from "./content.js";
import { icon } from "./icons.js";
import "./scoreboard.css";

const keyName = "pager-panic.scores.key.v1";
const nameKey = "pager-panic.scores.initials.v1";
const two = (n) => String(n).padStart(2, "0");
const points = (n) => String(n).padStart(6, "0");
const clock = (n) => Math.floor(n / 60) + ":" + two(n % 60);
const letters = (s) =>
  s
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3);
const local = (key) => {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
};
let sessionKey = "";
function identify() {
  if (!sessionKey) sessionKey = local(keyName) || crypto.randomUUID();
  try {
    localStorage.setItem(keyName, sessionKey);
  } catch {
    /* Session only. */
  }
  return sessionKey;
}
// Only interpolate typed board fields into the table, including the
// player's rank outside the top 20.
function validRow(row) {
  return (
    typeof row?.board === "string" &&
    typeof row.mine === "boolean" &&
    typeof row.initials === "string" &&
    /^[A-Z]{3}$/.test(row.initials) &&
    Number.isSafeInteger(row.rank) &&
    row.rank > 0 &&
    Number.isSafeInteger(row.score) &&
    row.score > 0 &&
    Number.isSafeInteger(row.seconds) &&
    row.seconds >= 0 &&
    Number.isSafeInteger(row.wave) &&
    row.wave >= 0
  );
}

async function request(body) {
  const key = body ? identify() : sessionKey || local(keyName);
  const headers = key ? { "X-Arcade-Key": key } : {};
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch("/api/scores", {
    method: body ? "POST" : "GET",
    headers,
    mode: "same-origin",
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "strict-origin",
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  if (response.status === 422) throw new Error("replay");
  if (!response.ok) throw new Error("connection");
  const scores = await response.json();
  if (!Array.isArray(scores) || !scores.every(validRow))
    throw new Error("connection");
  return scores;
}

function boardTitle(board) {
  if (board === "campaign") return "Full campaign";
  if (board === "survival") return "Survival points";
  if (board === "survival-time") return "Survival time";
  return shifts[Number(board.slice(6)) - 1].name;
}

export function mountScores(root, candidate, board) {
  let selected = board || candidate?.board || "campaign";
  let shift = selected.startsWith("shift-") ? selected : "shift-1";
  let survival = selected.startsWith("survival") ? selected : "survival",
    page = 0,
    rows,
    loading = true;
  const find = (selector) => root.querySelector(selector);
  const tabs = (options, current) =>
    options
      .map(
        ([key, label]) =>
          `<button type="button" data-board="${key}" aria-pressed="${key === current}">${label}</button>`,
      )
      .join("");
  root.innerHTML = `
    <div class="score-heading"><h2>High scores</h2><span>${icon("trophy")} World top 20</span></div>
    <div class="board-tabs" id="modes"></div>
    <div class="board-tabs sub" id="ranks"></div>
    <div id="posting"></div>
    <div id="standings" aria-live="polite"></div>
  `;
  if (candidate?.proof) {
    const summary =
      candidate.board === "survival"
        ? "Survival · Points and time"
        : candidate.board === "campaign"
          ? "Campaign and shift scores"
          : "Shift scores";
    find("#posting").innerHTML = `
      <form id="post-score">
        <div class="post-line">
          <label for="initials">Initials</label>
          <input type="text" id="initials" name="initials" inputmode="text" minlength="3" maxlength="3" pattern="[a-zA-Z]{3}" required autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="___">
          <button type="submit" class="primary">Post score</button>
        </div>
        <div class="post-hint">${summary} · ${points(candidate.proof.score)} pts</div>
        <p id="post-status" role="status">Post your initials and best scores publicly. We check your moves and discard the replay.</p>
      </form>`;
    const field = find("#initials");
    field.value = letters(local(nameKey));
    field.addEventListener("focus", () => field.select());
    field.addEventListener("input", () => {
      field.value = letters(field.value);
    });
    find("form").addEventListener("submit", post);
  } else {
    find("#posting").innerHTML =
      `<p class="score-tip">${candidate ? "This run is too long to verify. Your record stays on this device." : "Play a round, then enter three initials to post your best."}</p>`;
  }

  function controls() {
    const stages = selected.startsWith("shift-");
    const endless = selected.startsWith("survival");
    find("#modes").innerHTML = tabs(
      [
        ["campaign", "Campaign"],
        [shift, "Shifts"],
        [survival, "Survival"],
      ],
      selected,
    );
    find("#ranks").innerHTML = stages
      ? tabs(
          shifts.map((_, i) => ["shift-" + (i + 1), two(i + 1)]),
          selected,
        )
      : endless
        ? tabs(
            [
              ["survival", "Most points"],
              ["survival-time", "Longest time"],
            ],
            selected,
          )
        : "";
  }
  const boardRows = () => rows?.filter((r) => r.board === selected) || [];
  function render() {
    const panel = find("#standings");
    if (!rows) {
      panel.innerHTML = loading
        ? '<p class="score-tip">Loading scores…</p>'
        : '<p class="score-tip">The board is offline. Your records are safe here. <button class="secondary" data-reload>Retry</button></p>';
      return;
    }
    const board = boardRows();
    const timed = selected === "survival-time";
    const endless = selected.startsWith("survival");
    const title = boardTitle(selected);
    const mine = board.find((row) => row.mine);
    const rowHTML = (row) => {
      const { rank, initials, score, seconds, wave } = row;
      const values = endless
        ? `<td class="wave-cell">W${wave}</td><td>${timed ? points(score) : clock(seconds)}</td>`
        : "";
      return `<tr class="${row.mine ? "is-mine" : ""}"><td>${two(rank)}</td>
        <th scope="row">${initials}${row.mine ? "<small>YOU</small>" : ""}</th>${values}
        <td>${timed ? clock(seconds) : points(score)}</td></tr>`;
    };
    const visible = board.filter(
      (r) => r.rank > 10 * page && r.rank <= 10 * (page + 1),
    );
    panel.innerHTML = `<div class="score-panel">
      <header><span>${title}</span><span>${page ? "11 – 20" : "01 – 10"}</span></header>
      <table aria-label="${title} high scores">
      <thead><tr><th>#</th><th>Tag</th>${endless ? `<th>Wave</th><th>${timed ? "Pts" : "Time"}</th>` : ""}<th>${timed ? "Time" : "Points"}</th></tr></thead>
      <tbody>${visible.map(rowHTML).join("")}</tbody>
      ${mine && !visible.includes(mine) ? `<tfoot>${rowHTML(mine)}</tfoot>` : ""}
      </table></div>
      <div class="board-nav">
        <button type="button" data-page="0" ${page ? "" : "disabled"}>← 01–10</button>
        <span>${mine ? "Your rank #" + mine.rank : "Top 20"}</span>
        <button type="button" data-page="1" ${page ? "disabled" : ""}>11–20 →</button>
      </div>
      <p class="score-tip">${endless ? "Each browser keeps its best score and its longest watch separately." : selected === "campaign" ? "Starts in Shift 1. Overtime is scored locally." : "Only points earned in this shift count, including direct starts."}</p>`;
  }
  let version = 0;
  async function load() {
    const id = ++version;
    loading = true;
    render();
    try {
      const data = await request();
      if (id === version) rows = data;
    } catch {
      /* Keep local records available. */
    }
    if (id === version) {
      loading = false;
      render();
    }
  }
  async function post(event) {
    event.preventDefault();
    const field = find("#initials"),
      button = find("button[type=submit]"),
      status = find("#post-status");
    if (button.disabled || field.value.length !== 3) return;
    const initials = field.value;
    ++version;
    button.disabled = field.disabled = true;
    status.textContent = "Checking your run…";
    try {
      rows = await request({ initials, proof: candidate.proof });
      try {
        localStorage.setItem(nameKey, initials);
      } catch {}
      if (!candidate.rows.some((row) => row.board === selected))
        selected = candidate.board;
      if (selected.startsWith("shift-")) shift = selected;
      if (selected.startsWith("survival")) survival = selected;
      const mine = boardRows().find((r) => r.mine);
      const posted = candidate.rows.find((r) => r.board === selected);
      const held =
        mine &&
        (mine.score !== posted?.score ||
          (posted.seconds != null && mine.seconds !== posted.seconds));
      page = mine?.rank > 10 && mine.rank <= 20 ? 1 : 0;
      controls();
      status.textContent = held
        ? `Run checked. Your earlier best holds for ${boardTitle(selected)}.`
        : `${initials} · Verified! ${boardTitle(selected)} · Rank #${mine.rank}.${candidate.rows.length > 1 ? " Posted to all eligible boards." : ""}`;
    } catch (error) {
      status.textContent =
        error.message === "replay"
          ? "We couldn’t verify this run. Your local record is safe."
          : "Couldn’t post your score. Check your connection and try again.";
    } finally {
      loading = false;
      button.disabled = field.disabled = false;
      render();
    }
  }
  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-reload")) return void load();
    if (button.dataset.board) {
      selected = button.dataset.board;
      if (selected.startsWith("shift-")) shift = selected;
      if (selected.startsWith("survival")) survival = selected;
      page = 0;
      const row = button.parentElement;
      controls();
      row
        .querySelector('[aria-pressed="true"]')
        ?.focus({ preventScroll: true });
    } else if (button.dataset.page !== undefined) {
      page = Number(button.dataset.page);
    } else return;
    render();
  });
  controls();
  load();
}
