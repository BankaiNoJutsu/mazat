import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import { folder } from "../render.mjs";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { study, code, planes, cel, layer, joined, samples, labels } from "./round.mjs";
const gallery = resolve(folder, study),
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
  if (layer && mobile) {
    const target = p.locator(".frame:visible");
    await target.scrollIntoViewIfNeeded();
    const rc = await target.boundingBox(),
      x = rc.x + rc.width / 2,
      y = rc.y + rc.height / 2;
    const original = p.url();
    const cdp = iphone ? null : await p.context().newCDPSession(p);
    const touch = (type, offset = 0) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + offset, y, id: 1 }],
      });
    if (cdp) await touch("touchStart");
    else {
      await p.mouse.move(x, y);
      await p.mouse.down();
    }
    await p.waitForSelector(".frame[data-kind=" + samples[1] + "]:visible", { timeout: 1800 });
    assert.equal(await p.inputValue("#note-for"), samples[2]);
    assert.equal(p.url(), original);
    if (cdp) await touch("touchEnd");
    else await p.mouse.up();
    await p.waitForSelector(".frame[data-kind=" + samples[2] + "]:visible", { timeout: 2000 });
    assert.equal(await p.isVisible("#enlarge"), false);
    assert.equal(p.url(), original);
    if (cdp) {
      await touch("touchStart");
      // Move through intermediate points and release at rest. A one-event
      // fling can consume the following tap to stop scrolling in Chromium.
      for (const dx of [-10, -28, -51, -68, -73]) {
        await p.waitForTimeout(27);
        await touch("touchMove", dx);
      }
      await p.waitForTimeout(90);
      await touch("touchEnd");
      await busy();
      assert.equal(await p.inputValue("#angle"), "1");
      await act("#prev");
      assert.equal(await p.inputValue("#angle"), "0");
      await cdp.detach();
    }
  }
  if (planes) {
    assert.equal(await p.inputValue("#note-for"), samples[2]);
    await hit("#detail");
    assert.equal(await p.locator("#choose button:visible").count(), 2);
    if (cel) {
      const expected = "lock-curve-" + samples[2] + "-join-0.webp";
      assert.ok((await p.getAttribute("#large-image img", "src")).endsWith(expected));
      await p.locator("#large-image img").evaluate((im) => im.decode());
      const fits = () => p.locator("#lock-bar").evaluate((b) => b.scrollWidth <= b.clientWidth + 1);
      assert.ok(await fits(), "Clipped lock controls");
      if (mobile) {
        await p.setViewportSize({ width: 320, height: h });
        assert.ok(await fits(), "Clipped controls on a small phone");
        await p.setViewportSize({ width: w, height: h });
      }
      await hit("#isolate [data-key=piece]");
      await p.locator("#large-image img").evaluate((im) => im.decode());
      await hit("#isolate [data-key=join]");
    }
    await hit("#turn-piece");
    await hit("#isolate [data-key=context]");
    await hit("#choose [data-key=" + samples[1] + "]");
    assert.ok(
      (await p.getAttribute("#large-image img", "src")).endsWith(
        "lock-curve-" + samples[1] + "-context-1.webp",
      ),
    );
    await hit("#enlarge [data-close]");
    await hit(".frame[data-kind=" + samples[2] + "]");
    await p.locator("#large-image img").evaluate((im) => im.decode());
    await hit("#mark-spot");
    await hit("#large-image");
    assert.equal(await p.isVisible("#enlarge"), false);
    assert.match(await p.textContent("#position"), /Marked/);
    await hit(".frame[data-kind=" + samples[2] + "]");
    assert.ok(await p.isVisible("#pin"));
    await hit("#mark-spot");
    assert.ok(!(await p.isVisible("#pin")));
    await hit("#enlarge [data-close]");
  }
  await act("[data-cut=shag]");
  await act("#next");
  await p.selectOption("#dye", "dusk");
  await busy();
  if (mobile) await hit("#switcher [data-key=" + samples[2] + "]");
  else {
    await hit("#refToggle");
    assert.equal(await p.locator(".frame:visible").count(), 3);
    await hit("#refToggle");
  }
  await hit(".frame[data-kind=" + samples[2] + "]");
  await hit("#large-image");
  assert.equal(await p.getAttribute("#large-image", "data-zoomed"), "true");
  await hit("#choose [data-key=ref]");
  assert.match(await p.getAttribute("#large-image img", "src"), /shag-c1.webp$/);
  await hit("#enlarge [data-close]");
  await act("[data-zoom=full]");
  await p.selectOption("#angle", "5");
  await busy();
  assert.match(await p.getAttribute(".frame[data-kind=ref] img", "src"), /shag-5.webp$/);
  await hit("#pick [data-key=" + samples[1] + "]");
  const description = "Which lock? <b>Check crown</b>";
  await p.fill("#comment", description);
  if (planes) {
    await hit(".frame[data-kind=" + samples[1] + "]");
    await p.locator("#large-image img").evaluate((im) => im.decode());
    await hit("#mark-spot");
    await hit("#large-image");
  }
  await act("[data-cut=layers]");
  assert.equal(await p.inputValue("#comment"), "");
  await hit("#pick [data-key=" + samples[2] + "]");
  await act("[data-cut=tails]");
  await p.selectOption("#dye", "pearl");
  await busy();
  await hit("#pick [data-key=" + samples[0] + "]");
  await act("[data-cut=curve]");
  await hit("#pick [data-key=" + samples[2] + "]");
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
    if (mobile) await hit("#switcher [data-key=" + samples[1] + "]");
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
    assert.equal(await p.inputValue("#note-for"), samples[1]);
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
    assert.equal(data.study, code);
    assert.equal(data.styles[1].notes[0].text, description);
    if (planes) assert.ok(Math.abs(data.styles[1].notes[0].spot.x - 0.5) < 0.01);
    assert.equal(data.styles[1].pick, labels[1]);
    assert.equal(data.styles[2].pick, labels[2]);
    assert.equal(data.styles[3].pick, labels[0]);
    if (mp4) assert.equal(data.styles[0].notes[0].frame, 51);
  }
  await hit("#list section:nth-child(2) button");
  await busy();
  if (planes) {
    assert.ok(await p.isVisible("#pin"));
    await hit("#enlarge [data-close]");
  }
  assert.equal(await p.inputValue("#comment"), description);
  assert.equal(await p.inputValue("#note-for"), samples[1]);
  assert.ok(p.url().endsWith("#shag/" + samples[1] + "/dusk/full/5"));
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
    if (joined) {
      const atFrame = async (n) => {
        await p.waitForFunction((frame) => {
          const v = document.querySelector("video");
          return v.paused && !v.seeking && Math.floor(v.currentTime * 30) === frame;
        }, n);
        await p.waitForFunction((frame) => {
          const still = document.querySelector("#freeze");
          const cut = document.querySelector('#cuts [aria-pressed="true"]').dataset.cut;
          return Boolean(
            still?.src.endsWith("/" + cut + "-" + frame + ".webp") &&
              still.naturalWidth === 1920 &&
              still.naturalHeight === 720,
          );
        }, n);
        assert.equal(await p.inputValue("#timeline"), String(n));
        assert.match(p.url(), new RegExp("/" + n + "$"));
      };
      assert.equal(await p.getAttribute("#timeline", "max"), "235");
      assert.equal(await p.inputValue("#speed"), "0.5");
      await p.selectOption("#speed", "0.25");
      for (const [move, n] of [
        ["turn", 83],
        ["jump", 155],
        ["kick", 207],
        ["punch", 223],
      ]) {
        await hit("#chapters [data-key=" + move + "]");
        await atFrame(n);
        assert.equal(await p.getAttribute("#chapters [data-key=" + move + "]", "aria-pressed"), "true");
      }
      await hit("#rewind");
      await atFrame(222);
      await hit("#advance");
      await atFrame(223);
      await hit("#movie-zoom [data-key=" + (mobile ? "active" : "layer") + "]");
      await p.waitForSelector("#large-image canvas:visible");
      if (!origin.startsWith("file:")) {
        const sample = async () =>
          p.evaluate(() => {
            const c = document.querySelector("#large-image canvas"),
              ctx = c.getContext("2d");
            const bytes = ctx.getImageData(0, 0, c.width, c.height).data;
            let lo = 255,
              hi = 0;
            for (let i = 0; i < bytes.length; i += 164) {
              lo = Math.min(bytes[i], lo);
              hi = Math.max(bytes[i], hi);
            }
            return hi - lo;
          });
        assert.ok((await sample()) > 70, "Empty freeze frame");
      }
      if (!web)
        await p.screenshot({ path: resolve(folder, study + "-mark-" + (iphone ? "safari" : w) + ".png") });
      assert.ok(!(await p.isVisible("#choose [data-key=ref]")));
      await hit("#choose [data-key=joined]");
      await hit("#mark-spot");
      await hit("#large-image");
      assert.equal(await p.inputValue("#note-for"), "joined");
      await p.fill("#comment", "Check the lining");
      assert.match(await p.textContent("#position"), /Punch · Frame 8/);
      if (!blocked) {
        await p.reload();
        await busy();
        await atFrame(223);
        assert.equal(await p.inputValue("#comment"), "Check the lining");
      }
      await hit("#notes");
      const jumpTo = p.locator("#list button").filter({ hasText: "Check the lining" });
      assert.match(await jumpTo.innerText(), /Mark F223 0\.50/);
      await jumpTo.click();
      await busy();
      await atFrame(223);
      await p.waitForSelector("#pin:visible");
      assert.ok(await p.isVisible("#large-image canvas"));
      await hit("#enlarge [data-close]");
      for (const [cut, n] of [
        ["shag", 210],
        ["layers", 185],
        ["tails", 197],
      ]) {
        await act("[data-cut=" + cut + "]");
        await hit("#chapters [data-key=kick]");
        await atFrame(n);
        assert.equal(await p.inputValue("#comment"), "");
      }
      await hit("#notes");
      await p.locator("#list button").filter({ hasText: "Check the lining" }).click();
      await busy();
      await atFrame(223);
      await p.waitForSelector("#pin:visible");
      await hit("#enlarge [data-close]");
      await hit("#chapters [data-key=jump]");
      await atFrame(155);
      for (const width of mobile ? [320, 375, 390] : [920, 1330]) {
        await p.setViewportSize({ width, height: h });
        await noOverflow();
      }
      if (!web)
        await p.screenshot({ path: resolve(folder, study + "-gallery-" + (iphone ? "safari" : w) + ".png") });
    }
  }
  await act("[data-zoom=close]");
  await p.selectOption("#dye", "studio");
  await busy();
  assert.ok(
    await p.locator("#dot").evaluate((e) => getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)"),
  );
  if (planes && mobile) {
    // A touch on an enlarged image must never also tap the switcher
    // underneath it. Preserve the target together with the actual note.
    await p.selectOption("#dye", "inlay");
    await busy();
    for (const [cut, look, view, x, y] of [
      ["curve", samples[2], 0, 0.25, 0.602],
      ["shag", samples[1], 1, 0.56, 0.327],
      ["layers", samples[2], 4, 0.43, 0.279],
      ["tails", samples[2], 2, 0.422, 0.587],
    ]) {
      await act("[data-cut=" + cut + "]");
      await hit("#switcher [data-key=" + look + "]");
      await p.selectOption("#angle", String(view));
      await busy();
      await hit(".frame[data-kind=" + look + "]");
      await p.locator("#large-image img").evaluate((im) => im.decode());
      await hit("#mark-spot");
      const r = await p.locator("#large-image").boundingBox();
      await p.touchscreen.tap(r.x + r.width * x, r.y + r.height * y);
      await p.fill("#comment", "Inspect " + cut);
      assert.equal(await p.inputValue("#note-for"), look);
    }
    await hit("#notes");
    for (const cut of ["curve", "shag", "layers", "tails"]) {
      const msg = p.locator("#list button").filter({ hasText: "Inspect " + cut });
      assert.equal(await msg.count(), 1);
      assert.match(await msg.innerText(), /Mark [56]\d/);
    }
    await hit("#report [data-close]");
  }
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
