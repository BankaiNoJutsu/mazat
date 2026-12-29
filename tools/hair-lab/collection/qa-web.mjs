// Test the published static bundle with the same touch targets at iPhone
// widths. Also exercise Chromium's H.264 pipeline and the desktop layout.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { resolve, sep, extname } from "node:path";
import { statSync, createReadStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, webkit } from "playwright-core";
import { folder } from "../render.mjs";
const site = resolve(folder, "site"),
  logs = resolve(folder, "proof");
mkdirSync(logs, { recursive: true });
const server = createServer((req, res) => {
  const u = new URL(req.url, "http://localhost/");
  const path = resolve(site, u.pathname === "/" ? "index.html" : u.pathname.slice(1));
  const stat = statSync(path, { throwIfNoEntry: false });
  if (!path.startsWith(site + sep) || !stat?.isFile()) {
    res.writeHead(404).end();
    return;
  }
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? Number(range[1]) : 0,
    end = Math.min(stat.size - 1, range?.[2] ? Number(range[2]) : stat.size - 1);
  const type =
    {
      ".html": "text/html",
      ".woff2": "font/woff2",
      ".css": "text/css",
      ".js": "text/javascript",
      ".webp": "image/webp",
      ".mp4": "video/mp4",
      ".svg": "image/svg+xml",
    }[extname(path)] || "application/octet-stream";
  res.writeHead(range ? 206 : 200, {
    "content-length": end - start + 1,
    "accept-ranges": "bytes",
    "content-type": type,
    ...(range ? { "content-range": "bytes " + start + "-" + end + "/" + stat.size } : {}),
  });
  createReadStream(path, { start, end }).pipe(res);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const url = process.env.LAB_REVIEW_URL || "http://127.0.0.1:" + server.address().port + "/";
async function test(engine, width) {
  const kind = engine === webkit ? "webkit" : "chrome",
    desktop = width > 700;
  const browser = await engine.launch({ headless: true, ...(engine === chromium ? { channel: "chrome" } : {}) });
  const page = await browser.newPage({
    viewport: { width, height: desktop ? 980 : 844 },
    isMobile: !desktop,
    hasTouch: !desktop,
    acceptDownloads: true,
  });
  const errors = [];
  page.on("pageerror", (err) => {
    console.log("pageerror", err.message);
    errors.push(err.message);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  // Chrome can delay file downloads while the gallery frames are rendering.
  page.setDefaultTimeout(30000);
  const shot = async (name) =>
    page.screenshot({ path: resolve(logs, "screen-" + kind + width + "-" + name + ".png"), fullPage: true });
  const click = async (s) => (desktop ? page.click(s) : page.tap(s));
  const ready = async () =>
    page.waitForFunction(
      () =>
        document.getElementById("still").naturalWidth > 300 &&
        document.getElementById("before").naturalWidth > 300 &&
        !document.getElementById("retry").offsetWidth,
    );
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await ready();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    await shot("front");
    const k = await page.locator("#title").innerText();
    assert.equal(k, "Long Layers");
    await click("#next");
    await page.waitForFunction(() => document.getElementById("viewLabel").textContent === "Left 15°");
    await click("#versions [data-key=ref]");
    await page.waitForFunction(
      () =>
        document.getElementById("still").src.includes("/ref/") &&
        document.getElementById("still").naturalWidth > 100,
    );
    await click("#versions [data-key=mixed]");
    await ready();
    await click("#modes [data-key=full]");
    await page.selectOption("#angles", "12");
    await ready();
    await click("#split");
    await page.locator("#view.split").waitFor();
    await shot("wipe");
    await click("#split");
    await ready();
    await click("#enlarge");
    await page.waitForFunction(() => document.getElementById("large").naturalWidth > 0);
    await click("#plus");
    await click("#altZoom");
    await click("#zoomSheet .close");
    await click("#locate");
    const rect = await page.locator("#view").boundingBox();
    if (desktop) await page.mouse.click(rect.x + rect.width * 0.51, rect.y + rect.height * 0.32);
    else await page.touchscreen.tap(rect.x + rect.width * 0.51, rect.y + rect.height * 0.32);
    await page.locator("#point").waitFor();
    await click("#openExport");
    assert.match(await page.inputValue("#summary"), /Revise · Long Layers[\s\S]*Back[^\n]*%/);
    await click("#exportSheet .close");
    await page.fill("#note", "Back silhouette");
    await click("#newNote");
    await click("#modes [data-key=detail]");
    await page.fill("#note", "Crown detail");
    await click("#advance");
    await page.locator("#cuts [data-key=shag][aria-pressed=true]").waitFor();
    await click("#mark [data-value=keep]");
    await click("#openExport");
    assert.match(await page.inputValue("#summary"), /Back silhouette[\s\S]*Crown detail[\s\S]*Keep/);
    if (engine === chromium) {
      const [download] = await Promise.all([page.waitForEvent("download"), click("#download")]);
      const items = JSON.parse(readFileSync(await download.path())).reviews;
      assert.equal(items.length, 2);
      assert.ok(items[0].notes[0].view.pin?.x);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await ready();
      await click("#openExport");
      await page.setInputFiles("#upload", await download.path());
      await page.waitForFunction(() => document.getElementById("notice").textContent.startsWith("2 newer"));
    }
    await click("#exportSheet .close");
    await page.reload();
    await ready();
    await click("#cuts [data-key=layers]");
    await page.waitForFunction(() => document.querySelectorAll("#notes .row").length === 2);
    await click("#openBatch");
    await click("#filter [data-key=revise]");
    await page.locator("#batches button").first().waitFor();
    await click("#batchSheet .close");
    await click("#modes [data-key=motion]");
    if (await page.evaluate(() => document.querySelector("video").canPlayType('video/mp4; codecs="avc1.42E01E"'))) {
      await page.waitForFunction(() => document.querySelector("video").readyState >= 2);
      await page.selectOption("#angles", "2");
      await page.waitForFunction(() => document.querySelector("video").currentTime > 4.1);
      await click("#versions [data-key=stock]");
      await page.evaluate(() => document.querySelector("video").pause());
      const t = await page.evaluate(() => document.querySelector("video").currentTime);
      await click("#versions [data-key=mixed]");
      assert.ok(Math.abs(t - (await page.evaluate(() => document.querySelector("video").currentTime))) < 0.075);
    } else console.log(kind, "test host lacks H264 codec");
    await click("#modes [data-key=head]");
    await click("#prevBatch");
    await page.locator("#cuts [data-key=curtain]").waitFor();
    await click("#cuts [data-key=curtain]");
    await ready();
    await page.selectOption("#angles", "12");
    await ready();
    // A gallery refresh must leave feedback tied to the old version.
    // Jump back to that cut, confirm the original pin, then re-approve.
    await page.evaluate(() => {
      const id = "mazat.hair.11.layers";
      const prev = JSON.parse(localStorage.getItem(id));
      // Emulate both a legacy note (no revision of its own) and a modern
      // note created on the same earlier build before refreshing.
      delete prev.notes[0].rev;
      prev.notes[1].rev = "earlier";
      localStorage.setItem(id, JSON.stringify({ ...prev, rev: "earlier" }));
    });
    await page.reload();
    await ready();
    await click("#openBatch");
    await click("#filter [data-key=updated]");
    assert.equal(await page.locator("#batches button").count(), 1);
    await click("#batches button");
    await page.waitForFunction(() => document.getElementById("status").textContent === "Updated");
    assert.equal(await page.locator("#notes .row").count(), 2);
    await click("#notes .row:first-child button:first-child");
    await page.locator("#point").waitFor();
    assert.equal(await page.inputValue("#note"), "Back silhouette");
    await click("#mark [data-value=keep]");
    assert.equal(await page.locator("#status").innerText(), "Keep");
    await click("#openExport");
    assert.match(
      await page.inputValue("#summary"),
      /Keep · Long Layers\nEarlier · Mixed[^\n]*Back silhouette\nEarlier · Mixed[^\n]*Crown detail/,
    );
    await click("#exportSheet .close");

    if (await page.evaluate(() => !!window.REVIEW.lineup.twist3)) {
      await page.goto(url + "#cut=twist3&view=detail&angle=1&tone=ink&show=mixed");
      await page.locator("#variants [data-key=twist3][aria-pressed=true]").waitFor();
      await ready();
      assert.equal(await page.locator("#variants button").count(), 4);
      await click("#mark [data-value=keep]");
      await click("#variants [data-key=twist1]");
      assert.equal(await page.locator("#status").textContent(), "New");
      await click("#variants [data-key=twist3]");
      assert.equal(await page.locator("#status").textContent(), "Keep");
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    const changed = await page.evaluate(() => Object.keys(window.REVIEW.changes || {}));
    if (changed.length) {
      await click("#openChanges");
      assert.equal(await page.locator("#batches .change").count(), changed.length);
      await shot("changes");
      await click("#batches .change");
      const selected = changed[0];
      await page.waitForFunction((k) => new URLSearchParams(location.hash.slice(1)).get("cut") === k, selected);
      await ready();
      assert.equal(await page.locator("#advance").innerText(), "Next change");
      await shot("compare");
      const images = () => page.evaluate(() => ["still", "before"].map((id) => document.getElementById(id).src));
      const [mixed, prior] = await images();
      assert.notEqual(mixed, prior);
      await click("#versions [data-key=prior]");
      await page.waitForFunction((s) => document.getElementById("still").src === s, prior);
      await click("#split");
      await page.waitForFunction((s) => document.getElementById("still").src === s, mixed);
      assert.equal((await images())[1], prior);
      await click("#split");
      await click("#versions [data-key=stock]");
      await page.waitForFunction((s) => !s.includes(document.getElementById("still").src), [mixed, prior]);
      await click("#versions [data-key=mixed]");
      await ready();
      await click("#versions [data-key=prior]");
      await ready();
      await click("#modes [data-key=detail]");
      await page.locator("#versions [data-key=prior][aria-pressed=true]").waitFor();
      await ready();
      await page.reload();
      await ready();
      await page.locator("#versions [data-key=prior][aria-pressed=true]").waitFor();
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
      await click("#mark [data-value=keep]");
      await click("#advance");
      if (changed.length > 1) {
        await page.waitForFunction((k) => new URLSearchParams(location.hash.slice(1)).get("cut") === k, changed[1]);
        await ready();
        await page.locator("#versions [data-key=mixed][aria-pressed=true]").waitFor();
      }
    }
    assert.deepEqual(errors, []);
    console.log(kind, width, "passed");
  } catch (err) {
    await shot("error");
    console.log(page.url(), errors);
    throw err;
  } finally {
    await browser.close();
  }
}
try {
  if (process.argv.includes("--quick")) await test(chromium, 390);
  else {
    await test(webkit, 390);
    await test(chromium, 375);
    await test(chromium, 1420);
  }
} finally {
  server.closeAllConnections();
  server.close();
}
