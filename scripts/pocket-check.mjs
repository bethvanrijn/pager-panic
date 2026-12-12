// Public UI on a phone-sized WebKit browser. Start with a clean local notebook.
import assert from "node:assert/strict";
import { webkit, devices } from "playwright-core";
const site = process.argv[2] || "http://127.0.0.1:4287";
const browser = await webkit.launch({
  executablePath: process.env.WEBKIT_PATH,
});
try {
  const ctx = await browser.newContext(devices["iPhone 13"]);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const openFromCabinet = async () => {
    await button("Field guide").first().tap();
    await button("Pocket").tap();
  };
  const close = () => button("Close").tap();
  await p.goto(site + "/#seed=17");
  await button("Skip intro").tap();
  await openFromCabinet();
  assert.equal(await p.locator(".pocket-item").count(), 0);
  await close();
  await button("Start shift").tap();
  await p.locator("#pocket-pager").tap();
  assert.equal(await p.locator(".pocket-item").count(), 1);
  assert.match(
    await p.locator(".pocket-leaf").innerText(),
    /Keys in the left shoe/,
  );
  assert.ok(
    !(await p.locator("#dialog-body").innerText()).includes("snooze key"),
  );
  if (process.env.POCKET_CAPTURE)
    await p.screenshot({ path: process.env.POCKET_CAPTURE });
  const score = await p.locator("#score").innerText();
  await p.waitForTimeout(1100);
  assert.equal(await p.locator("#score").innerText(), score);
  await close();
  await button("Pause game").tap();
  await button("Nell’s pocket").tap();
  await close();
  await button("Resume").tap();
  await p.reload();
  await openFromCabinet();
  assert.equal(await p.locator(".pocket-item").count(), 1);
  await close();
  await button("Start shift").tap();
  await p.waitForFunction(
    () => Number(document.querySelector("#crew").textContent) > 1,
  );
  assert.equal(await p.locator("#pocket-pager").isVisible(), false);
  assert.deepEqual(errors, []);
  console.log(
    "WebKit collected a marked crate, opened and closed its slip, resumed, reloaded and replayed without a duplicate on",
    site,
  );
} finally {
  await browser.close();
}
