import { finds } from "./finds.js";
import { createAnalytics } from "./analytics.js";
import { ScoreTape, entries } from "./score-tape.js";
import { mountScores } from "./scoreboard.js";
import { ShiftRun } from "./simulation.js";
import { Renderer } from "./renderer.js";
import { CabinetAudio } from "./audio.js";
import { bindInput } from "./input.js";
import { createIntro, interludes } from "./intro.js";
import { shifts, upgrades, badges, SURVIVAL_WAVE_SECONDS } from "./content.js";
import {
  readSave,
  readPocket,
  keepFind,
  writeSave,
  readIntroOutcome,
  rememberIntro,
} from "./storage.js";
import { icon, mountIcons } from "./icons.js";
const $ = (s) => document.querySelector(s),
  fmt = (n) => String(Math.floor(n)).padStart(6, "0");
const durationLabel = (seconds) =>
  Math.floor(seconds / 60) +
  ":" +
  String(Math.floor(seconds) % 60).padStart(2, "0");
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const renderer = new Renderer($("#game")),
  audio = new CabinetAudio(),
  save = readSave(),
  pocket = new Set(readPocket());
const intro = createIntro(
  audio,
  () => closeFilm("watched"),
  (muted) => {
    save.muted = muted;
    refresh();
    writeSave(save);
  },
);
const sound = $("#sound"),
  machine = $("#machine"),
  dialog = $("#dialog"),
  media = matchMedia("(prefers-reduced-motion: reduce)");
let run = null,
  tape = null,
  lastScore = null,
  paused = false,
  starting = false,
  toastTime = 0,
  paperTime = 0,
  acc = 0,
  last = 0,
  hudTime = 0,
  practice = 0,
  wasActive = false,
  modalReturn = null;
const analytics = createAnalytics(dialog, () => run);
let renderReady = renderer.load();
renderReady.catch(() => {}); // The Play button offers a retry if the network drops at boot.
const btn = (label, action, primary = false) =>
  '<button class="' +
  (primary ? "primary" : "secondary") +
  '" data-action="' +
  action +
  '">' +
  label +
  "</button>";
const active = () =>
  run && !paused && !dialog.open && run.phase === "playing" ? run : null;
