// Exercise the film with touch and default sound in WebKit. Requires Playwright
// WebKit with H.264/AAC support, or WEBKIT_PATH pointing to a compatible build.
import assert from "node:assert/strict";
import { webkit, devices } from "playwright-core";

const site = process.argv[2] || "http://127.0.0.1:4287";
const browser = await webkit.launch({
  executablePath: process.env.WEBKIT_PATH,
});
try {
  for (const scenario of [
    "ordinary tap",
    "permission retry",
    "media recovery",
  ]) {
    const context = await browser.newContext(devices["iPhone 13"]);
    try {
      const page = await context.newPage();
      await page.bringToFront();
      const errors = [];
      const masterRequests = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("request", (req) => {
        if (new URL(req.url()).pathname === "/media/intro.mp4")
          masterRequests.push(req);
      });
      if (scenario === "media recovery") {
        // A failed native media request must still allow in-cabinet playback.
        await page.route("**/media/intro-inline.mp4", (route) =>
          route.fulfill({
            status: 200,
            contentType: "video/mp4",
            body: "invalid media",
          }),
        );
      }
      if (scenario === "permission retry") {
        await page.addInitScript(() => {
          const nativePlay = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function () {
            if (this.id === "intro-film") {
              HTMLMediaElement.prototype.play = nativePlay;
              return Promise.reject(
                new DOMException("Needs a tap", "NotAllowedError"),
              );
            }
            return nativePlay.call(this);
          };
        });
      }
      await page.goto(site);
      await page.evaluate(() => document.fonts.ready);
      const watch = page.getByRole("button", { name: "Watch intro" });
      await watch.tap();
      await page.locator("#film-screen").waitFor({ state: "visible" });
      if (scenario === "permission retry")
        await page
          .getByRole("button", { name: "Play film", exact: true })
          .tap();
      // A browser may also require a new gesture when switching to a Blob.
      if (scenario === "media recovery") {
        await page.waitForFunction(
          () =>
            document.querySelector("#intro-film").currentTime > 0.15 ||
            !document.querySelector("#film-retry").hidden,
          null,
          { polling: 100, timeout: 18000 },
        );
        const retry = page.getByRole("button", {
          name: "Play film",
          exact: true,
        });
        if (await retry.isVisible()) await retry.tap();
      }
      const film = page.locator("#intro-film");
      await page.waitForFunction(
        () => {
          const v = document.querySelector("#intro-film");
          return (
            !v.muted && !v.paused && v.currentTime > 0.25 && v.videoWidth > 0
          );
        },
        null,
        { timeout: 20000, polling: 100 },
      );
      assert.equal(new URL(page.url()).pathname, "/");
      assert.equal(context.pages().length, 1);
      assert.equal(await film.evaluate((v) => v.playsInline), true);
      assert.equal(
        await film.evaluate((v) => v.currentSrc.startsWith("blob:")),
        scenario === "media recovery",
      );
      assert.equal(
        masterRequests.length,
        scenario === "media recovery" ? 1 : 0,
      );
      await film.evaluate((v) => {
        v.currentTime = 4.1;
      });
      await page.waitForFunction(
        () => document.querySelector("#intro-film").currentTime > 4.5,
      );
      if (process.env.FILM_SCREENSHOT && scenario === "ordinary tap") {
        await page.screenshot({ path: process.env.FILM_SCREENSHOT });
      }
      await page.getByRole("button", { name: "Back to title" }).tap();
      assert.ok(await watch.isVisible());
      assert.ok(await film.evaluate((v) => v.paused));
      if (scenario === "ordinary tap") {
        await watch.tap();
        await page.waitForFunction(
          () => document.querySelector("#intro-film").currentTime > 0.15,
        );
        await page
          .locator("#film-screen")
          .getByRole("button", { name: "Start shift" })
          .tap();
        await page.waitForFunction(
          () => Number(document.querySelector("#crew").textContent) >= 5,
        );
        assert.ok(await film.evaluate((v) => v.paused));
      }
      assert.deepEqual(errors, []);
      console.log("WebKit touch passed:", scenario);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
