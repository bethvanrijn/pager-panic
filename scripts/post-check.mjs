// Exercise a real run against a local board. No public requests or database writes.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { verify } from "../leaderboard/verify.js";
import { playerId } from "../api/scores.js";

const site = process.argv[2] || "http://127.0.0.1:4173";
assert.equal(new URL(site).hostname, "127.0.0.1");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.violations = [];
    document.addEventListener("securitypolicyviolation", (event) =>
      window.violations.push(event.effectiveDirective),
    );
  });
  let posts = 0;
  const baseline = {
    board: "campaign",
    rank: 1,
    initials: "CAB",
    seconds: 0,
    wave: 0,
    score: 100,
    mine: false,
  };
  await page.route("**/api/scores", async (route) => {
    const req = route.request();
    if (req.method() === "GET") {
      assert.equal(req.headers()["x-arcade-key"], undefined);
      return route.fulfill({ json: [{ ...baseline, score: "<b>invalid</b>" }] });
    }
    assert.equal(req.method(), "POST");
    assert.equal(req.headers().origin, site);
    assert.ok(playerId(req.headers()["x-arcade-key"]));
    const { initials, proof } = req.postDataJSON();
    const rows = verify(proof);
    assert.equal(initials, "ACE");
    assert.equal(rows[0].board, "campaign");
    posts++;
    return route.fulfill({
      json: rows.map((row) => ({ ...baseline, ...row, initials, mine: true })),
    });
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const response = await page.goto(site + "/#seed=17");
  const policy = response.headers()["content-security-policy"] || "";
  assert.match(policy, /frame-ancestors 'none'/);
  assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval/);
  await click("Skip intro");
  await click("Start shift");
  await page.waitForFunction(
    () => Number(document.querySelector("#score").textContent) > 0,
  );
  await page.keyboard.press("p");
  await click("High scores");
  await page.getByText(/The board is offline/).waitFor();
  assert.equal(await page.locator("#standings table").count(), 0);
  await page.locator("#initials").fill("ace");
  await click("Post score");
  await page.getByText(/ACE · Verified!/).waitFor();
  assert.equal(posts, 1);
  assert.equal(await page.locator(".is-mine th").textContent(), "ACEYOU");
  assert.deepEqual(await page.evaluate(() => window.violations), []);
  assert.deepEqual(errors, []);
  console.log(
    "Preview rejected malformed board data and posted a verified run locally without policy violations.",
  );
} finally {
  await browser.close();
}
