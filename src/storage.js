import { shifts } from "./content.js";
const KEY = "pager-panic.cabinet.v1";
const defaults = {
  best: 0,
  unlocked: 0,
  muted: false,
  quiet: false,
  badges: [],
  scores: [],
  survival: null,
};
export function readSave() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    // A win badge from the three-shift cabinet is the receipt for the old finale.
    const legacyWin =
      v.unlocked === 2 && Array.isArray(v.badges) && v.badges.includes("win");
    return {
      best: Math.max(0, Number(v.best) || 0),
      unlocked: Math.min(
        shifts.length - 1,
        Math.max(legacyWin ? 3 : 0, Math.floor(Number(v.unlocked) || 0)),
      ),
      muted: v.muted === true,
      quiet: v.quiet === true,
      badges: Array.isArray(v.badges)
        ? v.badges.filter((x) => typeof x === "string")
        : [],
      survival:
        v.survival &&
        ["seconds", "wave", "score"].every(
          (key) =>
            Number.isSafeInteger(v.survival[key]) && v.survival[key] >= 0,
        )
          ? v.survival
          : null,
      scores: Array.isArray(v.scores)
        ? v.scores
            .filter(
              (s) => Number.isFinite(s?.score) && typeof s.label === "string",
            )
            .slice(0, 5)
        : [],
    };
  } catch {
    return { ...defaults, badges: [], scores: [] };
  }
}
export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* Volatile cabinet when storage is unavailable. */
  }
}

const INTRO_KEY = "pager-panic.intro.v1";
export function readIntroOutcome() {
  try {
    const value = localStorage.getItem(INTRO_KEY);
    return value === "watched" || value === "skipped" ? value : null;
  } catch {
    return null;
  }
}
export function rememberIntro(outcome) {
  try {
    if (readIntroOutcome() !== "watched")
      localStorage.setItem(INTRO_KEY, outcome);
  } catch {
    /* The film still works when browser storage is unavailable. */
  }
}
