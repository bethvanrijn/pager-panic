// Anonymous production smoke test. Uses real frame time and the public interface.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const url = process.argv[2] || "https://pager-panic.bethbot.dev";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--disable-gpu"],
});
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1365, height: 900 },
      hasTouch: phone,
      isMobile: phone,
    });
    const p = await context.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    assert.ok((await p.goto(url)).ok());
    const watch = p.getByRole("button", { name: "Watch intro" });
    if (phone) await watch.tap();
    else {
      await p.getByRole("button", { name: "Mute audio" }).click();
      await watch.click();
    }
    await p.waitForFunction(
      (expectMuted) => {
        const film = document.querySelector("#intro-film");
        return (
          film?.muted === expectMuted &&
          film.videoWidth === 640 &&
          film.currentTime > 0.2 &&
          film.duration >= 13
        );
      },
      !phone,
      { timeout: 15000 },
    );
    await p
      .locator("#film-screen")
      .getByRole("button", { name: "Start shift" })
      .click();
    await p.waitForFunction(
      () => document.querySelector("#intro-film")?.paused,
    );
    await p.waitForFunction(
      () => Number(document.querySelector("#crew").textContent) >= 5,
      null,
      { timeout: 15000, polling: 100 },
    );
    if (phone) {
      const cdp = await context.newCDPSession(p);
      const b = await p.locator("canvas").boundingBox(),
        y = b.y + b.height * 0.72;
      for (const [type, x] of [
        ["touchStart", 190],
        ["touchMove", 80],
        ["touchEnd", 80],
      ])
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x, y }],
        });
      await p.locator(".hud button").tap();
    } else {
      await p.keyboard.down("ArrowLeft");
      await p.waitForTimeout(300);
      await p.keyboard.up("ArrowLeft");
      await p.keyboard.press("p");
    }
    await p.getByRole("button", { name: "Resume" }).waitFor({ timeout: 4000 });
    await p.getByRole("button", { name: "Resume" }).click();
    assert.ok((await p.locator("#score").innerText()) !== "000000");
    const loaded = await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((entry) => new URL(entry.name).pathname),
    );
    for (const asset of [
      "atlas.json",
      "atlas.png",
      "shift-0.webp",
      "shift-1.webp",
      "shift-2.webp",
    ])
      assert.ok(
        loaded.includes("/art/" + asset),
        "Missing battlefield asset: " + asset,
      );
    assert.deepEqual(errors, []);
    console.log(
      phone ? "Mobile touch" : "Desktop keyboard",
      "played the intro, opened the first crate and resumed on",
      url,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
