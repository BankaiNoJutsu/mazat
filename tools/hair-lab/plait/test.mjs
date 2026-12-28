// Check the small review from disk, a local preview and the optional
// preview URL. Chrome exercises an unavailable notes store, WebKit touch.
import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { folder } from "../render.mjs";
const root = resolve(folder, "crown"),
  remote = process.argv.find((s) => s.startsWith("https://"));
const host = remote
  ? null
  : await preview({
      root,
      configFile: false,
      publicDir: false,
      logLevel: "error",
      build: { outDir: root },
      preview: { host: "127.0.0.1", port: 47531, open: false },
    });
async function check(browser, width, height, blocked = false) {
  const touch = width < 900;
  const tag = browser.browserType().name() + "-" + width;
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    acceptDownloads: true,
  });
  const url =
    remote ?? (touch ? host.resolvedUrls.local[0] : pathToFileURL(resolve(root, "index.html")).href);
  const errors = [];
  p.setDefaultTimeout(12000);
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  if (blocked)
    await p.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get: () => {
          throw Error("Unavailable");
        },
      }),
    );
  const ready = () => p.waitForFunction(() => document.querySelector("#viewer")?.dataset.load === "ready");
  const tap = async (s) => {
    if (touch) await p.tap(s);
    else await p.click(s);
    await ready();
  };
  const big = async (pattern) => {
    assert.match(await p.getAttribute("#large-image img", "src"), pattern);
    await p.locator("#large-image img").evaluate((im) => im.decode());
  };
  const fit = async () =>
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          ["#bar", "#switcher", "#lock-bar", "#pick"].every((id) => {
            const el = document.querySelector(id);
            return el.scrollWidth <= el.clientWidth + 1;
          }),
      ),
      tag + " clipped controls",
    );
  await p.goto(url);
  await ready();
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: resolve(folder, "crown-" + tag + ".png") });
  assert.ok(p.url().endsWith("#tails/crest/inlay/close/4"), p.url());
  assert.equal(await p.locator(".frame:visible").count(), touch ? 1 : 4);
  assert.equal(await p.isVisible("#saved.warn"), blocked);
  assert.equal(await p.isVisible("[data-zoom=film]"), false);
  assert.equal(await p.isVisible("#cuts"), false);
  await fit();
  if (touch) {
    const cell = p.locator(".frame:visible");
    const rc = await cell.boundingBox();
    await p.mouse.move(rc.x + rc.width * 0.5, rc.y + rc.height * 0.5);
    await p.mouse.down();
    await p.waitForSelector(".frame[data-kind=ridge]:visible", { timeout: 2000 });
    await p.mouse.up();
    await p.waitForSelector(".frame[data-kind=crest]:visible", { timeout: 2000 });
  } else {
    await tap("#refToggle");
    assert.equal(await p.locator(".frame:visible").count(), 3);
    await tap("#refToggle");
  }
  await tap("#detail");
  await big(/tails-crest-join-0\.webp$/);
  await tap("#turn-piece");
  await tap("#isolate [data-key=piece]");
  await big(/crest-piece-1\.webp$/);
  await tap("#choose [data-key=ridge]");
  await big(/ridge-piece-1\.webp$/);
  await tap("#isolate [data-key=context]");
  await big(/ridge-context-1\.webp$/);
  if (touch) {
    await p.setViewportSize({ width: 320, height });
    await fit();
    await p.setViewportSize({ width, height });
  }
  await tap("#enlarge [data-close]");
  await tap("#pick [data-key=crest]");
  await tap(".frame[data-kind=crest]");
  await big(/crest-tails-inlay-63\.webp$/);
  await tap("#mark-spot");
  await tap("#large-image");
  assert.match(await p.textContent("#position"), /Mark/);
  await p.fill("#comment", "Check this overlap");
  await tap("#prev");
  assert.equal(await p.inputValue("#angle"), "6");
  await p.selectOption("#dye", "honey");
  await ready();
  assert.match(await p.getAttribute("#return", "href"), /#tails\/joined\/honey\/close\/6$/);
  await tap("[data-zoom=full]");
  if (touch) await tap("#switcher [data-key=ref]");
  await tap(".frame[data-kind=ref]");
  await big(/tails-6\.webp$/);
  await tap("#enlarge [data-close]");
  await p.fill("#comment", "Reference angle");
  if (!blocked) {
    await p.reload();
    await ready();
  }
  await tap("#notes");
  assert.equal(await p.locator("#list button").count(), 2);
  assert.match(await p.textContent("#list"), /Tucked/);
  if (!touch) {
    const pending = p.waitForEvent("download");
    await tap("#save");
    const download = await pending;
    const data = JSON.parse(readFileSync(await download.path(), "utf8"));
    assert.equal(data.study, "crown-08");
    assert.ok(data.styles[0].notes[0].spot);
    assert.equal(data.styles[0].pick, "Tucked");
    await download.saveAs(resolve(folder, "plait/example.json"));
  }
  await tap("#list button:first-of-type");
  await big(/crest-tails-inlay-63\.webp$/);
  assert.ok(await p.isVisible("#pin"));
  await tap("#enlarge [data-close]");
  for (const w of touch ? [320, 375, 390, 430, 820] : [920, 1024, 1440, 1990]) {
    await p.setViewportSize({ width: w, height });
    await fit();
  }
  assert.deepEqual(errors, []);
  console.log(tag, new URL(url).protocol, "Crown, note, locator and angle checks passed");
  await p.close();
}
try {
  const chrome = await chromium.launch({ channel: "chrome" });
  try {
    await check(chrome, 1440, 919);
    await check(chrome, 390, 844, true);
  } finally {
    await chrome.close();
  }
  if (process.argv.includes("--webkit")) {
    const safari = await webkit.launch();
    try {
      await check(safari, 390, 844);
    } finally {
      await safari.close();
    }
  }
} finally {
  await host?.close();
}
