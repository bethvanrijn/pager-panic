import { finds, readingSeconds } from "./finds.js";

const preference = "pager-panic.analytics.v1";
const browserKey = "pager-panic.browser.v1";
const official = ["pager-panic.bethbot.dev", "pager-panic.vercel.app"];
const readingTime = new Map(
  finds.map((item) => [item.id, readingSeconds(item)]),
);

// The clock is the simulation's active play time. A pause, a story screen
// and a slow network must never add time to a run.
export function createAnalytics(dialog, getRun) {
  const privateMode =
    navigator.globalPrivacyControl || navigator.doNotTrack === "1";
  const production =
    official.includes(location.hostname) && !navigator.webdriver;
  const available = production && !privateMode && !!crypto.randomUUID;
  let visitor;
  let attempt;
  let timer;
  let lastSample;
  const reading = new Map();

  function send(event) {
    if (!visitor) return;
    const body = JSON.stringify({ visitor, ...event });
    fetch("/api/play", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      mode: "same-origin",
      redirect: "error",
      credentials: "omit",
      referrerPolicy: "strict-origin",
      keepalive: true,
    }).catch(() => {});
  }

  function enable() {
    if (!available || visitor) return;
    try {
      if (localStorage.getItem(preference) === "off") return;
      const stored = localStorage.getItem(browserKey);
      const id = /^[a-f0-9-]{36}$/.test(stored) ? stored : crypto.randomUUID();
      localStorage.setItem(browserKey, id);
      visitor = id;
    } catch {
      return;
    }
    send({ type: "visit" });
  }

  function checkpoint(outcome = "active") {
    const game = getRun();
    if (!attempt || !game) return;
    const seconds = Math.floor(game.elapsed - attempt.offset);
    attempt.seconds = seconds;
    const cleared =
      game.phase === "intermission" ||
      game.phase === "clear" ||
      game.phase === "victory";
    send({
      type: "run",
      id: attempt.id,
      seq: ++attempt.seq,
      mode: attempt.mode,
      retry: attempt.retry,
      start: attempt.start,
      shift: game.chapter + 1,
      leg: game.legIndex + 1,
      stage: cleared ? "clear" : game.boss ? "boss" : "leg",
      seconds,
      wave: game.survivalWave,
      outcome,
    });
    if (outcome !== "active") attempt = null;
  }

  function start(retry = false) {
    if (!visitor) return;
    const game = getRun();
    let mode = game.mode;
    if (mode === "campaign" && game.lap) mode = "overtime";
    else if (mode === "campaign" && game.chapter) mode = "practice";
    attempt = {
      id: crypto.randomUUID(),
      mode,
      start: game.chapter + 1,
      offset: game.elapsed,
      seq: 0,
      retry,
    };
    checkpoint();
  }

  // A whole-book open can unfold the newest page. Count an exposure only
  // after a second in view, and watch just the most visible expanded page.
  function saveView(view) {
    const seconds = Math.floor(view.time);
    const qualified =
      view.top && view.bottom && seconds >= readingTime.get(view.clue);
    if (seconds < 1 || (seconds === view.sent && qualified === view.qualified))
      return;
    view.sent = seconds;
    view.qualified = qualified;
    send({
      type: "view",
      id: view.id,
      clue: view.clue,
      seconds,
      bothEnds: view.top && view.bottom,
    });
  }
  function flushViews() {
    for (const view of reading.values()) saveView(view);
  }
  function stopReading() {
    clearInterval(timer);
    flushViews();
    reading.clear();
  }
  function sample() {
    const now = performance.now();
    const delta = Math.min(0.5, (now - lastSample) / 1000);
    lastSample = now;
    if (!dialog.open || document.hidden || !document.hasFocus()) return;
    const bounds = dialog.getBoundingClientRect();
    let largest = 0;
    let current;
    for (const note of dialog.querySelectorAll(".pocket-item[open]")) {
      const rect = note.querySelector(".pocket-leaf p").getBoundingClientRect();
      const visible =
        Math.min(bounds.bottom, rect.bottom) - Math.max(bounds.top, rect.top);
      if (visible > largest && visible >= Math.min(80, rect.height / 2)) {
        largest = visible;
        current = { note, rect };
      }
    }
    if (!current) return;
    const { note, rect } = current;
    let view = reading.get(note);
    if (!view) {
      view = {
        id: crypto.randomUUID(),
        clue: note.dataset.clue,
        time: 0,
        top: false,
        bottom: false,
        sent: 0,
      };
      reading.set(note, view);
    }
    view.top ||= rect.top >= bounds.top - 2;
    view.bottom ||= rect.bottom <= bounds.bottom + 2;
    view.time = Math.min(120, view.time + delta);
    const threshold = readingTime.get(view.clue);
    if (
      !view.sent ||
      (view.top && view.bottom && view.time >= threshold && !view.qualified)
    ) {
      saveView(view);
    }
  }
  dialog.addEventListener(
    "toggle",
    ({ target }) => {
      if (!target.open && reading.has(target)) {
        saveView(reading.get(target));
        reading.delete(target);
      }
    },
    true,
  );
  dialog.addEventListener("close", stopReading);
  document.addEventListener("visibilitychange", () => {
    lastSample = performance.now();
    if (document.hidden) {
      flushViews();
      checkpoint();
    }
  });
  window.addEventListener("pagehide", (e) => {
    flushViews();
    checkpoint(e.persisted ? "active" : "left");
  });
  window.addEventListener("storage", (e) => {
    if (e.key === preference && e.newValue === "off") disable();
  });
  function disable() {
    visitor = null;
    attempt = null;
    stopReading();
  }
  enable();
  return {
    available,
    get enabled() {
      return !!visitor;
    },
    setEnabled(value) {
      if (!value) disable();
      try {
        localStorage.setItem(preference, value ? "on" : "off");
        if (!value) localStorage.removeItem(browserKey);
      } catch {
        return;
      }
      if (value) enable();
    },
    found(clue) {
      send({ type: "found", clue });
    },
    observePocket() {
      stopReading();
      if (visitor && dialog.querySelector(".pocket-item")) {
        lastSample = performance.now();
        timer = setInterval(sample, 250);
      }
    },
    start,
    checkpoint,
    progress() {
      if (!attempt) return;
      if (getRun().elapsed - attempt.offset >= attempt.seconds + 20)
        checkpoint();
    },
  };
}
