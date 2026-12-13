// Read-only production check. Exercise every board without posting a score.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { shifts } from "../src/content.js";

const site = process.argv[2] || "https://pager-panic.bethbot.dev";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 760 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().endsWith("/api/scores") && r.method() !== "GET")
      errors.push("Unexpected score submission");
  });
  const board = page.locator("#scoreboard");
  const ranks = async () =>
    board.locator("tbody tr td:first-child").allTextContents();
  for (const [id, title] of [
    ["campaign", "Full campaign"],
    ...shifts.map((s, i) => ["shift-" + (i + 1), s.name]),
    ["survival", "Survival points"],
    ["survival-time", "Survival time"],
  ]) {
    // Start a fresh document for each direct link.
    await page.goto("about:blank");
    await page.goto(site + "/#scores/" + id);
    await board
      .getByRole("table", { name: title + " high scores" })
      .waitFor({ timeout: 10000 });
    assert.deepEqual(
      await ranks(),
      Array.from({ length: 10 }, (_, i) => String(i + 1).padStart(2, "0")),
    );
    await board.locator('[data-page="1"]').tap();
    assert.deepEqual(
      await ranks(),
      Array.from({ length: 10 }, (_, i) => String(i + 11)),
    );
    assert.ok(
      await page
        .locator("#dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    );
    assert.equal(
      await page.evaluate(() =>
        localStorage.getItem("pager-panic.scores.key.v1"),
      ),
      null,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "All eight leaderboards show ranks 1–20 on mobile. Browsing did not create a player key.",
  );
} finally {
  await browser.close();
}
