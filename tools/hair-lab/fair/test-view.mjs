import { chromium, webkit } from "playwright-core";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { dir } from "./files.mjs";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const root = resolve(dir, "site");
const remote = process.argv.find((s) => s.startsWith("https://"));
const server = remote
  ? null
  : await preview({
      root,
      configFile: false,
      publicDir: false,
      logLevel: "error",
      build: { outDir: root },
      preview: { host: "127.0.0.1", port: 47941, open: false },
    });
const url = remote || server.resolvedUrls.local[0];
async function test(browser, width, height, tag, blocked = false) {
  const mobile = width < 800;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    acceptDownloads: true,
  });
  const problems = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    problems.push(e.message);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) problems.push(r.status() + " " + r.url());
  });
  page.setDefaultTimeout(remote ? 30000 : 10000);
  if (blocked)
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("No storage");
        },
      }),
    );
  const click = async (sel) => (mobile ? page.tap(sel) : page.click(sel));
  const shot = async (view) => {
    await page.screenshot({ path: resolve(dir, tag + "-" + view + ".png") });
  };
  const wait = async (fragment) => {
    await page.waitForFunction((t) => {
      const img = document.querySelector("#main img");
      return img && !img.hidden && img.src.endsWith(t) && img.complete && img.naturalWidth > 0;
    }, fragment);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      "Page overflow at " + width,
    );
  };
  const pin = async () => {
    await click("#pin");
    const b = await page.locator("#main").boundingBox();
    const x = b.x + b.width * ((await page.locator("#sections").isVisible()) ? 0.39 : 0.55),
      y = b.y + b.height * 0.664;
    if (mobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await page.locator("#ring").waitFor({ state: "visible" });
  };
  try {
    await page.goto(url, { waitUntil: "load" });
    await wait("shape-shag-honey-60.webp");
    await page.evaluate(() => document.fonts.ready);
    await shot("start");
    if (process.argv.includes("--shots") && !process.argv.includes("--locate")) return;
    const selectors = await page.locator("#cuts button").allTextContents();
    assert.deepEqual(selectors, ["Tousled Shag", "Long Layers", "Curved Bob", "High Pigtails"]);
    await click('[data-key="layers"]');
    await wait("shape-layers-honey-60.webp");
    await click("#prior");
    await wait("form-layers-honey-60.webp");
    await click('[data-look="base"]');
    await wait("joined-layers-honey-60.webp");
    await click('[data-look="smooth"]');
    await wait("smooth-layers-honey-60.webp");
    await click('[data-look="shape"]');
    await wait("shape-layers-honey-60.webp");
    await pin();
    await page.fill("#note", "Curve at cheek");
    await click("#add");
    await click('[data-vote="shape"]');
    await click('[data-mode="detail"]');
    await wait("shape-layers-honey-scene-39.webp");
    await click('[data-part="solo"]');
    await wait("shape-layers-honey-solo-39.webp");
    await page.evaluate(() => scrollTo(0, 0));
    await shot("locks");
    await click("#next");
    await wait("shape-layers-honey-solo-62.webp");
    await click("#prev");
    await pin();
    await page.fill("#note", "Keep this contour");
    await click("#enlarge");
    await page.locator(".zoom").waitFor();
    await click("[data-look=smooth]");
    await wait("smooth-layers-honey-solo-39.webp");
    await click("#enlarge");
    await click("[data-look=ref]");
    await wait("refs/layers-c1.webp");
    await click("[data-mode=full]");
    await wait("refs/layers-1.webp");
    await click("[data-mode=film]");
    await click("[data-clip=jump]");
    await page.waitForFunction(
      () =>
        !document.querySelector("#main canvas").hidden && document.querySelector("#scrub").value === "120",
    );
    await page.evaluate(() => scrollTo(0, 0));
    await shot("motion");
    const codec = await page.evaluate(() =>
      document.querySelector("video").canPlayType('video/mp4; codecs="avc1.640028"'),
    );
    if (codec) {
      await click("#play");
      await page.waitForFunction(() => Number(document.querySelector("#scrub").value) > 122);
      await click("#play");
      await page.waitForFunction(() => document.querySelector("video").paused);
    }
    await click("[data-clip=kick]");
    await click("#next");
    assert.equal(await page.locator("#scrub").inputValue(), "182");
    const pixel = () => page.evaluate(() => document.querySelector("#main canvas").toDataURL().slice(-4096));
    await page.waitForFunction(() => !document.querySelector("#main canvas").hidden);
    const before = await pixel();
    await click("[data-look=base]");
    assert.equal(await page.locator("#scrub").inputValue(), "182");
    await page.waitForFunction(
      (b) => document.querySelector("#main canvas").toDataURL().slice(-4096) !== b,
      before,
    );
    await click("[data-look=shape]");
    await pin();
    await page.fill("#note", "Kick frame");
    await click("#add");
    await click("[data-mode=close]");
    await click("[data-key=tails]");
    await click("[data-look=base]");
    await wait("crest-tails-honey-60.webp");
    await page.selectOption("#tone", "studio");
    await page.selectOption("#angle", "4");
    await wait("crest-tails-studio-63.webp");
    await click("[data-key=curve]");
    await wait("joined-curve-studio-60.webp");
    await click("[data-key=layers]");
    await click("#notes li:first-child button:first-child");
    await wait("shape-layers-honey-60.webp");
    if (!blocked) {
      await page.reload();
      await wait("shape-layers-honey-60.webp");
    }
    assert.equal(await page.locator("#notes li").count(), 3);
    if (blocked) assert.match(await page.locator("#saved").textContent(), /unavailable/);
    await click("#export");
    const review = await page.locator("#summary").inputValue();
    assert.match(review, /Prefer Shaped/);
    assert.match(review, /Keep this contour/);
    assert.match(review, /Kick frame/);
    if (!mobile) {
      const [file] = await Promise.all([page.waitForEvent("download"), click("#download")]);
      const data = JSON.parse(readFileSync(await file.path(), "utf8"));
      assert.equal(data.study, "fair-09");
      assert.equal(data.styles[1].notes.length, 3);
      for (const n of data.styles[1].notes)
        assert.ok(
          Math.abs(n.spot.x - (n.zoom === "detail" ? 0.39 : 0.55)) < 0.01 &&
            Math.abs(n.spot.y - 0.664) < 0.01,
        );
      await file.saveAs(resolve(dir, "test-points.json"));
    }
    await click("#dismiss");
    const link = await page.locator("#automatic").getAttribute("href");
    await page.goto(new URL(link, url).href);
    assert.equal(await page.locator("#results canvas").count(), 8);
    await click('[data-style="edges"]');
    await page.locator("#angle").evaluate((el) => {
      el.value = 49;
      el.dispatchEvent(new Event("input"));
    });
    assert.equal(await page.locator("output").textContent(), "49°");
    await click('[data-style="mesh"]');
    await page.evaluate(() => scrollTo(0, 0));
    await shot("mesh");
    await click("[data-proof=cuts]");
    const ready = async (name) => {
      await page.waitForFunction((suffix) => {
        const shots = [...document.querySelectorAll("#onCuts img")];
        return (
          shots.length === 12 &&
          shots[1].src.endsWith(suffix) &&
          shots.every((im) => im.complete && im.naturalWidth === 800)
        );
      }, name);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        "Curve comparison overflow",
      );
      assert.equal(await page.locator("#onCuts img:visible").count(), width <= 769 ? 4 : 12);
    };
    await ready("auto-shag-honey-group-39.webp");
    await page.evaluate(() => scrollTo(0, 0));
    await shot("real");
    if (width <= 769) {
      await click('[data-compare="0"]');
      assert.match(await page.locator("#onCuts img:visible").nth(3).getAttribute("src"), /crest-tails/);
      await click('[data-compare="2"]');
      assert.match(await page.locator("#onCuts img:visible").first().getAttribute("src"), /form-shag/);
      await click('[data-compare="1"]');
    }
    await click("[data-crop=solo]");
    await page.selectOption("#viewProof", "-27");
    await ready("auto-shag-honey-solo--27.webp");
    await click("[data-crop=face]");
    await ready("auto-shag-honey-60.webp");
    await page.selectOption("#viewProof", "0");
    await ready("auto-shag-honey-59.webp");
    await click("[data-crop=group]");
    await ready("auto-shag-honey-group--27.webp");
    await click("#back");
    await wait("shape-layers-honey-60.webp");
    assert.deepEqual(problems, []);
    console.log(tag, "ok", url, codec ? "playback + stills" : "frame fallback");
  } catch (e) {
    await shot("failure");
    console.log(tag, page.url(), problems);
    throw e;
  } finally {
    await page.close();
  }
}
try {
  const a = await chromium.launch({ channel: "chrome", headless: true });
  try {
    await test(a, 1440, 950, "desktop");
    await test(a, 390, 844, "phone", true);
    if (!remote && (process.argv.includes("--shots") || process.argv.includes("--all-sizes"))) {
      await test(a, 320, 626, "compact");
      await test(a, 768, 1024, "tablet");
    }
  } finally {
    await a.close();
  }
  if (process.argv.includes("--webkit")) {
    const w = await webkit.launch({ headless: true });
    try {
      await test(w, 390, 844, "webkit");
    } finally {
      await w.close();
    }
  }
} finally {
  await server?.close();
}

