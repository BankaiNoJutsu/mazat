import { shell } from "../hair/base/shell.js";
import { smooth, clamp } from "./warp.js";

// The rigid pack and its soft harness have independent mounts. Sample
// the dressed torso in radial slices. Move the strap and its stitching
// together, leaving the bag, clasps and webbing thickness intact.
export function seatHarness(r, skin, parts, clothes) {
  const index = parts.findIndex((p) => p.slot === "AccessoryBack");
  if (index < 0) return;
  const n = parts[index].rigid?.[0]?.[0];
  if (!n) return;
  const scale = r.sex === "F" ? 1 : 7 / 6,
    mm = 1000 / scale;
  const surf = shell(3);
  function add(g, tri) {
    const v = g.POSITION,
      a = new Float32Array(v.length);
    for (let i = 0; i < a.length; i++) a[i] = v[i] * mm;
    surf.add(a, tri);
  }
  add(skin, skin.grid.faces);
  for (const [i, part] of parts.entries()) {
    if (["Tops", "InnerTop", "Outerwear", "Onepiece"].includes(part.slot)) add(clothes[i], part.src.t);
  }
  const p = clothes[index].POSITION;
  const columns = new Map();
  const points = [];
  for (let i = 0; i < n; i++) {
    const k = 3 * i,
      x = Math.abs(p[k]) * mm,
      y = p[k + 1] * mm,
      z = p[k + 2] * mm;
    // Preserve the attachment to the back plate and the turn of the strap.
    if (y > 1240 || z < -104) continue;
    const angle = Math.atan2(x, z + 18),
      r = Math.hypot(x, z + 18);
    const a = Math.round((160 * angle) / 4),
      b = Math.round((y - 900) / 4),
      id = a * 128 + b;
    let cell = columns.get(id);
    if (!cell) {
      const theta = a / 40,
        u = Math.sin(theta),
        v = Math.cos(theta);
      let depth = 70;
      const max = Math.min(216, (y < 1140 ? 178 : 160) / Math.max(u, 0.01));
      for (let t = max; t > depth; t -= 2) {
        const j = surf.index(u * t, 900 + b * 4),
          d = t * v - 18;
        if (j >= 0 && d >= surf.aft[j] && d <= surf.fore[j]) depth = t;
      }
      columns.set(id, (cell = { a, b, depth, inner: r }));
    }
    cell.inner = Math.min(cell.inner, r);
    points.push({ k, r, cell, y, z });
  }
  for (const c of columns.values()) {
    c.delta = clamp(c.depth + 6 - c.inner, -45, 26);
  }
  for (const c of columns.values()) {
    let shift = -Infinity;
    for (let x = -9; x <= 9; x++)
      for (let y = -8; y <= 8; y++) {
        const near = columns.get((c.a + x) * 128 + c.b + y);
        if (near) shift = Math.max(shift, near.delta - 0.23 * (x * x + y * y));
      }
    c.move = shift;
  }
  for (const { k, y, z, r, cell: c } of points) {
    let sum = 0,
      t = 0;
    for (let x = -5; x <= 5; x++)
      for (let y = -5; y <= 5; y++) {
        const v = columns.get((c.a + x) * 128 + c.b + y);
        if (!v) continue;
        const w = 1 / (0.9 + x * x + y * y);
        sum += w * v.move;
        t += w;
      }
    const move = Math.max(c.move - 1, sum / t) * smooth(-102, -15, z) * smooth(1240, 1160, y);
    p[k] *= 1 + move / r;
    p[k + 2] += ((move / mm) * (z + 18)) / r;
  }
}
