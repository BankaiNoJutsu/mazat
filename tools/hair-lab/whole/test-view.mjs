// Point to the assembled static gallery or a Pages preview. All votes
// and notes in these tests are in a disposable, isolated browser profile.
import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { dir } from "./export.mjs";
import { wholeStudy } from "../cases.mjs";
assert.ok(wholeStudy);
const root = resolve(dir, "site");
const remote = process.argv.find((t) => t.startsWith("https://"));
const shots = process.argv.includes("--stills");
const server = remote
  ? null
  : await preview({
      root,
      configFile: false,
      logLevel: "error",
      publicDir: false,
      build: { outDir: root },
      preview: { host: "127.0.0.1", port: 47853, open: false },
    });
const url = remote || server.resolvedUrls.local[0];
async function check(browser, tag, width, height, blocked = false) {
  const mobile = width < 800;
  const page = await browser.newPage({
    viewport: { width, height },
    acceptDownloads: true,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const issues = [];
  page.setDefaultTimeout(remote ? 30000 : 8000);
  page.on("pageerror", (e) => {
    console.error(e);
    issues.push(String(e));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) issues.push(r.status() + " " + r.url());
  });
  if (blocked)
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("Disabled");
        },
      }),
    );
  const click = (selector) => (mobile ? page.tap(selector) : page.click(selector));
  const shot = async (name) => page.screenshot({ path: resolve(dir, "test-" + tag + "-" + name + ".png") });
  const visible = (sel) => page.isVisible(sel);
  async function ready(id = "render") {
    await page.waitForFunction((id) => document.getElementById(id).getAttribute("aria-busy") === "false", id);
    assert.equal(await visible("#retry"), false);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      "overflow " + tag,
    );
    if (id === "detail") assert.ok(await page.getAttribute("#detail", "data-source"));
  }
  async function change(sel) {
    await click(sel);
    await ready();
  }
  const data = (expression) => page.evaluate(expression);
  try {
    await page.goto(url);
    await ready();
    await page.evaluate(() => document.fonts.ready);
    await shot("start");
    await change("[data-view=fringe]");
    await change("#map");
    await shot("mask");
    await click("#open-locks");
    await ready("detail");
    await shot("group");
    await click("#more-locks");
    await ready("detail");
    await shot("single");
    const selected = (sel) => page.inputValue(sel);
    // Isolated guide, fitted group and a single selected bang, then locate
    // the actual surface. "Directed" only makes sense on a lead.
    await click("[data-treatment=draft]");
    await ready("detail");
    assert.equal(await visible("#find-lock"), false);
    await click("[data-treatment=auto]");
    await ready("detail");
    assert.equal(await visible("[data-treatment=mixed]"), false);
    await page.selectOption("#lock", "30");
    await ready("detail");
    assert.ok(await visible("[data-treatment=mixed]"));
    await click("[data-treatment=mixed]");
    await ready("detail");
    await click("#forward-lock");
    await ready("detail");
    assert.equal(await page.getAttribute("#detail", "data-source"), "locks/mixed-hime-30-3.webp");
    await click("#add-lock");
    await page.fill("#entry", "Curve <check> · かみ");
    await click("#note-form button[type=submit]");
    assert.equal(await page.textContent("#marks li div"), "Curve <check> · かみ");
    await change("#find-lock");
    assert.ok(await visible("#focus-lock"));
    await shot("placed");
    const target = await data(async () => {
      const c = document.getElementById("render"),
        b = c.getBoundingClientRect();
      const img = new Image();
      img.src = "ids/mixed-hime-" + document.querySelector("#angle").value + ".png";
      await img.decode();
      const raw = document.createElement("canvas");
      raw.width = c.width;
      raw.height = c.height;
      const ctx = raw.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const rgb = ctx.getImageData(0, 0, c.width, c.height).data;
      let best = 0,
        target;
      for (let y = 140; y < c.height - 125; y++) {
        let run = 0;
        for (let x = 130; x < c.width - 130; x++) {
          run = rgb[4 * (y * c.width + x)] === 32 ? run + 1 : 0;
          if (run <= best) continue;
          best = run;
          target = {
            x: Math.round(((x - run / 2) * b.width) / c.width),
            y: Math.round((y * b.height) / c.height),
          };
        }
      }
      return target;
    });
    assert.ok(target, "no visible selection");
    const handle = page.locator("#render");
    if (mobile) await handle.tap({ position: target });
    else await handle.click({ position: target });
    await page.waitForSelector("#inspector[open]");
    await ready("detail");
    assert.equal(await selected("#lock"), "30");
    await click("#inspector [data-close]");
    await change("#focus-lock");
    assert.equal(await visible("#focus-lock"), false);
    await change("#split");
    await shot("split");
    await change("[data-version=ref]");
    await shot("reference");
    await change("#next");
    assert.equal(await selected("#angle"), "60");
    await change("[data-version=mixed]");
    assert.equal(await selected("#angle"), "60");
    await change("[data-version=auto]");
    assert.deepEqual(await page.locator("#division b").allTextContents(), ["Auto", "Mixed"]);
    await change("[data-version=stock]");
    assert.deepEqual(await page.locator("#division b").allTextContents(), ["Current", "Auto"]);
    await change("#split");
    await change("[data-version=mixed]");
    await click("#zoom-in");
    await click("#plus-zoom");
    assert.ok(+(await selected("#zoom-level")) > 1.7);
    await shot("zoom");
    await click("#zoom-window [data-close]");
    await click("[data-vote=mixed]");
    await click("#pin");
    await click("#render");
    assert.ok(await visible("#pin-spot"));
    assert.ok((await page.textContent("#stamp")).includes("Pin 50%"));
    await page.fill("#entry", "Check a second angle");
    await click("#note-form button[type=submit]");
    await click("#marks li:last-child .edit");
    await page.fill("#entry", "Edited angle");
    await click("#note-form button[type=submit]");
    assert.equal(await page.textContent("#marks li:last-child div"), "Edited angle");
    await click("#marks li:last-child button");
    await ready();
    assert.ok(await visible("#pin-spot"));
    await shot("pin");
    await click("#marks li:first-child button");
    await ready("detail");
    assert.equal(await page.getAttribute("#detail", "data-source"), "locks/mixed-hime-30-3.webp");
    await click("#inspector [data-close]");
    assert.equal(await visible("#notice"), blocked);
    await change("#go-on");
    assert.equal(await page.textContent("#style-title"), "Wolf Cut");
    await change("[data-view=head]");
    await page.selectOption("#angle", "49");
    await ready();
    await change("[data-tone=inlay]");
    await change("[data-tone=ink]");
    await change("[data-tone=pearl]");
    await change("[data-tone=dusk]");
    await change("[data-tone=studio]");
    await change("[data-view=full]");
    await page.selectOption("#angle", "11");
    await ready();
    await change("[data-version=ref]");
    assert.equal(await selected("#angle"), "56");
    await click("[data-vote=auto]");
    await change("[data-cut=curtain]");
    await change("[data-version=mixed]");
    await change("[data-view=fringe]");
    await page.selectOption("#angle", "71");
    await ready();
    await change("#map");
    await shot("fringe");
    await click("#open-locks");
    await ready("detail");
    await page.selectOption("#zone", "all");
    await ready("detail");
    assert.equal(await page.locator("#lock option").count(), 49);
    await page.selectOption("#lock", "45");
    await ready("detail");
    await click("#inspector [data-close]");
    await click("[data-vote=stock]");
    await change("[data-cut=side]");
    await change("#map");
    if (!shots) {
      await change("[data-view=motion]");
      await page.selectOption("#angle", "jump");
      await ready();
      assert.equal(await selected("#scrub"), "120");
      await change("#next");
      assert.equal(await selected("#scrub"), "121");
      await page.selectOption("#speed", ".5");
      await change("[data-version=auto]");
      await change("#split");
      await shot("film");
      const canPlay = await data(() =>
        document.querySelector("video").canPlayType('video/mp4; codecs="avc1.640028"'),
      );
      if (canPlay || blocked) {
        // Exercise the synchronized frame fallback for range failures on a phone.
        if (blocked)
          await data(() => {
            document.querySelector("video").play = () =>
              Promise.reject(new DOMException("No ranges", "NotSupportedError"));
          });
        await click("#play-film");
        if (blocked) {
          await page.waitForFunction(() => Number(document.querySelector("#scrub").value) > 125);
          assert.ok(await data(() => document.querySelector("video").paused));
        } else {
          await page.waitForFunction(
            () =>
              document.querySelector("video").currentTime > 4.27 && !document.querySelector("video").paused,
          );
        }
        await click("#play-film");
        await ready();
        assert.ok(+(await selected("#scrub")) > 124);
      }
      await change("#split");
      await page.selectOption("#angle", "kick");
      await ready();
      await click("#add-remark");
      await page.fill("#entry", "In motion");
      await click("#note-form button[type=submit]");
    }
    await click("[data-vote=revise]");
    assert.equal(await page.textContent("#count"), "4/4");
    await click("#go-on");
    await shot("review");
    const contents = await selected("#plain");
    assert.ok(
      contents.includes("Edited angle") &&
        contents.includes("Forehead 4") &&
        contents.includes("4/4") &&
        contents.includes("Curve <check> · かみ"),
    );
    if (!shots) assert.ok(contents.includes("Kick · 1 / 35"));
    const saved = page.waitForEvent("download");
    await click("#download");
    const file = await saved;
    const result = JSON.parse(readFileSync(await file.path()));
    assert.equal(result.revision, "whole-10");
    assert.deepEqual(
      result.styles.map((t) => t.pick),
      ["mixed", "auto", "stock", "revise"],
    );
    assert.equal(result.styles[0].notes[0].location.solo.id, "30");
    assert.equal(result.styles[0].notes[1].location.pin.layer, "mixed");
    assert.ok(Math.abs(result.styles[0].notes[1].location.pin.y - 0.5) < 0.01);
    await click("#review [data-close]");
    if (!blocked) {
      await page.reload();
      await ready();
      assert.equal(await page.textContent("#count"), "4/4");
      assert.equal(await page.locator("#marks li").count(), 2);
    }
    await page.goto(url + "?cut=curtain&view=fringe&map=1");
    await ready();
    assert.equal(await selected("#angle"), "71");
    assert.equal(await visible("#legend"), true);
    await page.goto(url + "?cut=wolf&group=fringe&lock=40");
    await ready("detail");
    assert.equal(await page.getAttribute("#detail", "data-source"), "locks/mixed-wolf-40-2.webp");
    assert.equal(issues.length, 0, issues.join("\n"));
    console.log(tag, "views OK");
  } catch (e) {
    await shot("failure");
    console.error(tag, issues.join("\n"));
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const [type, settings] of [
    [
      webkit,
      [
        ["phone", 390, 844],
        ["mini", 320, 640, true],
      ],
    ],
    [chromium, [["wide", 1440, 900]]],
  ]) {
    const b = await type.launch(type === chromium ? { channel: "chrome" } : {});
    try {
      for (const args of settings) await check(b, ...args);
    } finally {
      await b.close();
    }
  }
} finally {
  await server?.close();
}
