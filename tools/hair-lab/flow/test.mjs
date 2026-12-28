import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import { folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
assert.ok(lockStudy);
const dir = resolve(folder, "flow", "review");
const web = process.argv.find((s) => s.startsWith("https://"));
const server = web
  ? null
  : await preview({
      root: dir,
      configFile: false,
      publicDir: false,
      logLevel: "error",
      build: { outDir: dir },
      preview: { host: "127.0.0.1", port: 47591, open: false },
    });
const origin = web || server.resolvedUrls.local[0];
async function test(engine, w, h) {
  const chrome = engine === chromium;
  const browser = await engine.launch(chrome ? { channel: "chrome" } : {});
  const mobile = w < 700;
  const errors = [];
  try {
    const p = await browser.newPage({
      viewport: { width: w, height: h },
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.setDefaultTimeout(15000);
    const base = web || mobile ? origin : pathToFileURL(resolve(dir, "index.html")).href;
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: null }));
    const tap = (s) => (mobile ? p.tap(s) : p.click(s));
    const watch = async (i) =>
      p.waitForFunction((i) => {
        const v = document.querySelector("video");
        const loaded = document.getElementById("strip").dataset.state === "ready";
        return (
          loaded &&
          v.readyState >= 2 &&
          !v.seeking &&
          (i == null || Math.floor(v.currentTime * 30 + 0.001) === i)
        );
      }, i);
    const fits = async () =>
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const match = async (hash) => assert.equal(await p.evaluate(() => location.hash), hash);
    await p.goto(base);
    await watch(27);
    await fits();
    await match("#tails/back/27/both");
    await tap("#zoomR");
    await match("#tails/back/27/flow");
    await fits();
    const bb = await p.locator("#strip").boundingBox();
    await p.mouse.move(bb.x + 50, bb.y + 80);
    await p.mouse.down();
    await p.waitForSelector("#screen[data-peek=cel]");
    await p.mouse.up();
    await p.waitForSelector("#screen:not([data-peek])");
    await match("#tails/back/27/flow");
    await tap("[data-show=cel]");
    await match("#tails/back/27/cel");
    await tap("#both");
    await match("#tails/back/27/both");
    await tap("#prev");
    await watch(26);
    await tap("#next");
    await watch(27);
    for (const cut of ["tails", "layers"]) {
      await tap("[data-id=" + cut + "]");
      await watch(27);
      for (const angle of ["back", "join", "side"]) {
        await tap("[data-id=" + angle + "]");
        await watch(27);
        await match("#" + [cut, angle, 27, "both"].join("/"));
        assert.equal(await p.getAttribute("#cover", "src"), cut + "-" + angle + ".jpg");
        await fits();
      }
    }
    await tap("#speed");
    assert.equal(await p.textContent("#speed"), "0.5×");
    await tap("#play");
    await p.waitForFunction(() => document.querySelector("video").currentTime > 1.12);
    await tap("#play");
    await p.waitForFunction(() => document.querySelector("video").paused);
    await tap("[data-id=back]");
    await watch(null);
    await tap("#peak");
    await watch(64);
    await tap("#zoomL");
    await tap("#copy");
    await p.waitForSelector("#manual:visible");
    assert.ok((await p.inputValue("#manual")).endsWith("#layers/back/64/cel"));
    await p.reload();
    await watch(64);
    await match("#layers/back/64/cel");
    await p.evaluate(() => {
      const el = document.querySelector("#scrub");
      for (const i of [5, 113, 7, 109, 119]) {
        el.value = String(i);
        el.dispatchEvent(new Event("input"));
      }
    });
    await watch(119);
    await tap("#next");
    await watch(0);
    await tap("#prev");
    await watch(119);
    await p.evaluate(() => {
      for (const k of ["tails", "layers", "tails", "side", "back", "join"])
        document.querySelector("[data-id=" + k + "]").click();
    });
    await watch(119);
    await match("#tails/join/119/cel");
    await tap("#peak");
    await watch(64);
    await tap("#both");
    await p.setViewportSize({ width: 844, height: 390 });
    await fits();
    await p.setViewportSize({ width: 320, height: 596 });
    await fits();
    assert.deepEqual(errors, []);
    console.log(engine.name(), w, "all 6 clips, focus, hold, deep links, stepping and scrub passed");
  } finally {
    await browser.close();
  }
}
try {
  await test(chromium, 390, 844);
  await test(chromium, 1270, 840);
  if (process.argv.includes("--webkit")) await test(webkit, 393, 852);
} finally {
  if (server) await server.close();
}