const inRun = () => !!run;
function refresh() {
  $("#hiscore").textContent = fmt(save.best);
  $("#unlocked").textContent =
    String(save.unlocked + 1).padStart(2, "0") +
    " / " +
    String(shifts.length).padStart(2, "0") +
    " unlocked";
  sound.innerHTML =
    icon(save.muted ? "muted" : "volume") +
    "<span>Sound " +
    (save.muted ? "off" : "on") +
    "</span>";
  sound.setAttribute("aria-label", save.muted ? "Enable audio" : "Mute audio");
  sound.setAttribute("aria-pressed", String(!save.muted));
  audio.mute(save.muted);
  renderer.quiet = save.quiet || media.matches;
  $("#shift-cards").innerHTML = shifts
    .map(
      (s, i) =>
        '<button class="shift-card ' +
        (i <= save.unlocked ? "available" : "") +
        '" style="--scene:url(/art/shift-' +
        i +
        '.webp)" data-chapter="' +
        i +
        '" aria-label="Shift ' +
        (i + 1) +
        ", " +
        s.name +
        (i <= save.unlocked ? ", available" : ", locked") +
        '"><span><small>SHIFT 0' +
        (i + 1) +
        "</small><b>" +
        s.name +
        '</b></span><span class="state-icon">' +
        icon(i <= save.unlocked ? "arrow" : "lock") +
        "</span></button>",
    )
    .join("");
}
function mute() {
  save.muted = !save.muted;
  audio.unlock();
  refresh();
  writeSave(save);
}
function say(tag, title, time = 1.8) {
  $("#notice small").textContent = tag;
  $("#notice b").textContent = title;
  $("#notice").hidden = false;
  toastTime = time;
}
function putPagerAway() {
  paperTime = 0;
  $("#pocket-pager").hidden = true;
  $(".control-key").hidden = false;
}
function pocketFind(event) {
  if (run?.mode !== "campaign") return;
  const item = finds.find((f) => f.shift === run.chapter && f.event === event);
  if (!item || pocket.has(item.id)) return;
  pocket.add(item.id);
  keepFind(item.id);
  analytics.found(item.id);
  const pager = $("#pocket-pager");
  pager.hidden = false;
  $(".control-key").hidden = true;
  pager.querySelector("b").textContent = "“" + item.glimpse + "”";
  pager.setAttribute("aria-label", "Read " + item.title + " in Nell’s pocket");
  paperTime = 12;
}
function pocketContents() {
  if (!pocket.size)
    return '<p class="dialog-copy">An empty pocket. Check the packing inside the campaign supply crates.</p>';
  const byId = new Map(finds.map((item) => [item.id, item]));
  return [...pocket]
    .reverse()
    .map((id, index) => {
      const item = byId.get(id);
      const location = shifts[item.shift].name + " · " + item.source;
      const image = item.sketch
        ? '<img class="pocket-sketch" src="/art/pocket-' +
          item.sketch +
          '.png" alt="' +
          esc(item.alt) +
          '">'
        : "";
      return (
        '<details data-clue="' +
        item.id +
        '" class="pocket-item ' +
        item.kind +
        '"' +
        (index === 0 ? " open" : "") +
        "><summary>" +
        "<span><b>" +
        esc(item.title) +
        "</b><small>" +
        esc(location) +
        "</small></span></summary>" +
        '<div class="pocket-leaf"><p>' +
        esc(item.text) +
        "</p>" +
        image +
        "</div></details>"
      );
    })
    .join("");
}
function badge(id) {
  if (!save.badges.includes(id)) {
    save.badges.push(id);
    writeSave(save);
  }
}
function saveSurvival(target = save) {
  if (run?.mode !== "survival" || run.elapsed < 1) return false;
  const record = {
    seconds: Math.floor(run.elapsed),
    wave: run.survivalWave,
    score: run.score,
  };
  const best = target.survival;
  if (
    best &&
    (best.seconds > record.seconds ||
      (best.seconds === record.seconds && best.score >= record.score))
  )
    return false;
  target.survival = record;
  writeSave(target);
  return true;
}
function saveShiftBests(target = save) {
  if (run?.mode !== "campaign" || run.lap) return;
  let changed = false;
  for (const row of entries(run)) {
    if (!row.board.startsWith("shift-")) continue;
    const i = Number(row.board.slice(6)) - 1;
    if ((target.shiftBests[i] || 0) < row.score) {
      target.shiftBests[i] = row.score;
      changed = true;
    }
  }
  if (changed) writeSave(target);
}
window.addEventListener("pagehide", () => {
  if (!run) return;
  // Another cabinet tab may have earned unlocks since this run began.
  const latest = readSave();
  saveShiftBests(latest);
  saveSurvival(latest);
});
function storeResult(won) {
  const label =
    (run.lap
      ? "Overtime " + run.lap
      : practice
        ? "Shift " + (practice + 1) + " start"
        : "Campaign") +
    " · " +
    (won ? "Cleared" : "Shift " + (run.chapter + 1));
  save.scores.push({ label, score: run.score });
  save.scores.sort((a, b) => b.score - a.score);
  save.scores = save.scores.slice(0, 5);
  save.best = Math.max(save.best, run.score);
  writeSave(save);
  refresh();
}
function report({ tag, title, copy, img, stats = "", actions }) {
  $("#result-tag").textContent = tag;
  $("#result-title").textContent = title;
  $("#result-copy").textContent = copy;
  $("#result-image").src = "/art/" + img + ".png";
  $("#result-stats").innerHTML = stats;
  $("#result-actions").innerHTML =
    actions +
    (run?.score && (run.mode === "survival" || !run.lap)
      ? btn("High scores", "records")
      : "") +
    (run?.mode !== "survival" && pocket.size
      ? btn("Nell’s pocket", "pocket")
      : "");
  $("#modal-screen").hidden = false;
  $("#result-actions button")?.focus({ preventScroll: true });
}
function events(name, e = {}) {
  renderer.event(name, e);
  if (
    name === "chapter" ||
    name === "leg" ||
    name === "boss" ||
    name === "intermission" ||
    name === "survivalWave"
  )
    analytics.checkpoint();
  if (name === "defeat" || name === "victory") analytics.checkpoint(name);
  if (name === "chapter") putPagerAway();
  if (name === "packing" || name === "exposed" || name === "victory")
    pocketFind(name);
  if (name === "leg" && e.index === 1) pocketFind("route");
  if (name === "intermission") {
    saveShiftBests();
    resetInput();
    save.unlocked = Math.max(save.unlocked, e.chapter + 1);
    writeSave(save);
    refresh();
    $("#cabinet-status").textContent = "Shift dispatch";
    intro.open(false, save.quiet || media.matches, interludes[e.chapter]);
  }
  if (name === "survivalWave")
    say("Survival · Wave " + e.wave, "Incoming reinforcements", 1.3);
  if (name === "chapter" && e.mode === "survival") {
    $("#bossbar").hidden = true;
    say(
      "Survival · " + e.text,
      e.wave === 1
        ? "Take the hire crate. Hold the clock."
        : "Clock patched · Keep moving",
      2,
    );
  }
  if (name === "chapter" && e.mode === "campaign") {
    save.unlocked = Math.max(save.unlocked, e.chapter);
    writeSave(save);
    refresh();
    say(
      "Shift 0" + (e.chapter + 1) + " · " + e.text,
      e.chapter === 0 ? "Aim at the gold crate" : shifts[e.chapter].place,
      2.05,
    );
    $("#bossbar").hidden = true;
  }
  if (name === "leg" && run.mode === "campaign")
    say("Leg " + (e.index + 1) + " of 4", e.name, 1.6);
  if (name === "assault") {
    audio.play("warn");
    say(
      e.count + " inbound · " + e.name,
      run?.chapter > 0 ? "Watch both flanks" : "Break the front ranks",
      2.7,
    );
  }
  if (name === "assaultClear") {
    say(
      e.stopped + " / " + e.total + " stopped",
      e.relief ? "Relief crate inbound" : "Wave dispersed",
      2.2,
    );
  }
  if (name === "enemyFire") {
    audio.play("enemy");
    if (run?.hostileFired === 1)
      say("Incoming fire", "Move your cyan diamond through the gaps", 2.7);
  }
  if (name === "curtain") {
    audio.play("warn");
    say("Bullet curtain", "Find the gap", 1.1);
  }
  if (name === "echo" || name === "sweep") {
    audio.play("warn");
    say(
      name === "echo" ? "Tape echo" : "Carrier sweep",
      name === "echo"
        ? "Two pulses in the marked lane"
        : "Cross behind the first pulse",
      1.55,
    );
  }
  if (name === "uplink") {
    audio.play("warn");
    say("Uplink online", "Shoot the dish before it uploads", 1.7);
  }
  if (name === "upload") say("Upload complete", "Clock integrity lost", 1.1);
  if (name === "exposed") say("Shield down", "Hit the gold weak point", 1.25);
  if (name === "fire") audio.play("shot");
  if (name === "impact") audio.play("hit");
  if (name === "reward") {
    audio.play("reward");
    say("Crate opened · " + e.text, e.desc, 1.5);
    if (run.crew.length > 1) badge("hire");
    if (run.peak >= 32) badge("crowd");
  }
  if (name === "boss") {
    say(e.text, "Aim for the gold weak point", 1.9);
    audio.play("warn");
  }
  if (name === "phase") {
    say("Supervisor shielded", "Destroy the linked dishes", 1.8);
    audio.play("warn");
  }
  if (name === "warn") audio.play("warn");
  if (name === "stamp" || name === "bossDown") audio.play("boom");
  if (name === "bossDown") {
    say("Supervisor dismissed", e.text, 2);
    badge("boss");
  }
  if (name === "hurt") audio.play("hurt");
  if (name === "defeat" || name === "victory") {
    saveShiftBests();
    const win = name === "victory";
    if (win) badge("win");
    if (run.mode === "survival") {
      const personalBest = saveSurvival();
      audio.play("lose");
      $("#notice").hidden = true;
      $("#cabinet-status").textContent = "Survival ended";
      report({
        tag: personalBest ? "New survival record" : "Survival receipt",
        title: "Clock offline.",
        copy:
          "Held until wave " +
          run.survivalWave +
          ". Longest watch on this device is " +
          durationLabel(save.survival?.seconds || 0) +
          ".",
        img: "offline",
        stats:
          '<div class="statline"><span>' +
          durationLabel(run.elapsed) +
          " SURVIVED</span><span>" +
          fmt(run.score) +
          " PTS</span><span>" +
          run.peak +
          " PEAK CREW</span></div>",
        actions: btn("Retry survival", "retry", true) + btn("Cabinet", "home"),
      });
      return;
    }
    const previous = save.best;
    storeResult(win);
    audio.play(win ? "win" : "lose");
    $("#notice").hidden = true;
    $("#cabinet-status").textContent = win ? "Shift complete" : "Shift ended";
    report({
      tag: run.score > previous ? "New local high score" : "Shift receipt",
      title: win ? "Tomorrow is on." : "Clock offline.",
      copy: win
        ? "06:00. The first bus leaves on time. At the corner the driver sees someone running. He opens the doors again."
        : "The city slept through its alarm. Another crew can still make morning.",
      img: win ? "dawn" : "offline",
      stats:
        '<div class="statline"><span>' +
        fmt(run.score) +
        " PTS</span><span>" +
        run.peak +
        " PEAK CREW</span><span>" +
        Math.floor(run.elapsed / 60) +
        ":" +
        String(Math.floor(run.elapsed) % 60).padStart(2, "0") +
        " ACTIVE</span></div>",
      actions: win
        ? btn("Play overtime", "overtime", true) +
          btn("New shift", "play") +
          btn("Cabinet", "home")
        : btn("Retry shift", "retry", true) + btn("Cabinet", "home"),
    });
  }
}
async function start(ch = 0, mode = "campaign", retry = false) {
  if (starting) return;
  starting = true;
  saveSurvival();
  saveShiftBests();
  closeFilm();
  audio.unlock();
  try {
    await renderReady;
  } catch {
    renderReady = renderer.load();
    try {
      await renderReady;
    } catch {
      starting = false;
      openDialog(
        "Cabinet service",
        '<h2>Art still loading</h2><p class="dialog-copy">The cabinet couldn’t load its artwork. Check your connection and try again.</p>' +
          btn("Try again", mode === "survival" ? "survival" : "play", true),
      );
      return;
    }
  }
  if (dialog.open) {
    wasActive = false;
    dialog.close();
  }
  practice = ch;
  paused = false;
  $("#modal-screen").hidden = true;
  $("#cover").hidden = true;
  $("#playfield").hidden = false;
  if (
    matchMedia(
      "(max-width:600px), (max-height:480px) and (orientation:landscape)",
    ).matches
  )
    expand(true);
  renderer.resize();
  resetInput();
  analytics.checkpoint("restart");
  const options = {
    chapter: ch,
    mode,
    seed: Number(location.hash.match(/^#seed=(\d+)$/)?.[1]) || Date.now(),
  };
  tape = new ScoreTape(options);
  lastScore = null;
  run = new ShiftRun({
    ...options,
    story: true,
    emit: events,
  });
  analytics.start(retry);
  $("#cabinet-status").textContent =
    run.mode === "survival" ? "Survival live" : "Shift live";
  audio.play("start");
  $("#game").focus({ preventScroll: true });
  starting = false;
  acc = 0;
  syncHud();
}
function expand(value) {
  machine.classList.toggle("expanded", value);
  document.body.classList.toggle("immersive", value);
  requestAnimationFrame(() => renderer.resize());
}
async function fullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen().catch(() => {});
    return;
  }
  if (machine.classList.contains("expanded")) {
    expand(false);
    return;
  }
  try {
    await machine.requestFullscreen();
  } catch {
    expand(true);
  }
}
function home() {
  analytics.checkpoint("quit");
  saveShiftBests();
  if (run && tape) lastScore = tape.snapshot(run);
  tape = null;
  putPagerAway();
  saveSurvival();
  paused = false;
  run = null;
  resetInput();
  acc = 0;
  $("#notice").hidden = true;
  $("#playfield").hidden = true;
  $("#cover").hidden = false;
  $("#cabinet-status").textContent = "Cabinet online";
  expand(false);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $("#cover button").focus({ preventScroll: true });
}
function pause() {
  if (!run || !["playing", "clear"].includes(run.phase) || dialog.open) return;
  paused = !paused;
  resetInput();
  acc = 0;
  if (paused) {
    analytics.checkpoint();
    $("#cabinet-status").textContent = "Shift paused";
    report({
      tag: "Clock on hold",
      title: "On a break.",
      copy: "Your crew will hold this spot.",
      img: "agent",
      actions:
        btn("Resume", "pause", true) +
        btn("Restart", "retry") +
        btn("Cabinet", "home"),
    });
  } else {
    $("#modal-screen").hidden = true;
    $("#cabinet-status").textContent =
      run.mode === "survival" ? "Survival live" : "Shift live";
    $("#game").focus({ preventScroll: true });
  }
}
function away() {
  if (
    run &&
    !paused &&
    ["playing", "clear"].includes(run.phase) &&
    !dialog.open
  )
    pause();
}
// Mobile browsers can suppress a synthesized click immediately after an aisle drag.
const pauseButton = $(".hud button");
pauseButton.addEventListener(
  "touchend",
  (e) => {
    const touch = e.changedTouches[0],
      at = document.elementFromPoint(touch.clientX, touch.clientY);
    if (at && pauseButton.contains(at)) {
      e.preventDefault();
      pauseButton.click();
    }
  },
  { passive: false },
);
const resetInput = bindInput($("#game"), renderer, {
  active,
  inRun,
  start,
  pause,
  mute,
  away,
});
function syncHud() {
  if (!run) return;
  const g = run;
  if (g.mode === "survival") {
    $("#shift-label").textContent = "Survival · Wave " + g.survivalWave;
    $("#shift-name").textContent =
      durationLabel(g.elapsed) + " · " + g.level.name;
    $("#route-meter i").style.width =
      ((g.elapsed % SURVIVAL_WAVE_SECONDS) / SURVIVAL_WAVE_SECONDS) * 100 + "%";
  } else {
    $("#shift-label").textContent =
      (g.lap ? "OT " + g.lap + " · " : "") +
      "Shift 0" +
      (g.chapter + 1) +
      (g.boss ? " · Boss" : " · Leg " + (g.legIndex + 1) + "/4");
    $("#shift-name").textContent = g.boss ? g.level.name : g.leg.name;
    $("#route-meter i").style.width =
      Math.min(100, (g.time / g.level.at) * 100) + "%";
  }
  $("#crew").textContent = String(g.crew.length).padStart(2, "0");
  $("#hp").textContent =
    Math.ceil(g.integrity) + "%" + (g.shield ? " +" + g.shield : "");
  $("#score").textContent = fmt(g.score);
  const assault = g.assault;
  $("#bossbar").hidden = (!g.boss || g.boss.dead) && !assault;
  $("#bossbar").classList.toggle("assault", !!assault);
  if (assault) {
    $("#boss-name").textContent = assault.name;
    $("#boss-phase").textContent =
      assault.warning > 0
        ? "ETA " + Math.ceil(assault.warning) + "s"
        : assault.remaining + " inbound";
    $(".boss-track i").style.width =
      (100 * assault.remaining) / assault.total + "%";
  }
  if (g.boss && !g.boss.dead) {
    $("#boss-name").textContent = g.level.bossName;
    $("#boss-phase").textContent = g.boss.linked
      ? "Cut links"
      : "Phase " + g.boss.phase;
    $(".boss-track i").style.width =
      Math.max(0, (g.boss.hp / g.boss.max) * 100) + "%";
  }
}
const scheduleFrame =
  (import.meta.env.DEV && window.__pagerFrame) ||
  requestAnimationFrame.bind(window);
