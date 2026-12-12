// Exercise the real cabinet with a local collector. Never submit test plays.
import assert from "node:assert/strict";
import { chromium, webkit, devices } from "playwright-core";
import { validEvent } from "../api/play.js";
import { readingSeconds, finds } from "../src/finds.js";
const site = process.argv[2] || "http://127.0.0.1:4287";
assert.equal(new URL(site).hostname, "127.0.0.1");
const mobile = process.env.PHONE === "1";
const browser = mobile
  ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
  : await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
      args: ["--disable-gpu"],
    });
try {
  const page = await browser.newPage(mobile ? devices["iPhone 13"] : {});
  const events = [];
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/play", async (route) => {
    const request = route.request();
    const body = request.postDataJSON();
    if (!validEvent(body)) errors.push("Invalid " + JSON.stringify(body));
    if (request.headers().origin !== site)
      errors.push("Missing same-site origin");
    events.push(body);
    await route.fulfill({ status: 204 });
  });
  await page.route("**/src/analytics.js*", async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const body = source.replace(
      "official.includes(location.hostname) && !navigator.webdriver",
      "true",
    );
    assert.notEqual(source, body);
    await route.fulfill({ response, body });
  });
  const click = async (name) => {
    const b = page.getByRole("button", { name, exact: true }).first();
    await (mobile ? b.tap() : b.click());
  };
  const type = (key) => events.filter((e) => e.type === key);
  await page.goto(site + "/#seed=17");
  await click("Skip intro");
  await click("Start shift");
  await page.locator("#pocket-pager").click();
  assert.equal(type("visit").length, 1);
  assert.equal(type("found")[0]?.clue, finds[0].id);
  const score = await page.locator("#score").innerText();
  await page.waitForTimeout(1650);
  await click("Close");
  await click("Pause game");
  assert.equal(type("view").at(-1)?.seconds, 1);
  await click("Nell’s pocket");
  await page.waitForTimeout(1200);
  await page.locator("#dialog").evaluate((d) => (d.scrollTop = d.scrollHeight));
  const threshold = readingSeconds(finds[0]);
  await page.waitForTimeout(threshold * 1000);
  assert.equal(await page.locator("#score").innerText(), score);
  assert.equal(new Set(type("view").map((e) => e.id)).size, 2);
  const read = type("view").at(-1);
  assert.ok(read.bothEnds && read.seconds >= threshold, JSON.stringify(read));
  await click("Close");
  await click("Restart");
  await click("Pause game");
  await click("Cabinet");
  await page.locator('[data-action="survival"]').click();
  await click("Pause game");
  await click("Cabinet");
  await click("Field guide");
  const share = page.locator("#share-play");
  assert.ok(await share.isChecked());
  await share.uncheck();
  const ended = type("run").filter((e) => e.outcome !== "active");
  assert.deepEqual(
    ended.map((e) => [e.mode, e.outcome, e.retry]),
    [
      ["campaign", "restart", false],
      ["campaign", "quit", true],
      ["survival", "quit", false],
    ],
  );
  assert.equal(new Set(events.map((e) => e.visitor)).size, 1);
  assert.equal(new Set(ended.map((e) => e.id)).size, 3);
  const count = events.length;
  await page.reload();
  await click("Start shift");
  await click("Pause game");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pager-panic.browser.v1")),
    null,
  );
  assert.equal(events.length, count);
  assert.deepEqual(errors, []);
  console.log(
    mobile ? "WebKit" : "Chromium",
    "passed · discovery, glance, likely read, retry, Survival and persistent opt-out",
  );
} finally {
  await browser.close();
}
