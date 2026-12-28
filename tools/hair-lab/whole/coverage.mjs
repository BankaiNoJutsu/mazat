import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { dir } from "./export.mjs";
import { cuts } from "../cases.mjs";
import { data, frames, viewSizes } from "./views.mjs";
// Look for the actual visible surface. A centerline can be inside another
// lock or behind an ear. Use the same PNG decoding path as the viewer.
export async function cameraIndex() {
  const result = {};
  const browser = await chromium.launch({ channel: "chrome", args: ["--disable-gpu"] });
  try {
    const page = await browser.newPage();
    for (const key of cuts)
      for (const v of ["auto", "mixed"]) {
        const { rows } = data(key, v);
        const gallery = [];
        const total = frames(key).length;
        for (let i = 0; i < total; i += 13) {
          const batch = Array.from({ length: Math.min(13, total - i) }, (_, j) =>
            readFileSync(resolve(dir, "ids", [v, key, i + j].join("-") + ".png")).toString("base64"),
          );
          const info = await page.evaluate(
            async ({ batch, n, size: [w, h] }) => {
              const el = document.createElement("canvas"),
                ctx = el.getContext("2d", { willReadFrequently: true });
              el.width = w;
              el.height = h;
              let results = [];
              for (const mask of batch) {
                const img = new Image();
                img.src = "data:image/png;base64," + mask;
                await img.decode();
                if (img.naturalWidth !== w || img.naturalHeight !== h) throw Error("Bad size");
                ctx.drawImage(img, 0, 0);
                const p = ctx.getImageData(0, 0, w, h).data,
                  counts = new Array(n + 2).fill(0);
                for (let i = 0; i < p.length; i += 4) {
                  const id = p[i];
                  if (id >= counts.length || id !== p[i + 1] || id !== p[i + 2]) throw Error("Invalid ID");
                  counts[id]++;
                }
                results.push(counts.slice(2));
              }
              return results;
            },
            { batch, n: rows.length, size: viewSizes.portrait },
          );
          gallery.push(...info);
        }
        const shots = rows.map(({ name }, i) => {
          const sizes = gallery.map((f) => f[i]);
          const largest = Math.max(...sizes);
          assert.ok(largest > 100, key + " " + v + " " + name + " is almost entirely hidden");
          // Prefer the head turntable when enlargement adds little information.
          const near = sizes.slice(24, 52);
          const best = Math.max(...near);
          return best >= 0.88 * largest ? near.indexOf(best) + 24 : sizes.indexOf(largest);
        });
        (result[key] ??= {})[v] = shots;
      }
  } finally {
    await browser.close();
  }
  return result;
}