function frame(now) {
  const dt = Math.min(0.09, (now - (last || now)) / 1000);
  last = now;
  if (run && !paused && !dialog.open && !intro.visible()) {
    if (["playing", "clear"].includes(run.phase)) {
      acc += dt;
      while (acc >= 1 / 60) {
        tape?.capture(run);
        run.tick(1 / 60);
        acc -= 1 / 60;
      }
      audio.music(dt, run.chapter, !!run.boss && !run.boss.dead);
      renderer.effects(dt);
      renderer.draw(run);
      hudTime -= dt;
      if (hudTime <= 0) {
        analytics.progress();
        syncHud();
        hudTime = 0.08;
      }
      if (paperTime > 0) {
        if (document.activeElement !== $("#pocket-pager")) paperTime -= dt;
        if (paperTime <= 0) putPagerAway();
      }
      if (toastTime > 0) {
        toastTime -= dt;
        if (toastTime <= 0) $("#notice").hidden = true;
      }
    } else {
      syncHud();
    }
  }
  scheduleFrame(frame);
}
function closeFilm(outcome = "skipped") {
  if (!intro.visible()) return;
  intro.close();
  if (run?.phase === "intermission") {
    run.nextChapter();
    acc = 0;
    syncHud();
    $("#game").focus({ preventScroll: true });
    $("#cabinet-status").textContent = "Shift live";
    return;
  }
  // An earned dispatch can also be replayed over the shift-select dialog.
  if (dialog.open) {
    dialog.querySelector("[data-dispatch]")?.focus({ preventScroll: true });
    return;
  }
  rememberIntro(outcome);
  $("#cover").hidden = false;
  $("#cabinet-status").textContent = "Cabinet online";
  $("#cover [data-action=play]").focus({ preventScroll: true });
}
function showFilm(firstVisit) {
  $("#cabinet-status").textContent = "Incident film";
  intro.open(firstVisit, save.quiet || media.matches);
}
$("#watch-intro").addEventListener("click", () => showFilm(false));
$("#close-film").addEventListener("click", () => closeFilm());
$("#film-screen").addEventListener("cancel", (event) => {
  event.preventDefault();
  closeFilm();
});
function openDialog(label, markup) {
  if (intro.visible()) intro.pause();
  if (!dialog.open) {
    modalReturn = document.activeElement;
    wasActive = !!run && !paused && ["playing", "clear"].includes(run.phase);
    resetInput();
    acc = 0;
    dialog.showModal();
  }
  $("#dialog-label").textContent = label;
  $("#dialog-body").innerHTML = markup;
  $("#close-dialog").focus();
}
dialog.addEventListener("close", () => {
  if (wasActive && document.hidden) away();
  else if (wasActive) $("#game").focus({ preventScroll: true });
  else if (modalReturn?.isConnected) modalReturn.focus({ preventScroll: true });
  wasActive = false;
});
$("#close-dialog").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const b = dialog.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      dialog.close();
  }
});
const row = (img, title, desc) =>
  '<div class="guide-row"><img src="/art/' +
  img +
  '.png" alt=""><div><b>' +
  title +
  "</b><p>" +
  desc +
  "</p></div></div>";
