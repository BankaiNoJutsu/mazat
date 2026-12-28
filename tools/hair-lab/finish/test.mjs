import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import { folder } from "../render.mjs";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const gallery = resolve(folder, "finish"),
  web = process.argv.find((s) => s.startsWith("https://"));
const server = web
  ? null
  : await preview({
      root: gallery,
      configFile: false,
      publicDir: false,
      logLevel: "error",
      build: { outDir: gallery },
      preview: { host: "127.0.0.1", port: 47410, open: false },
    });
const url = web || server.resolvedUrls.local[0];
async function test(browser, { w, h, blocked = false, iphone = false }) {
  const mobile = w < 900;
  const origin = !mobile && !web ? pathToFileURL(resolve(gallery, "index.html")).href : url;
  const p = await browser.newPage({
    viewport: { width: w, height: h },
    isMobile: mobile,
    hasTouch: mobile,
    acceptDownloads: true,
  });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  if (blocked)
    await p.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get: () => {
          throw Error("No storage");
        },
      });
    });
  const hit = async (s) => (mobile ? p.tap(s) : p.click(s));
  const busy = async () =>
    await p.waitForFunction(
      () =>
        document.querySelector("#viewer")?.dataset.load === "ready" &&
        document.getElementById("retry").hidden,
    );
  const act = async (s) => {
    await hit(s);
    await busy();
  };
  const noOverflow = async () =>
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Overflow " + w);
  await p.goto(origin);
  await busy();
  await noOverflow();
  assert.equal(await p.locator(".frame:visible").count(), mobile ? 1 : 4);
  assert.equal(await p.locator("#comment").inputValue(), "");
  assert.equal(await p.isVisible("#saved.warn"), blocked);
  await act("[data-cut=shag]");
  await act("#next");
  await p.selectOption("#dye", "dusk");
  await busy();
  if (mobile) await hit("#switcher [data-key=satin]");
  else {
    await hit("#refToggle");
    assert.equal(await p.locator(".frame:visible").count(), 3);
    await hit("#refToggle");
  }
  await hit(".frame[data-kind=satin]");
  await hit("#large-image");
  assert.equal(await p.getAttribute("#large-image", "data-zoomed"), "true");
  await hit("#choose [data-key=ref]");
  assert.match(await p.getAttribute("#large-image img", "src"), /shag-c1.webp$/);
  await hit("#enlarge [data-close]");
  await act("[data-zoom=full]");
  await p.selectOption("#angle", "5");
  await busy();
  assert.match(await p.getAttribute(".frame[data-kind=ref] img", "src"), /shag-5.webp$/);
  await hit("#pick [data-key=matte]");
  const description = "Which lock? <b>Check crown</b>";
  await p.fill("#comment", description);
  await act("[data-cut=layers]");
  assert.equal(await p.inputValue("#comment"), "");
  await hit("#pick [data-key=satin]");
  await act("[data-cut=tails]");
  await p.selectOption("#dye", "pearl");
  await busy();
  await hit("#pick [data-key=study]");
  await act("[data-cut=curve]");
  await hit("#pick [data-key=satin]");
  assert.equal(await p.textContent("#count"), "4/4");
  const mp4 = await p.evaluate(() =>
    document.querySelector("video").canPlayType('video/mp4; codecs="avc1.640029"'),
  );
  if (mp4) {
    await hit("[data-zoom=film]");
    await p.waitForFunction(() => document.querySelector("video").currentTime > 0.11);
    await hit("#run");
    await p.evaluate(() => {
      const r = document.querySelector("#timeline");
      r.value = 51;
      r.dispatchEvent(new Event("input"));
    });
    await p.waitForFunction(() => {
      const v = document.querySelector("video");
      return !v.seeking && Math.floor(v.currentTime * 30) === 51;
    });
    if (!iphone && !origin.startsWith("file:")) assert.match(await p.getAttribute("video", "src"), /^blob:/);
    const time = () => p.evaluate(() => document.querySelector("video").currentTime);
    const a = await time();
    if (mobile) await hit("#switcher [data-key=matte]");
    else await p.keyboard.press("2");
    assert.equal(await time(), a);
    assert.equal(await p.getAttribute("#movie-mask", "style").then((s) => s.includes("-33.33")), true);
    const size = await p.evaluate(() => {
      const v = document.querySelector("video");
      const screen = document.querySelector("#movie");
      return [v.videoWidth, v.videoHeight, v.clientWidth, v.clientHeight, screen.clientWidth];
    }); // On Windows WebKit can decode to the displayed resolution.
    assert.ok(Math.abs(size[0] / size[1] - 8 / 3) < 0.012);
    assert.equal(size[2], size[4] * (mobile ? 3 : 1));
    assert.ok(Math.abs(size[2] / size[3] - 8 / 3) < 0.012);
    if (!iphone) assert.deepEqual(size.slice(0, 2), [1920, 720]);
    assert.equal(await p.inputValue("#note-for"), "matte");
    await p.fill("#comment", "At the turn");
  }
  await hit("#notes");
  assert.equal(await p.locator("#list b").count(), 0);
  assert.equal(await p.locator("#list section").count(), 4);
  if (!iphone) {
    const saving = p.waitForEvent("download");
    await hit("#save");
    const download = await saving;
    const data = JSON.parse(readFileSync(await download.path(), "utf8"));
    assert.equal(data.study, "finish-03");
    assert.equal(data.styles[1].notes[0].text, description);
    assert.equal(data.styles[1].pick, "Matte");
    assert.equal(data.styles[2].pick, "Satin");
    assert.equal(data.styles[3].pick, "Lab 03");
    if (mp4) assert.equal(data.styles[0].notes[0].frame, 51);
  }
  await hit("#list section:nth-child(2) button");
  await busy();
  assert.equal(await p.inputValue("#comment"), description);
  assert.equal(await p.inputValue("#note-for"), "matte");
  assert.ok(p.url().endsWith("#shag/matte/dusk/full/5"));
  if (!blocked) {
    await p.reload();
    await busy();
    assert.equal(await p.inputValue("#comment"), description);
    assert.equal(await p.textContent("#count"), "4/4");
  }
  if (mp4) {
    await hit("#notes");
    await hit("#list section:first-child button");
    await busy();
    await p.waitForFunction(
      () => !document.querySelector("video").seeking && document.querySelector("video").readyState > 1,
    );
    await p.waitForFunction(
      () =>
        Math.floor(document.querySelector("video").currentTime * 30) === 51 &&
        !document.querySelector("video").seeking,
    );
    assert.equal(await p.inputValue("#comment"), "At the turn");
    assert.equal(await p.inputValue("#timeline"), "51");
  }
  await act("[data-zoom=close]");
  await p.selectOption("#dye", "studio");
  await busy();
  assert.ok(
    await p.locator("#dot").evaluate((e) => getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)"),
  );
  for (const width of mobile ? [320, 375, 390, 430, 820] : [920, 990, 1080, 1440, 2000]) {
    await p.setViewportSize({ width, height: h });
    await noOverflow();
  }
  assert.deepEqual(errors, []);
  console.log(
    iphone ? "WebKit" : "Chrome",
    mobile ? "phone" : "desktop",
    blocked ? "storage blocked" : "storage available",
    mp4 ? "movie and bookmarks OK" : "no H264",
    new URL(origin).protocol,
  );
  await p.close();
}
try {
  const a = await chromium.launch({ channel: "chrome", headless: true });
  try {
    await test(a, { w: 1330, h: 850 });
    await test(a, { w: 390, h: 844, blocked: true });
  } finally {
    await a.close();
  }
  if (process.argv.includes("--webkit")) {
    const b = await webkit.launch({ headless: true });
    try {
      await test(b, { w: 390, h: 844, iphone: true });
    } finally {
      await b.close();
    }
  }
} finally {
  await server?.close();
}
