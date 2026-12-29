// Exercise the offline gallery as well as a static origin for mobile use.
import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { folder } from "./render.mjs";
import { lockStudy, salonStudy, catalog, cuts, stem } from "./cases.mjs";
const [first, second, third, last] = cuts;
const lastRef = lockStudy ? "aria" : "wise";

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
        [...document.querySelectorAll("#stock img,#study img")].length === 2 &&
        [...document.querySelectorAll("#stock img,#study img")].every(
          (v, i) => v.complete && v.naturalWidth === 800 && v.src.endsWith("/" + names[i]),
        ),
      want,
    );
  };
  const noOverflow = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "Page overflow",
    );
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
  if (salonStudy) {
    await checkPair(first, "studio", 59 + catalog[first].plate);
    await noOverflow();
    if (await p.evaluate(() => window.HAIR_STUDY.hasRefs)) {
      assert.equal(await p.getAttribute("#work", "data-layout"), mobile ? "both" : "all");
      if (mobile) await choose("mode", "refs");
      for (const key of cuts) {
        await choose("cut", key);
        await checkPair(key, "studio", 59 + catalog[key].plate);
        await p.waitForFunction(
          (n) =>
            document.querySelector("#plate").textContent.includes(n) &&
            document.querySelector("#muse img").naturalWidth > 0,
          catalog[key].muse,
        );
        assert.equal(await p.locator("#stock").isVisible(), !mobile);
        assert.ok(await p.locator("#muse").isVisible());
      }
      for (const [angle, frame] of [
        [0, 59],
        [6, 61],
        [12, 63],
        [49, 64],
      ]) {
        await click("#angles [data-angle='" + angle + "']");
        await checkPair(last, "studio", frame);
      }
      await choose("mode", "both");
      await click("#angles [data-angle='49']");
      await checkPair(last, "studio", 49);
      await choose("mode", mobile ? "refs" : "all");
      await checkPair(last, "studio", 64);
      await p.waitForFunction(
        (id) => document.querySelector("#muse img").src.endsWith(id + "-c5.webp"),
        lastRef,
      );
      await click("#plate");
      await click("#plate-size button:first-child");
      await click("#plates button:last-child");
      await p.waitForFunction(
        (id) =>
          document.querySelector("#ref-photo").src.endsWith(id + "-6.webp") &&
          [...document.querySelectorAll("#references img")].every((el) => el.complete && el.naturalWidth),
        lastRef,
      );
      await click("#use-plate");
      await checkPair(last, "studio", 58);
      assert.equal(await p.getAttribute("#work", "data-layout"), mobile ? "refs" : "all");
      assert.ok((await p.getAttribute("#muse img", "src")).endsWith("/" + lastRef + "-6.webp"));
      await choose("mode", "both");
      assert.ok(!(await p.locator("#muse").isVisible()));
      await noOverflow();
    }
    await p.goto("about:blank");
    await p.goto(target + "#" + first + "/2/honey/both/full/default");
  }
  await checkPair(first, "honey", 2);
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
    await checkPair(first, "honey", 50);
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
    await checkPair(first, "honey", 5);
    await p.keyboard.press("ArrowLeft");
    await checkPair(first, "honey", 4);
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
  await checkPair(first, "pearl", 36);
  await choose("vote", "Keep");
  await p.fill("#note", "Clean transition");
  await choose("cut", second);
  await checkPair(second, "pearl", 36);
  await choose("color", "ink");
  await click("#angles [data-angle='49']");
  await checkPair(second, "ink", 49);
  await p.fill("#note", "Review part");
  await choose("cut", third);
  await checkPair(third, "ink", 49);
  await choose("color", "dusk");
  if (!salonStudy) await p.selectOption("#source", second);
  await checkPair(third, "dusk", 49, salonStudy ? third : second);
  await choose("vote", "Revise");
  await p.fill("#note", "Try a higher tie");
  await click(mobile ? "#variant" : "#about");
  for (const k of cuts) {
    await choose("example", k);
    await p.waitForFunction(() =>
      [...document.querySelectorAll("#method img")].every((el) => el.complete && el.naturalWidth),
    );
    assert.equal(await p.textContent("#testname"), catalog[k].title);
    if (salonStudy) {
      await click("#probe button:last-child");
      await click("#probe-view button:last-child");
      await click("#gear-view button:last-child");
      await p.waitForFunction(
        (key) =>
          document.querySelector("#edit").src.includes("option-" + key + "-") &&
          document.querySelector("#checks img").src.endsWith("-3.webp") &&
          [...document.querySelectorAll("#method img")].every((el) => el.complete && el.naturalWidth),
        k,
      );
      await p.waitForFunction(
        () =>
          document.querySelector("#method").scrollWidth <= document.querySelector("#method").clientWidth + 1,
      );
    }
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
  await choose("cut", last);
  await checkPair(last, "dusk", 12);
  if (lockStudy) {
    await choose("color", "inlay");
    await checkPair(last, "inlay", 12);
    const loaded = async (scope, i) =>
      p.waitForFunction(
        ({ name, scope, i }) => {
          const box = document.querySelector("#lock-images");
          return (
            box.getAttribute("aria-busy") === "false" &&
            [...box.querySelectorAll("img")].every(
              (img) =>
                img.complete &&
                img.naturalWidth === 768 &&
                img.src.includes("lock-" + name + "-") &&
                img.src.endsWith("-" + scope + "-" + i + ".webp"),
            )
          );
        },
        { name: last, scope, i },
      );
    await click("#lock-open");
    await loaded("piece", 0);
    await click("#lock-carved");
    assert.ok(!(await p.isVisible("#lock-round")));
    await click("#lock-carved");
    assert.ok(await p.isVisible("#lock-round"));
    await click("#lock-toggle");
    await click("#lock-angles button:nth-child(2)");
    await loaded("piece", 1);
    await p.fill("#lock-text", "A note on the hook");
    await click("#lock-scope button:last-child");
    await loaded("context", 1);
    assert.equal(await p.inputValue("#lock-text"), "");
    await p.fill("#lock-text", "Check it against the silhouette");
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector("#locks").scrollWidth <= document.querySelector("#locks").clientWidth + 1,
      ),
    );
    await click("#locks [data-close]");
    await click("#bookmarks button:first-child");
    await loaded("piece", 1);
    assert.equal(await p.inputValue("#lock-text"), "A note on the hook");
    await click("#locks [data-close]");
    await click("#mark-open");
    const picture = () =>
      p.waitForFunction(
        () =>
          document.querySelector("#mark-picture").naturalWidth === 800 &&
          document.querySelector("#mark-picture").src.endsWith("study-tails-inlay-12.webp"),
      );
    await picture();
    await click("#mark-target");
    await p.fill("#mark-text", "Check this overlap");
    const spot = () =>
      p.locator("#mark-cross").evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)]);
    const initial = await spot();
    assert.ok(
      initial.every((n) => Math.abs(n - 50) < 1),
      "Offset marker",
    );
    await p.press("#mark-target", "Shift+ArrowRight");
    assert.ok(Math.abs((await spot())[0] - initial[0] - 2) < 0.15, "No key control");
    await click("#mark-done");
    await click("#mark-open");
    await picture();
    await click("#mark-target");
    await p.fill("#mark-text", "Discard this");
    await click("#mark-delete");
    assert.equal(await p.locator("#bookmarks button").count(), 3);
    await click("#bookmarks button:last-child");
    await picture();
    assert.equal(await p.inputValue("#mark-text"), "Check this overlap");
    assert.ok(Math.abs((await spot())[0] - initial[0] - 2) < 0.15, "Lost marker");
    await click("#mark-done");
    await choose("color", "dusk");
    await checkPair(last, "dusk", 12);
  }
  await choose("vote", "Prefer current");
  assert.equal(await p.textContent("#counter"), "3 / 4");
  await noOverflow();
  if (!blocked) {
    await p.reload();
    await checkPair(last, "dusk", 12);
    assert.equal(await p.textContent("#counter"), "3 / 4");
  } else assert.match(await p.textContent("#savehint"), /Unsaved/);
  await click("#advance");
  const summary = await p.inputValue("#summary");
  for (const str of [
    "Clean transition",
    "Unreviewed · " + catalog[second].title,
    "Review part",
    "Try a higher tie",
    "Prefer current · " + catalog[last].title,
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
    if (lockStudy) {
      assert.equal(data.study, "locks-03");
      assert.equal(data.styles[3].notes[0].section.scope, "piece");
      assert.equal(data.styles[3].notes[1].section.scope, "context");
      assert.equal(data.styles[3].notes[1].text, "Check it against the silhouette");
      assert.ok(summary.includes("A note on the hook"));
      const mark = data.styles[3].notes[2];
      assert.equal(mark.tone, "inlay");
      assert.equal(mark.view, 12);
      assert.ok(Math.abs(mark.spot.x - 0.52) < 0.01 && Math.abs(mark.spot.y - 0.5) < 0.01);
      assert.equal(mark.text, "Check this overlap");
      assert.ok(summary.includes("Check this overlap") && !summary.includes("Discard this"));
    }
    const braid = data.styles.find((r) => r.key === third);
    assert.equal(braid.notes[0].origin, salonStudy ? third : second);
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
