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
    await p.waitForFunction(
      () => Number(document.querySelector("#film-position").value) > 0.4,
    );
    const skip = p.getByRole("button", { name: "Skip intro" });
    if (phone) await skip.tap();
    else await skip.click();
    assert.equal(
      await p.evaluate(() => localStorage.getItem("pager-panic.intro.v1")),
      "skipped",
    );
    await p.getByRole("button", { name: "Start shift", exact: true }).click();
    await p.waitForFunction(
      () => Number(document.querySelector("#crew").textContent) >= 5,
      null,
      { timeout: 15000, polling: 100 },
    );
    if (phone) {
      const cdp = await context.newCDPSession(p);
      const b = await p.locator("#game").boundingBox(),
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
      "shift-3.webp",
      "shift-4.webp",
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
    if (!phone) {
      // A returning winner already earned the right to start after the orbital fight.
      await p.evaluate(() => {
        const key = "pager-panic.cabinet.v1";
        const save = JSON.parse(localStorage.getItem(key));
        Object.assign(save, { unlocked: 2, badges: ["win"], best: 98765 });
        localStorage.setItem(key, JSON.stringify(save));
      });
      await p.reload();
      assert.match(await p.locator("#unlocked").innerText(), /04 \/ 05/);
      assert.equal(await p.locator("#hiscore").innerText(), "098765");
      assert.ok(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("pager-panic.cabinet.v1"))
              .shiftBests[0] > 0,
        ),
        "Keep this tab's shift score alongside the newer campaign save",
      );
      await p.locator('[data-chapter="3"]').click();
      await p.getByRole("button", { name: "Start this shift" }).click();
      await p.waitForFunction(
        () => Number(document.querySelector("#score").textContent) > 0,
      );
      assert.match(await p.locator("#shift-label").innerText(), /Shift 04/i);
      assert.deepEqual(errors, []);
      console.log("Returning three-shift winner started Cold Storage.");
    }
    await context.close();
  }
} finally {
  await browser.close();
}
