// Exercise the same controls on the laptop player and its canvas fallback.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const site = process.argv[2] || "http://127.0.0.1:4287";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (error) => errors.push(error.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const screen = page.locator("#film-screen");
const video = screen.locator("video");
const slider = page.locator("#film-position");
async function seek(time) {
  await slider.evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, time);
}
async function checkHD(seconds) {
  await page.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.25,
  );
  const size = await video.evaluate((v) => [
    v.videoWidth,
    v.videoHeight,
    v.duration,
  ]);
  assert.deepEqual(size, [1920, 1080, seconds]);
  assert.equal(await page.locator("#intro-film").isVisible(), false);
}

try {
  await page.goto(site);
  await checkHD(14);
  assert.equal(await video.evaluate((v) => v.muted), true);
  await button("Sound off").click();
  assert.equal(await video.evaluate((v) => v.muted), false);
  await button("Pause").click();
  await button("English captions").click();
  await seek(4.7);
  await page.getByText(/Ticket Tyrant issues/).waitFor();
  assert.ok(
    await video.evaluate(
      (v) => v.paused && Math.abs(v.currentTime - 4.7) < 0.05,
    ),
  );
  await seek(13.3);
  await button("Play").click();
  await screen.waitFor({ state: "hidden" });
  assert.equal(
    await page.evaluate(() => localStorage.getItem("pager-panic.intro.v1")),
    "watched",
  );

  // Give this temporary browser profile the chapter access of a returning player.
  await page.evaluate(() => {
    const key = "pager-panic.cabinet.v1";
    const save = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({ ...save, unlocked: 4 }));
  });
  await page.reload();
  for (let shift = 1; shift <= 4; shift++) {
    await page.locator('[data-chapter="' + shift + '"]').click();
    await button("Replay dispatch").click();
    await checkHD(7);
    assert.equal(
      await video.getAttribute("src"),
      await screen.locator("a").getAttribute("href"),
    );
    if (shift === 1) await button("Skip scene").click();
    else await seek(6.4);
    await screen.waitFor({ state: "hidden" });
    await button("Close").click();
  }
  assert.equal(await page.locator("video").count(), 0);
  console.log("HD intro and four HD dispatches passed on", site);

  await page.route("**/intro.mp4", (route) => route.abort());
  await button("Watch intro").click();
  await page.waitForFunction(() => {
    const canvas = document.querySelector("#intro-film");
    return (
      !canvas.hidden &&
      !document.querySelector("video") &&
      Number(document.querySelector("#film-position").value) > 0.3
    );
  });
  await button("Skip intro").click();
  await screen.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  console.log("A blocked MP4 switched to canvas and remained skippable.");
} finally {
  await browser.close();
}
