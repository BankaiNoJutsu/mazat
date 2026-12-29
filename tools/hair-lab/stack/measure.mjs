// Find shadow passes that miss their receiver or never reach a visible
// part of it. Samples are in the original authoring mesh, before export.
import { cut } from "../planes/design.mjs";
import { frame, raster, screen, position } from "./project.mjs";
import { stamp, compile } from "./cover.mjs";
import { contours as pairs } from "./contours.mjs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
export function visible(guide) {
  const views = [];
  for (const [az, pitch] of [
    [0, 2],
    [39, 4],
    [90, 1],
    [-90, 1],
    [180, 4],
    [0, 75],
    [-39, 4],
    [130, 14],
    [-130, 14],
    [180, -18],
  ]) {
    const a = frame(az, pitch);
    const box = { left: -322, top: 313, width: 1288, height: 1844, scale: 2 };
    const { front, part } = raster(screen(guide, a), box);
    views.push((id, x, y, z) => {
      const u = Math.round(2 * (a.right(x, y, z) - box.left)),
        v = Math.round(2 * (box.top - a.up(x, y, z)));
      if (u < 0 || v < 0 || u >= box.width || v >= box.height) return false;
      const i = v * box.width + u;
      return part[i] === id && a.depth(x, y, z) > front[i] - 1.6;
    });
  }
  return (id, x, y, z) => views.some((view) => view(id, x, y, z));
}
export function measure(key, guide, paths = pairs[key], visit) {
  const shown = visible(guide);
  const id = (name) => guide.parts.findIndex((p) => p.name === name);
  const rows = [];
  for (const [upper, lower, az, pitch, width, tint, from, hold, turn, to, reach = 37, side] of paths) {
    const i = id(upper),
      j = id(lower),
      p = guide.parts[j],
      sample = stamp(guide, i, az, pitch);
    const n = p.n * 7,
      m = p.m * 7,
      hit = {};
    const pen = compile(guide, p, sample, { from, hold, turn, to, width, tint, reach }, side);
    let cover = 0,
      visible = 0,
      peak = 0,
      first = 1,
      last = 0;
    for (let b = Math.ceil(from * n); b <= to * n; b++) {
      const v = b / n;
      for (let a = 0; a <= m; a++) {
        const u = a / m,
          [x, y, z] = position(guide, p, u, v);
        if (!pen(x, y, z, u, v, hit)) continue;
        cover++;
        const exposed = shown(j, x, y, z);
        if (visit) visit({ upper, lower, u, v, x, y, z, i, j, az, pitch, exposed, ...hit });
        if (exposed) {
          visible++;
          peak = Math.max(peak, hit.shade);
          first = Math.min(first, v);
          last = Math.max(last, v);
        }
      }
    }
    rows.push({ from: upper, to: lower, id: i + ">" + j, cover, visible, peak, first, last });
  }
  return rows;
}
if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url))
  for (const key of Object.keys(pairs)) {
    const guide = cut(key).h.finish();
    const data = measure(key, guide);
    console.log(key, data.map((p) => p.id + ":" + p.visible + "/" + p.cover).join(" "));
  }
