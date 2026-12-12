import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { finds } from "../src/finds.js";
import { ShiftRun } from "../src/simulation.js";
import { aimPilot } from "./pilot.mjs";
import { addEnemy } from "../src/waves.js";

const base = process.env.GAME_URL || "http://127.0.0.1:4287";
const output = process.env.CAPTURE_DIR || "test-results";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--disable-gpu"],
});
const errors = [];
async function open(context) {
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Control display frames only. Inputs pass through the normal browser listeners.
  await page.addInitScript(() => {
    const queue = [];
    let time = performance.now();
    window.__pagerFrame = (cb) => {
      queue.push(cb);
      return queue.length;
    };
    window.advanceFrames = (n) => {
      for (let i = 0; i < n; i++) {
        time += 1000 / 60;
        const pending = queue.splice(0);
        for (const cb of pending) cb(time);
      }
    };
  });
  await page.addInitScript({
    content: "window.pilotAim = " + aimPilot.toString(),
  });
  await page.goto(base + "/?playtest#seed=17");
  await page.evaluate(() => document.fonts.ready);
  if (await page.locator("#film-screen").isVisible())
    await page.getByRole("button", { name: "Skip intro" }).click();
  await page.waitForFunction(() => !!window.cabinetTest?.renderer.atlas, null, {
    polling: 50,
  });
  return page;
}
const frame = (p, n) => p.evaluate((n) => window.advanceFrames(n), n);
async function shot(page, name) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const capture = await cdp.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
    });
    await writeFile(
      output + "/" + name + ".png",
      Buffer.from(capture.data, "base64"),
    );
  } finally {
    await cdp.detach();
  }
}
async function state(p) {
  return p.evaluate(() => {
    const g = window.cabinetTest.run;
    return {
      phase: g.phase,
      x: g.x,
      crew: g.crew.length,
      opened: g.opened,
      lost: g.lost,
      hp: g.integrity,
      peak: g.peak,
      elapsed: g.elapsed,
      chapter: g.chapter,
      lap: g.lap,
      bosses: g.bosses,
      score: g.score,
      kills: g.kills,
      coreHits: g.coreHits,
      hostileFired: g.hostileFired,
      relaysCut: g.relaysCut,
      assaults: g.assaults,
      inbound: g.assault?.remaining,
      massVisible: g.targets.filter((t) => t.assault && !t.dead && t.y > 38)
        .length,
      assaultLoss: g.assaultLoss,
      assaultDamage: g.assaultDamage,
      leg: g.legIndex,
      bullets: g.hostileShots.active.length,
      shieldLink: !!g.boss?.linked,
      wings: g.targets.some((t) => t.kind === "wing"),
    };
  });
}
async function launch(p) {
  await p.getByRole("button", { name: "Start shift", exact: true }).click();
  await p.waitForFunction(() => !!window.cabinetTest?.run, undefined, {
    polling: 50,
  });
  await frame(p, 2);
}
async function steer(p) {
  const pos = await p.evaluate(() => {
    const { run: g, renderer: r } = window.cabinetTest;
    const x = window.pilotAim(g);
    const box = r.canvas.getBoundingClientRect();
    return {
      x: box.left + (r.x(x, 353) * box.width) / r.w,
      y: box.top + box.height * 0.73,
    };
  });
  await p.mouse.move(pos.x, pos.y);
  await frame(p, 12);
}
try {
  const desktop = await browser.newContext({
    viewport: { width: 1365, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await open(desktop);
  await shot(page, "cabinet");
  await page.getByRole("button", { name: "Mute audio" }).click();
  await page.getByRole("button", { name: "Records", exact: true }).click();
  await page.getByRole("heading", { name: "Cabinet records" }).waitFor();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Field guide", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Upgrades", exact: true }).click();
  assert.ok(await page.getByText("Learn Loop", { exact: true }).isVisible());
  await page.keyboard.press("Escape");
  await launch(page);
  await page.keyboard.down("ArrowLeft");
  await frame(page, 18);
  await page.keyboard.up("ArrowLeft");
  assert.ok((await state(page)).x < -75);
  await page.keyboard.down("KeyD");
  await frame(page, 19);
  await page.keyboard.up("KeyD");
  assert.ok((await state(page)).x > -5);
  await page.keyboard.press("p");
  assert.ok(await page.getByText("On a break.").isVisible());
  const parked = await state(page);
  await frame(page, 100);
  assert.equal((await state(page)).elapsed, parked.elapsed);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  const seen = new Set();
  let g;
  for (let i = 0; i < 7600; i++) {
    await steer(page);
    g = await state(page);
    if (g.phase === "intermission") {
      const film = ["forwarding", "reservation", "restore", "airtime"][
        g.chapter
      ];
      await page.waitForFunction(
        () => document.querySelector("#film-poster").hidden,
      );
      assert.ok(
        (await page.locator(".film-actions a").getAttribute("href")).includes(
          film,
        ),
      );
      const before = g.elapsed;
      await frame(page, 120);
      assert.equal((await state(page)).elapsed, before);
      if (g.chapter === 0) {
        await page.getByRole("button", { name: "Play", exact: true }).click();
        await page.locator("#film-screen").waitFor({ state: "hidden" });
      } else {
        await page.getByRole("button", { name: "Skip scene" }).click();
      }
      assert.equal(
        await page.evaluate(() => localStorage.getItem("pager-panic.intro.v1")),
        "skipped",
      );
      seen.add(film);
      continue;
    }
    seen.add("leg-" + g.chapter + "-" + g.leg);
    if (
      g.chapter === 2 &&
      g.inbound > 180 &&
      g.massVisible > 40 &&
      !seen.has("mass-assault")
    ) {
      await shot(page, "mass-assault");
      seen.add("mass-assault");
    }
    if (g.shieldLink && !seen.has("relay-shield")) {
      await shot(page, "relay-shield");
      seen.add("relay-shield");
    }
    if (g.wings && g.bullets >= 4 && !seen.has("crossfire")) {
      await shot(page, "crossfire");
      seen.add("crossfire");
    }
    if (g.chapter === 0 && g.elapsed > 7 && !seen.has("early")) {
      await shot(page, "early");
      seen.add("early");
    }
    if (
      g.chapter === 1 &&
      g.elapsed > 59 &&
      g.phase === "playing" &&
      !seen.has("middle")
    ) {
      await shot(page, "middle");
      seen.add("middle");
    }
    if (
      !seen.has("rush") &&
      g.chapter === 1 &&
      (await page.evaluate(
        () =>
          window.cabinetTest.run.targets.filter(
            (t) => t.type === "enemy" && t.y > 18,
          ).length >= 15,
      ))
    ) {
      await shot(page, "rush");
      seen.add("rush");
    }
    if (
      !seen.has("choice") &&
      g.chapter === 0 &&
      (await page.evaluate(
        () =>
          window.cabinetTest.run.targets.filter(
            (t) => t.type === "crate" && t.y > 23,
          ).length === 2,
      ))
    ) {
      await shot(page, "choice");
      seen.add("choice");
    }
    const boss = await page.evaluate(() => {
      const b = window.cabinetTest.run.boss;
      return b && !b.dead ? { phase: b.phase, kind: b.kind, age: b.age } : null;
    });
    if (boss && boss.age > 2) {
      const name = boss.kind + "-" + boss.phase;
      if (!seen.has(name)) {
        seen.add(name);
        if (
          boss.phase === 2 ||
          boss.kind === "calendar" ||
          boss.kind === "director"
        )
          await shot(page, name);
      }
    }
    if (g.phase === "victory" || g.phase === "defeat") break;
  }
  console.log("campaign", g, "captures", [...seen]);
  assert.equal(g.phase, "victory");
  assert.equal(g.bosses, 5);
  assert.equal(g.assaults, 9);
  assert.ok(
    seen.has("mass-assault") &&
      seen.has("forwarding") &&
      seen.has("reservation") &&
      seen.has("restore") &&
      seen.has("airtime") &&
      seen.has("worm-2") &&
      seen.has("director-3"),
  );
  assert.ok(g.opened > 7 && g.peak >= 16);
  assert.ok(
    g.elapsed >= 377 &&
      g.hostileFired > 200 &&
      g.relaysCut >= 5 &&
      g.coreHits > 0,
  );
  assert.ok(seen.has("relay-shield") && seen.has("calendar-3"));
  assert.equal([...seen].filter((tag) => tag.startsWith("leg-")).length, 20);
  await shot(page, "victory");
  await page
    .getByRole("button", { name: "Nell’s pocket", exact: true })
    .click();
  const slips = page.locator(".pocket-item");
  assert.equal(await slips.count(), finds.length);
  assert.match(await slips.first().innerText(), /Under the snooze key/);
  assert.equal(await page.locator(".pocket-item[open]").count(), 1);
  await slips.filter({ hasText: "Window study" }).locator("summary").click();
  await page
    .locator('img[src="/art/pocket-web.png"]')
    .waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Play overtime" }).click();
  await frame(page, 200);
  assert.equal((await state(page)).lap, 1);
  await page.keyboard.press("p");
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await frame(page, 80);
  assert.equal((await state(page)).lap, 0);
  for (let i = 0; i < 55 && (await state(page)).phase === "playing"; i++)
    await frame(page, 120);
  const defeat = await state(page);
  assert.equal(defeat.phase, "defeat");
  assert.ok(defeat.lost > 0);
  await shot(page, "defeat");
  await page.getByRole("button", { name: "Retry shift" }).click();
  await frame(page, 2);
  assert.equal((await state(page)).phase, "playing");
  await page.reload();
  await page.getByRole("button", { name: "Enable audio" }).waitFor();
  assert.ok((await page.locator("#hiscore").innerText()) !== "000000");
  await page.locator('[data-chapter="2"]').click();
  await page.getByRole("button", { name: "Start this shift" }).click();
  await frame(page, 2);
  assert.equal((await state(page)).chapter, 2);
  const phone = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    viewport: { width: 390, height: 844 },
  });
  const mobile = await open(phone);
  await shot(mobile, "mobile-cabinet");
  await launch(mobile);
  await frame(mobile, 140);
  const client = await mobile.context().newCDPSession(mobile);
  const rect = await mobile.locator("#game").boundingBox();
  const y = rect.y + rect.height * 0.75;
  for (const [type, x] of [
    ["touchStart", 205],
    ["touchMove", 115],
    ["touchEnd", 115],
  ]) {
    await client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
    await frame(mobile, 14);
  }
  assert.ok((await state(mobile)).x < -60);
  await shot(mobile, "mobile-play");
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [1024, 768],
  ]) {
    await mobile.setViewportSize({ width, height });
    await frame(mobile, 2);
    assert.ok(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  }
  // Explicit synthetic load fixture, separate from the unmodified campaign above.
  const stress = new ShiftRun({ chapter: 2, seed: 11 });
  stress.recruit("oracle", 96);
  stress.rate = 3;
  for (let i = 0; i < 230; i++)
    addEnemy(stress, "tank", ((i % 18) - 9) * 18, Math.floor(i / 18) * 15, 0);
  let peak = 0;
  const start = performance.now();
  for (let i = 0; i < 180; i++) {
    stress.tick(1 / 60);
    peak = Math.max(
      peak,
      stress.targets.length + stress.shots.active.length + stress.crew.length,
    );
  }
  const stressMs = performance.now() - start;
  console.log("load fixture", { peak, ms: Math.round(stressMs) });
  await page.bringToFront();
  const renderLoad = await page.evaluate(async () => {
    const { ShiftRun } = await import("/src/simulation.js"),
      { addEnemy } = await import("/src/waves.js");
    const g = new ShiftRun({ chapter: 2, seed: 11 }),
      r = window.cabinetTest.renderer;
    g.recruit("oracle", 96);
    g.rate = 3;
    for (let i = 0; i < 230; i++)
      addEnemy(g, "tank", ((i % 18) - 9) * 18, Math.floor(i / 18) * 15, 0);
    let maxVisible = 0;
    const intervals = [];
    let prev;
    for (let i = 0; i < 120; i++) {
      const t = await new Promise(requestAnimationFrame);
      if (prev !== undefined) intervals.push(t - prev);
      prev = t;
      g.tick(1 / 60);
      r.effects(1 / 60);
      r.draw(g);
      maxVisible = Math.max(
        maxVisible,
        g.targets.length + g.crew.length + g.shots.active.length,
      );
    }
    intervals.sort((a, b) => a - b);
    return {
      maxVisible,
      medianFrameMs: Number(intervals[59].toFixed(1)),
      p95FrameMs: Number(intervals[112].toFixed(1)),
    };
  });
  console.log("rendered load fixture", renderLoad);
  assert.ok(peak > 400 && renderLoad.maxVisible > 400);
  assert.deepEqual(errors, []);
  await writeFile(
    output + "/observations.json",
    JSON.stringify(
      {
        campaign: g,
        defeat,
        seen: [...seen],
        syntheticPeak: peak,
        renderLoad,
        syntheticSimulationMs: Math.round(stressMs),
        browserErrors: errors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