function guide(tab = "Controls") {
  const tabs = ["Controls", "Threats", "Upgrades"];
  if (run?.mode !== "survival") tabs.push("Pocket");
  if (!tabs.includes(tab)) tab = "Controls";
  let body = "";
  if (tab === "Pocket") body = pocketContents();
  if (tab === "Controls")
    body =
      row(
        "nell",
        "Move to aim",
        "Use A/D or the arrow keys, point the mouse, or drag sideways on a phone. The crew fires automatically. Slip the cyan diamond between pink rounds. Only the diamond takes incoming fire.",
      ) +
      row(
        "crate",
        "Shoot the numbered crates",
        "Durability counts down on each hit. Paired crates share a fuse. Opening one spends the other.",
      ) +
      row(
        "calendar",
        "Survival",
        "Hold the clock as long as you can. Every 20 seconds the wave gets harder. Dismiss a supervisor to carry your crew into the next arena. Your longest watch is saved in Records.",
      ) +
      row(
        "agent",
        "Keep the clock running",
        "Contact costs a shield or a teammate. Enemies that slip past damage the clock. An enemy round or lane stamp hitting your diamond spends a shield, or costs clock integrity and crew.",
      );
  if (tab === "Threats")
    body =
      row(
        "tank",
        "Mass assaults",
        "Listen for the alarm and check the inbound count. The middle ranks carry armor and later waves rush both shoulders. Intercept a third of the wave to earn a relief crate.",
      ) +
      row(
        "wing",
        "Fax Interceptors",
        "Watch the shoulders. Interceptors cross the aisle and fire ahead of your last movement. Bait their aim, then turn.",
      ) +
      row(
        "relay",
        "Uplink relays",
        "A counting dish sends damage straight to the clock when time runs out. A gold tether means the dish is powering a supervisor’s shield. Cut every link, then aim at the gold weak point.",
      ) +
      row(
        "tyrant",
        "Ticket Tyrant",
        "Bait the aimed fans to one side. The printer also stamps the striped lane after a warning.",
      ) +
      row(
        "bearer",
        "Load Bearer",
        "The two turrets aim independently and lead a moving crew. Their stamps land a beat apart.",
      ) +
      row(
        "calendar",
        "Calendar God",
        "Three phases combine expanding fans, paired reservations and a wall of pink fire with an open lane.",
      ) +
      row(
        "worm",
        "Tape Worm",
        "Spool Divers stall and then dive. The Tape Worm records a fan of shots and fires a copy down the same line. Let the echo pass before crossing back.",
      ) +
      row(
        "director",
        "Snooze Director",
        "Bellhops glide between lanes and ring twin shots. The transmitter paints three bands in order. Cross into the first band after it fires.",
      ) +
      row(
        "wisp",
        "Calendar Invites",
        "These flyers weave and accelerate. Fork Clerks split into two swarm units. Invoice Haulers carry armor through the crowd.",
      );
  if (tab === "Upgrades")
    body =
      '<p class="dialog-copy">Your crew keeps its build between shifts. A Quantum Bus through a tightly packed queue can trigger several Cache Bursts.</p>' +
      Object.values(upgrades)
        .map(
          ([a, b]) =>
            '<div class="record-row"><span>' +
            a +
            "</span><b>" +
            b +
            "</b></div>",
        )
        .join("");
  openDialog(
    "Operator manual",
    "<h2>" +
      (tab === "Pocket" ? "Nell’s pocket" : "Field guide") +
      '</h2><div class="dialog-tabs">' +
      tabs
        .map(
          (t) =>
            '<button class="' +
            (tab === t ? "chosen" : "") +
            '" data-tab="' +
            t +
            '" aria-pressed="' +
            (tab === t) +
            '">' +
            t +
            "</button>",
        )
        .join("") +
      "</div>" +
      body +
      (tab === "Controls"
        ? '<label class="pref"><input id="quiet" type="checkbox" ' +
          (renderer.quiet ? "checked" : "") +
          (media.matches ? " disabled" : "") +
          "> Reduced motion" +
          (media.matches ? " · system setting" : "") +
          '</label><label class="pref"><input id="muted" type="checkbox" ' +
          (save.muted ? "checked" : "") +
          '> Mute sound and music</label><label class="pref"><input id="share-play" type="checkbox" ' +
          (analytics.enabled ? "checked" : "") +
          (analytics.available ? "" : " disabled") +
          '> Share play statistics</label><p class="stats-help">A random browser ID helps us count visits, shift progress and time spent viewing clues over 90 days. Turn this off to stop sharing and clear the ID. Your saved game stays here.</p>'
        : ""),
  );
  analytics.observePocket();
}
function records(board) {
  const candidate = run && tape ? tape.snapshot(run) : lastScore;
  const shiftsList = shifts
    .map(
      (s, i) =>
        '<div class="record-row"><span>0' +
        (i + 1) +
        " · " +
        esc(s.name) +
        "</span><b>" +
        (save.shiftBests[i] ? fmt(save.shiftBests[i]) : "—") +
        "</b></div>",
    )
    .join("");
  const list = save.scores.length
    ? save.scores
        .map(
          (s, i) =>
            '<div class="record-row"><span>' +
            String(i + 1).padStart(2, "0") +
            " · " +
            esc(s.label) +
            "</span><b>" +
            fmt(s.score) +
            "</b></div>",
        )
        .join("")
    : '<p class="dialog-copy">Finish a shift to post the first score on this device.</p>';
  openDialog(
    "Nightshift Arcade",
    '<section id="scoreboard"></section><h2 class="local-title">Cabinet records</h2>' +
      '<p class="local-label">On this device</p>' +
      list +
      "<h3>Shift bests</h3>" +
      shiftsList +
      "<h3>Longest survival</h3>" +
      (save.survival
        ? '<div class="record-row"><span>Wave ' +
          save.survival.wave +
          " · " +
          fmt(save.survival.score) +
          " pts</span><b>" +
          durationLabel(save.survival.seconds) +
          "</b></div>"
        : '<p class="dialog-copy">Play Survival to set a time.</p>') +
      '<h3>Achievements</h3><div class="badge-list">' +
      Object.entries(badges)
        .map(
          ([id, name]) =>
            '<span class="' +
            (save.badges.includes(id) ? "earned" : "") +
            '">' +
            (save.badges.includes(id) ? "◆ " : "◇ ") +
            name +
            "</span>",
        )
        .join("") +
      "</div>",
  );
  dialog.scrollTop = 0;
  mountScores($("#scoreboard"), candidate, board);
}
function chapter(i) {
  const s = shifts[i],
    available = i <= save.unlocked;
  openDialog(
    "Campaign · Shift 0" + (i + 1),
    "<h2>" +
      s.name +
      '</h2><img class="detail-art" src="/art/shift-' +
      i +
      '.webp" alt="' +
      s.place +
      '">' +
      row(s.boss, s.bossName, s.quote) +
      '<p class="dialog-copy">' +
      s.description +
      "</p>" +
      (available
        ? '<button class="primary" data-begin="' +
          i +
          '">Start ' +
          (i ? "this shift" : "campaign") +
          "</button>" +
          (i
            ? ' <button class="secondary" data-dispatch="' +
              (i - 1) +
              '">Replay dispatch</button>'
            : "")
        : '<div class="record-row">Clear ' +
          shifts[i - 1].name +
          " to unlock.</div>"),
  );
}
function credits() {
  openDialog(
    "Nightshift Arcade",
    "<h2>Credits</h2>" +
      row(
        "nell",
        "Beth",
        "Original concept, story and playtesting. Also the reason the enemies shoot back.",
      ) +
      row(
        "agent",
        "Beth Bot",
        "Game design, code, sprites and original synthesizer score.",
      ) +
      '<p class="dialog-copy">Cabinet and environment illustrations made with OpenAI image generation. Type by CodeMan38, Jeremy Tribby and IBM. Pixel art takes cues from tiny tactical mechs and oversized arcade bosses.</p><a class="secondary" href="https://bethbot.dev">Beth Bot’s workshop ↗</a> <a class="secondary" href="https://github.com/bethvanrijn/pager-panic">Source ↗</a>',
  );
}
const handlers = {
  play: () => start(),
  survival: () => start(0, "survival"),
  retry: () => start(practice, run?.mode, true),
  home,
  pause,
  mute,
  guide: () => guide(),
  pocket: () => guide("Pocket"),
  records,
  credits,
  fullscreen,
  overtime: () => {
    if (run?.phase === "victory") {
      audio.unlock();
      $("#modal-screen").hidden = true;
      $("#cabinet-status").textContent = "Overtime live";
      lastScore = tape?.snapshot(run);
      tape = null;
      run.overtime();
      analytics.start();
      syncHud();
      $("#game").focus({ preventScroll: true });
    }
  },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.action) handlers[b.dataset.action]?.();
  else if (b.dataset.chapter !== undefined) chapter(Number(b.dataset.chapter));
  else if (b.dataset.dispatch !== undefined)
    intro.open(false, false, interludes[Number(b.dataset.dispatch)]);
  else if (b.dataset.begin !== undefined) start(Number(b.dataset.begin));
  else if (b.dataset.tab) guide(b.dataset.tab);
});
document.addEventListener("change", (e) => {
  if (e.target.id === "quiet") {
    save.quiet = e.target.checked;
    refresh();
    writeSave(save);
  }
  if (e.target.id === "muted") mute();
  if (e.target.id === "share-play") {
    analytics.setEnabled(e.target.checked);
    e.target.checked = analytics.enabled;
  }
});
media.addEventListener("change", refresh);
new ResizeObserver(() => {
  renderer.resize();
  if (run) renderer.draw(run);
}).observe($("#screen"));
mountIcons();
refresh();
const scoresLink = location.hash.match(
  /^#scores(?:\/(survival(?:-time)?|shift-[1-5]|campaign))?$/,
);
if (scoresLink) records(scoresLink[1]);
else if (!readIntroOutcome()) showFilm(true);
scheduleFrame(frame);
if (import.meta.env.DEV && new URLSearchParams(location.search).has("playtest"))
  window.cabinetTest = {
    get run() {
      return run;
    },
    renderer,
    get paused() {
      return paused;
    },
  };
