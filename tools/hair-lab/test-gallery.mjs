// Exercise the offline gallery as well as a static origin for mobile use.
import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { folder } from "./render.mjs";
import { catalog, cuts, stem } from "./cases.mjs";

const gallery = resolve(folder, "gallery");
const web = process.argv.find((s) => s.startsWith("https://"));
const server = web
  ? null
  : await preview({
      root: gallery,
      configFile: false,
      publicDir: false,
      logLevel: "error",
      build: { outDir: gallery },
      preview: { host: "127.0.0.1", port: 47606, open: false },
    });
const remote = web || server.resolvedUrls.local[0];
const offline = pathToFileURL(resolve(gallery, "index.html")).href;
const errors = [];
async function checks(browser, { mobile = false, webkitEngine = false, blocked = false } = {}) {
  const opts = mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
    : { viewport: { width: 1366, height: 768 } };
  const p = await browser.newPage({ ...opts, acceptDownloads: true });
  p.setDefaultTimeout(web ? 27000 : 7000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (res) => {
    if (res.status() >= 400) errors.push(res.status() + " " + res.url());
  });
  if (blocked)
    await p.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("Blocked storage");
        },
      }),
    );
  const target = mobile || web ? remote : offline;
  const click = (selector) => (mobile ? p.tap(selector) : p.click(selector));
  const choose = (type, k) => click("button[data-" + type + '="' + k + '"]');
  const checkPair = async (key, tone, n, alt = catalog[key].source) => {
    const want = ["stock-" + alt + "-" + tone, stem(key, true, tone)].map((v) => v + "-" + n + ".webp");
    await p.waitForFunction(
      (names) =>
        [...document.querySelectorAll("#frames img")].length === 2 &&
        [...document.querySelectorAll("#frames img")].every(
          (v, i) => v.complete && v.naturalWidth === 800 && v.src.endsWith("/" + names[i]),
        ),
      want,
    );
  };
  const noOverflow = async () =>
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Page overflow");
  const setTime = async (t) => {
    await p.locator("#scrub").evaluate((el, value) => {
      el.value = value;
      el.dispatchEvent(new Event("input"));
    }, t);
    await p.waitForFunction(
      (t) =>
        [...document.querySelectorAll("video")].every(
          (v) => !v.seeking && v.paused && Math.abs(v.currentTime - t) < 0.04,
        ),
      t,
    );
  };
  await p.goto(target);
  await checkPair("waves", "honey", 2);
  await p.evaluate(() => document.fonts.ready);
  await noOverflow();
  assert.ok(
    await p.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((n) => n.id);
      return new Set(ids).size === ids.length;
    }),
    "Duplicate gallery IDs",
  );
  if (mobile) {
    await click("#enlarge");
    assert.equal(await p.getAttribute("#work", "data-layout"), "study");
    await click("#spotbar [data-angle='50']");
    await checkPair("waves", "honey", 50);
    await click("#enlarge");
    assert.equal(await p.getAttribute("#work", "data-layout"), "both");
    await p.setViewportSize({ width: 320, height: 660 });
    await noOverflow();
    await p.setViewportSize(opts.viewport);
  } else {
    assert.ok(
      await p.evaluate(() => document.querySelector("#next").getBoundingClientRect().bottom < innerHeight),
      "Turn controls cropped",
    );
    const box = await p.locator("#study").boundingBox();
    const x = box.x + box.width * 0.6,
      y = box.y + box.height * 0.45;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x - 100, y, { steps: 7 });
    await p.mouse.up();
    await checkPair("waves", "honey", 5);
    await p.keyboard.press("ArrowLeft");
    await checkPair("waves", "honey", 4);
    await choose("mode", "stock");
    const b = await p.locator("#hold").boundingBox();
    await p.mouse.move(b.x + b.width * 0.5, b.y + 14);
    await p.mouse.down();
    assert.equal(await p.getAttribute("#work", "data-layout"), "study");
    await p.mouse.up();
    assert.equal(await p.getAttribute("#work", "data-layout"), "stock");
    await choose("mode", "both");
  }
  await click("#angles [data-angle='12']");
  await choose("size", "close");
  await choose("color", "pearl");
  await checkPair("waves", "pearl", 36);
  await choose("vote", "Keep");
  await p.fill("#note", "Clean transition");
  await choose("cut", "pony");
  await checkPair("pony", "pearl", 36);
  await choose("color", "ink");
  await click("#angles [data-angle='49']");
  await checkPair("pony", "ink", 49);
  await p.fill("#note", "Review part");
  await choose("cut", "braid");
  await checkPair("braid", "ink", 49);
  await choose("color", "dusk");
  await p.selectOption("#source", "pony");
  await checkPair("braid", "dusk", 49, "pony");
  await choose("vote", "Revise");
  await p.fill("#note", "Try a higher tie");
  await click(mobile ? "#variant" : "#about");
  for (const k of cuts) {
    await choose("example", k);
    await p.waitForFunction(() =>
      [...document.querySelectorAll("#method img")].every((el) => el.complete && el.naturalWidth),
    );
    assert.equal(await p.textContent("#testname"), catalog[k].title);
  }
  await click("#method [data-close]");
  const h264 = await p.evaluate(() =>
    document.createElement("video").canPlayType('video/mp4; codecs="avc1.42E01E"'),
  );
  if (h264) {
    await choose("size", "film");
    await p.waitForFunction(() =>
      [...document.querySelectorAll("video")].every((v) => v.readyState >= 2 && v.currentTime > 0.08),
    );
    await click("#rate");
    assert.ok(
      await p.evaluate(() => [...document.querySelectorAll("video")].every((v) => v.playbackRate === 0.5)),
    );
    await setTime(2.8);
    await p.fill("#note", "Two point eight");
    await setTime(5.2);
    await p.fill("#note", "Five point two");
    await choose("size", "full");
    await click("#bookmarks button:nth-child(2)");
    await p.waitForFunction(() =>
      [...document.querySelectorAll("video")].every(
        (v) => !v.seeking && v.paused && Math.abs(v.currentTime - 2.8) < 0.04,
      ),
    );
    assert.equal(await p.inputValue("#note"), "Two point eight");
  }
  await choose("size", "full");
  await choose("cut", "bun");
  await checkPair("bun", "dusk", 12);
  await choose("vote", "Prefer current");
  assert.equal(await p.textContent("#counter"), "3 / 4");
  await noOverflow();
  if (!blocked) {
    await p.reload();
    await checkPair("bun", "dusk", 12);
    assert.equal(await p.textContent("#counter"), "3 / 4");
  } else assert.match(await p.textContent("#savehint"), /Unsaved/);
  await click("#advance");
  const summary = await p.inputValue("#summary");
  for (const str of [
    "Clean transition",
    "Unreviewed · Low Pony",
    "Review part",
    "Try a higher tie",
    "Prefer current · Coiled Bun",
  ])
    assert.ok(summary.includes(str), str);
  {
    const done = p.waitForEvent("download");
    await click("#save");
    const file = await done;
    const chunks = [];
    for await (const chunk of await file.createReadStream()) chunks.push(chunk);
    const data = JSON.parse(Buffer.concat(chunks));
    assert.equal(data.styles.length, 4);
    const braid = data.styles.find((r) => r.key === "braid");
    assert.equal(braid.notes[0].origin, "pony");
    assert.equal(braid.notes[0].tone, "dusk");
    assert.equal(braid.notes.length, h264 ? 3 : 1);
    if (h264) assert.equal(braid.notes[2].time, 5.2);
    assert.equal(data.styles[1].notes[0].text, "Review part");
  }
  console.log(
    webkitEngine ? "WebKit" : "Chrome",
    mobile ? "phone" : "desktop",
    blocked ? "storage unavailable" : "persistent notes",
    new URL(target).protocol,
    "OK",
  );
  await p.close();
}
try {
  const chrome = await chromium.launch({ channel: process.env.MAZAT_BROWSER || "chrome", headless: true });
  try {
    await checks(chrome);
    await checks(chrome, { mobile: true, blocked: true });
  } finally {
    await chrome.close();
  }
  if (process.argv.includes("--webkit")) {
    const w = await webkit.launch({ headless: true });
    try {
      await checks(w, { mobile: true, webkitEngine: true });
    } finally {
      await w.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await server?.close();
}
