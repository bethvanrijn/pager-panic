// WebKit touch checks on the actual film frames, with native video disabled.
import assert from "node:assert/strict";
import { webkit, devices } from "playwright-core";
const site = process.argv[2] || "http://127.0.0.1:4287";
const browser = await webkit.launch({
  executablePath: process.env.WEBKIT_PATH,
});
const key = "pager-panic.intro.v1";
const progress = (p) => p.locator("#film-position").inputValue().then(Number);
const outcome = (p) => p.evaluate((key) => localStorage.getItem(key), key);
const waitTime = (p, time) =>
  p.waitForFunction(
    (t) => Number(document.querySelector("#film-position").value) >= t,
    time,
    { polling: 80, timeout: 30000 },
  );
async function pixels(p) {
  return p.locator("#intro-film").evaluate((canvas) => {
    const data = canvas
      .getContext("2d")
      .getImageData(0, 0, canvas.width, canvas.height).data;
    let hash = 2166136261,
      bright = 0;
    for (let i = 0; i < data.length; i += 64) {
      hash = Math.imul(hash ^ data[i], 16777619);
      if (data[i] > 80) bright++;
    }
    return { hash, bright };
  });
}

try {
  for (const scenario of ["complete", "skip", "interrupted connection"]) {
    const ctx = await browser.newContext(devices["iPhone 13"]);
    try {
      const p = await ctx.newPage(),
        errors = [],
        mediaRequests = [];
      await p.bringToFront();
      p.on("pageerror", (e) => errors.push(e.message));
      await p.route("**/*.mp4*", (route) => {
        mediaRequests.push(route.request().url());
        return route.abort();
      });
      await p.addInitScript(() => {
        HTMLMediaElement.prototype.play = function () {
          throw new Error("Embedded media disabled for this regression test");
        };
        window.scoreStarts = [];
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.buffer?.duration > 13)
            window.scoreStarts.push({
              offset: args[1],
              duration: this.buffer.duration,
            });
          return start.apply(this, args);
        };
      });
      if (scenario === "interrupted connection") {
        let attempts = 0;
        await p.route("**/scene-00.webp", (r) =>
          attempts++ === 0 ? r.abort() : r.continue(),
        );
        await p.route("**/score.wav", (r) => r.abort());
      }
      if (scenario === "skip")
        await p.addInitScript(() => {
          if (!localStorage.getItem("pager-panic.cabinet.v1"))
            localStorage.setItem(
              "pager-panic.cabinet.v1",
              JSON.stringify({ best: 13075, unlocked: 1 }),
            );
        });
      await p.goto(site, { waitUntil: "domcontentloaded" });
      const stage = p.locator("#film-screen"),
        skip = p.getByRole("button", { name: "Skip intro" });
      await stage.waitFor({ state: "visible" });
      await p.waitForFunction(
        () => {
          const d = document.querySelector("#film-screen");
          const rect = d.getBoundingClientRect();
          return (
            d.open &&
            Math.abs(rect.width - innerWidth) < 2 &&
            Math.abs(rect.height - innerHeight) < 2
          );
        },
        null,
        { polling: 80, timeout: 6000 },
      );
      const dimensions = await stage.evaluate((el) => {
        const { width, height } = el.getBoundingClientRect();
        return {
          width,
          height,
          viewportWidth: innerWidth,
          viewportHeight: innerHeight,
          skipY: document.querySelector("#close-film").getBoundingClientRect()
            .y,
        };
      });
      assert.ok(
        Math.abs(dimensions.width - dimensions.viewportWidth) < 2 &&
          Math.abs(dimensions.height - dimensions.viewportHeight) < 2,
      );
      assert.ok(dimensions.skipY < 100);
      assert.equal(await outcome(p), null);
      if (scenario === "interrupted connection") {
        await p.getByRole("button", { name: "Retry scene" }).tap();
        await p.locator("#film-sound").tap();
      }
      await waitTime(p, 0.5);
      assert.ok((await pixels(p)).bright > 50, "Visible film pixels");
      if (scenario === "complete") {
        await p.locator("#film-sound").tap();
        await p.waitForFunction(() => window.scoreStarts.length > 0);
        await waitTime(p, 4.1);
        const first = await pixels(p);
        await waitTime(p, 4.7);
        assert.notEqual((await pixels(p)).hash, first.hash, "Printer moves");
        await p.getByRole("button", { name: "Pause", exact: true }).tap();
        const paused = await progress(p);
        await p.waitForTimeout(250);
        assert.equal(await progress(p), paused);
        await p.getByRole("button", { name: "English captions" }).tap();
        assert.match(
          await p.locator("#film-caption").innerText(),
          /Ticket Tyrant/,
        );
        if (process.env.FILM_SCREENSHOT)
          await p.screenshot({ path: process.env.FILM_SCREENSHOT });
        await p.setViewportSize({ width: 800, height: 390 });
        await p.waitForFunction(
          () =>
            document.querySelector("#intro-film").width === 480 &&
            document.querySelector(".film-feedback").hidden,
        );
        await p.setViewportSize({ width: 390, height: 664 });
        await p.waitForFunction(
          () =>
            document.querySelector("#intro-film").width === 320 &&
            document.querySelector(".film-feedback").hidden,
        );
        await p.getByRole("button", { name: "Play", exact: true }).tap();
        await stage.waitFor({ state: "hidden", timeout: 30000 });
        assert.equal(await outcome(p), "watched");
      } else {
        if (scenario === "skip") {
          await p.reload();
          await waitTime(p, 0.3);
          assert.equal(await outcome(p), null);
        }
        await skip.tap();
        assert.equal(await outcome(p), "skipped");
      }
      await p.reload();
      const watch = p.getByRole("button", { name: "Watch intro" });
      await watch.waitFor();
      if (scenario === "skip") {
        assert.equal(await p.locator("#hiscore").innerText(), "013075");
        assert.match(await p.locator("#unlocked").innerText(), /02 \/ 03/);
      }
      assert.equal(await stage.isVisible(), false);
      await watch.tap();
      await waitTime(p, 0.2);
      await p.getByRole("button", { name: "Pause", exact: true }).tap();
      await p.locator("#film-position").evaluate((el) => {
        el.value = "10.75";
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await p.waitForFunction(
        () =>
          document.querySelector("#film-poster").hidden &&
          document.querySelector("#film-time").textContent.startsWith("0:10"),
      );
      await skip.tap();
      assert.equal(
        await outcome(p),
        scenario === "complete" ? "watched" : "skipped",
      );
      assert.deepEqual(mediaRequests, []);
      assert.deepEqual(errors, []);
      console.log("WebKit passed:", scenario);
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
