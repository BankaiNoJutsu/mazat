// Inspect which lock actually owns the visible area of a crossing.
// The neutral head is intentionally omitted from these silhouettes.
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { encode } from "fast-png";
import { cuts, lockStudy } from "../cases.mjs";
import { cut } from "../planes/design.mjs";
import { frame, screen, raster } from "./project.mjs";
import { folder } from "../render.mjs";
import { Color } from "three";

const digits = ["75557", "26227", "71747", "71717", "55711", "74717", "74757", "71111", "75757", "75717"];
function chart(guide, az, pitch, box) {
  const scr = screen(guide, frame(az, pitch));
  const { front, part, width: w, height: h, scale: s } = raster(scr, box);
  const data = new Uint8Array(w * h * 3),
    palette = guide.parts.map((_, i) => new Color().setHSL(((i + 1) * 0.61803398875) % 1, 0.58, 0.555));
  const dist = new Uint16Array(w * h);
  for (let k = 0; k < part.length; k++) {
    const c = palette[part[k]];
    if (!c) {
      data.set([41, 44, 56], k * 3);
      continue;
    }
    const edge = k % w === 0 || part[k - 1] !== part[k] || part[k - w] !== part[k];
    const z = 0.88 + 0.08 * Math.tanh(front[k] * 0.013);
    const f = (edge ? 0.45 : 1) * 255 * z;
    data[k * 3] = f * c.r;
    data[k * 3 + 1] = f * c.g;
    data[k * 3 + 2] = f * c.b;
    dist[k] = edge ? 0 : 1 + Math.min(dist[k - 1], dist[k - w]);
  }
  const best = new Map();
  for (let k = part.length - 1; k >= 0; k--) {
    if (!dist[k]) continue;
    const id = part[k];
    dist[k] =
      part[k + 1] !== id || part[k + w] !== id ? 0 : Math.min(dist[k], 1 + dist[k + 1], 1 + dist[k + w]);
    if (dist[k] > (best.get(id)?.size ?? 0)) best.set(id, { size: dist[k], k });
  }
  for (const [id, { size, k }] of best)
    if (size > 4 * s) {
      const x = k % w,
        y = (k / w) | 0;
      const factor = Math.max(1, Math.round(s * 1.6));
      const tag = String(id)
        .padStart(2, "0")
        .split("")
        .map((q) => digits[q]);
      for (let j = -1; j <= 5; j++)
        for (let i = -1; i <= 7; i++) {
          const set = j >= 0 && j < 5 && i >= 0 && i < 7 && i !== 3 && tag[i >> 2][j] & (1 << (2 - (i % 4)));
          for (let v = 0; v < factor; v++)
            for (let u = 0; u < factor; u++) {
              const a = x + i * factor + u - Math.floor(3.5 * factor),
                b = y + j * factor + v - Math.floor(2.5 * factor);
              if (a >= 0 && a < w && b >= 0 && b < h)
                data.set(set ? [255, 255, 255] : [24, 24, 34], 3 * (b * w + a));
            }
        }
    }
  return encode({ width: w, height: h, channels: 3, data });
}
if (!lockStudy) throw Error("Set study 03");
const root = resolve(folder, "stack/work");
mkdirSync(root, { recursive: true });
for (const key of cuts) {
  const { h } = cut(key);
  const guide = { pos: h.pos.map((v) => v * 0.001), index: h.faces, parts: h.parts };
  writeFileSync(resolve(root, key + "-parts.json"), JSON.stringify(h.parts.map((p) => p.name)));
  const span = key === "tails" ? 450 : 326;
  for (const [i, [az, pitch]] of [
    [0, 0],
    [39, 3],
    [90, 1],
    [-90, 1],
    [180, 5],
    [0, 83],
    [-39, 3],
    [139, 18],
    [-139, 18],
    [180, 0],
  ].entries()) {
    const size = 544,
      scale = size / span;
    const box = {
      left: -0.5 * span,
      top: az === 180 && pitch === 0 ? -47 : 193,
      width: size,
      height: Math.round(size * 1.125),
      scale,
    };
    writeFileSync(resolve(root, key + "-id-" + i + ".png"), chart(guide, az, pitch, box));
  }
}