// Use a real exported review. The order matters because an animated rig
// has to return to its rest pose before tracing the next isolated lock.
if (process.argv.includes("--locate")) {
  const locator = fileURLToPath(new URL("../strands/locate.mjs", import.meta.url));
  const trace = execFileSync(process.execPath, [locator, resolve(dir, "test-points.json")], {
    encoding: "utf8",
    windowsHide: true,
  });
  const hits = [...trace.matchAll(/^Hit (.+?) · row (\d+) of (\d+)/gm)].map((m) => m[1]);
  assert.deepEqual(hits, Array(3).fill("silk curl 1"), trace);
  console.log("All three pins resolve on the saved Long Layers curl.");
  // A free spline previously pushed this curl 0.3 mm behind the fringe.
  // Check the first visible layer on both sides of the old breakthrough.
  const { stage, angles } = await import("../render.mjs");
  const { cut } = await import("../planes/design.mjs");
  const { h } = cut("layers");
  const collar = h.data["silk curl 1"].el;
  await stage(async (run) => {
    await run("load", { id: "auto-layers-honey", width: 800, height: 900, ss: 1 });
    const samples = await run("inspect", {
      view: angles[60],
      points: [
        [381.6, 425.7],
        [388, 457.2],
      ],
      depth: 8,
    });
    for (const [a, b] of samples) {
      assert.ok(
        a[0].startsWith("Hair") &&
          a[1] * 3 >= collar.start &&
          a[1] * 3 < collar.start + collar.stride * collar.length,
      );
      assert.ok(Math.hypot(a[3] - b[3], a[4] - b[4], a[5] - b[5]) >= 1, "Layer separation under 1 mm");
    }
  });
  console.log("Automatic fit keeps the foreground curl above the fringe.");
}
