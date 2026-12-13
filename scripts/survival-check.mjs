// Check the released UI in phone-sized WebKit, including archived scenes from an earned save.
import assert from "node:assert/strict";
import { webkit, devices } from "playwright-core";
const site = process.argv[2] || "http://127.0.0.1:4287";
const browser = await webkit.launch({
  executablePath: process.env.WEBKIT_PATH,
});
const key = "pager-panic.cabinet.v1";
try {
  const ctx = await browser.newContext(devices["iPhone 13"]);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  await p.goto(site + "/#seed=23");
  await p.getByRole("button", { name: "Skip intro" }).tap();
  await p.getByRole("button", { name: "Survival", exact: true }).tap();
  await p.waitForFunction(
    () => Number(document.querySelector("#crew").textContent) > 5,
  );
  await p.waitForFunction(() =>
    document.querySelector("#shift-name").textContent.startsWith("0:03"),
  );
  const point = await p.locator("#game").evaluate((c) => {
    const b = c.getBoundingClientRect();
    const unit = Math.min(c.width / 457, c.height / 355);
    return {
      x:
        b.left +
        b.width * (0.5 - (76 * unit * (0.66 + (0.44 * 353) / 405)) / c.width),
      y: b.top + b.height * 0.78,
    };
  });
  await p.mouse.move(point.x, point.y);
  await p
    .getByText("Survival · Wave 2", { exact: true })
    .first()
    .waitFor({ timeout: 45000 });
  await p.locator(".hud button").tap();
  assert.equal(await p.locator("#pocket-pager").isVisible(), false);
  assert.equal(await p.locator('[data-action="pocket"]:visible').count(), 0);
  const label = await p.locator("#shift-name").textContent();
  await p.waitForTimeout(350);
  assert.equal(await p.locator("#shift-name").textContent(), label);
  await p.getByRole("button", { name: "Resume" }).tap();
  await p
    .getByRole("button", { name: "Retry survival" })
    .waitFor({ timeout: 150000 });
  const saved = await p.evaluate(
    (name) => JSON.parse(localStorage.getItem(name)),
    key,
  );
  assert.ok(saved.survival.seconds >= 20 && saved.survival.wave > 1);
  assert.equal(saved.unlocked, 0);
  assert.equal(
    await p.evaluate(
      () =>
        Object.keys(localStorage).filter((k) =>
          k.startsWith("pager-panic.pocket."),
        ).length,
    ),
    0,
  );
  assert.equal(saved.best, 0);
  assert.equal(saved.scores.length, 0);
  await p.getByRole("button", { name: "Retry survival" }).tap();
  await p.getByText("Survival · Wave 1", { exact: true }).first().waitFor();
  // A campaign find must stay on the device and out of Survival's UI.
  await p.evaluate(() =>
    localStorage.setItem("pager-panic.pocket.v1.ten-past", String(Date.now())),
  );
  await p.reload();
  await p.getByRole("button", { name: "Survival", exact: true }).tap();
  await p.locator(".hud button").tap();
  assert.equal(await p.locator('[data-action="pocket"]:visible').count(), 0);
  await p.locator('.rail-tools [data-action="guide"]').tap();
  assert.equal(await p.locator('[data-tab="Pocket"]').count(), 0);
  await p.locator("#close-dialog").tap();
  await p.getByRole("button", { name: "Cabinet", exact: true }).tap();
  await p
    .getByRole("button", { name: "Field guide", exact: true })
    .first()
    .tap();
  await p.getByRole("button", { name: "Pocket", exact: true }).tap();
  assert.equal(await p.locator(".pocket-item").count(), 1);
  await p.locator("#close-dialog").tap();
  await p.getByRole("button", { name: "Records", exact: true }).tap();
  await p.getByRole("heading", { name: "Longest survival" }).waitFor();
  assert.ok(
    (await p.locator("#dialog-body").textContent()).includes(
      "Wave " + saved.survival.wave,
    ),
  );
  console.log("Survival on", site, saved.survival);

  // Model a returning campaign player. All playback uses the public controls.
  await p.evaluate((name) => {
    const save = JSON.parse(localStorage.getItem(name));
    save.unlocked = 4;
    localStorage.setItem(name, JSON.stringify(save));
  }, key);
  await p.reload();
  for (const [chapter, title] of [
    [1, "Forwarding address."],
    [2, "Out of office."],
    [3, "Yesterday, again."],
    [4, "Please hold for dawn."],
  ]) {
    await p.locator('[data-chapter="' + chapter + '"]').tap();
    await p.getByRole("button", { name: "Replay dispatch" }).tap();
    await p.getByRole("heading", { name: title, exact: true }).waitFor();
    await p.waitForFunction(
      () => Number(document.querySelector("#film-position").value) > 0.4,
    );
    assert.equal(
      await p.locator("#intro-film").evaluate((canvas) => canvas.width),
      320,
    );
    if (chapter === 1)
      await p.getByRole("button", { name: "Skip scene" }).tap();
    else
      await p
        .locator("#film-screen")
        .waitFor({ state: "hidden", timeout: 20000 });
    assert.ok(
      await p.getByRole("button", { name: "Start this shift" }).isVisible(),
    );
    if (chapter >= 3) {
      await p.getByRole("button", { name: "Start this shift" }).tap();
      await p.waitForFunction(
        () => Number(document.querySelector("#score").textContent) > 0,
      );
      assert.ok(
        (await p.locator("#shift-label").textContent()).includes(
          "Shift 0" + (chapter + 1),
        ),
      );
      await p.locator(".hud button").tap();
      await p.getByRole("button", { name: "Cabinet", exact: true }).tap();
    } else await p.locator("#close-dialog").tap();
  }
  assert.equal(
    await p.evaluate(() => localStorage.getItem("pager-panic.intro.v1")),
    "skipped",
  );
  assert.deepEqual(errors, []);
  console.log(
    "All four portrait dispatches played. Skip, natural ending and intro preference passed.",
  );
} finally {
  await browser.close();
}
