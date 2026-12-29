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
  const surf = shell(1.25);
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
  // The first pass follows the ribs. A second pass around the shoulder
  // follows the turn towards the back without stretching the hard shell.
  const mount = seatLoad(p, 3 * n, mm, surf);
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].slot !== "AccessoryRoll") continue;
    const roll = clothes[i].POSITION;
    for (let j = 2; j < roll.length; j += 3) roll[j] += mount / mm;
  }
  shoulders(p, 3 * n, mm, surf, r.sex === "F");
}

// The back panel, buckles and optional bedroll share a single translation.
// Preserve a small gap over the deepest point of the dressed upper back.
function seatLoad(p, start, mm, surf) {
  let gap = Infinity;
  for (let j = start; j < p.length; j += 3) {
    const x = p[j] * mm, y = p[j + 1] * mm, z = p[j + 2] * mm;
    if (y < 943 || y > 1270 || Math.abs(x) > 123 || z < -165) continue;
    const back = surf.aft[surf.index(x, y)];
    if (Number.isFinite(back)) gap = Math.min(gap, back - z);
  }
  const shift = Number.isFinite(gap) ? clamp(gap - 4, -10, 11) : 0;
  for (let j = 2; j < p.length; j += 3) {
    p[j] += (shift / mm) * (j >= start ? 1 : smooth(-32, -109, p[j] * mm));
  }
  return shift;
}

function shoulders(p, end, mm, surf, female) {
  // Rotate the measurement plane to YZ. Each strip runs up the chest,
  // across the clavicle, and down the back. Use the inside edge for
  // clearance and apply one offset to all layers in the cross section.
  const pivotY = 1100, pivotZ = -17;
  function depth(x, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    for (let radius = 222; radius >= 28; radius -= surf.step) {
      const z = radius * c + pivotZ, index = surf.index(x, radius * s + pivotY);
      if (index >= 0 && z >= surf.aft[index] && z <= surf.fore[index]) return radius;
    }
    return 28;
  }
  const cells = new Map(), points = [];
  for (let j = 0; j < end; j += 3) {
    const y = p[j + 1] * mm, z = p[j + 2] * mm;
    const waist = smooth(1006, 1094, y) * smooth(1238, 1136, y) * smooth(25, 139, z);
    p[j] -= (Math.sign(p[j]) * waist * (female ? 13 : 4)) / mm;
    if (z < -86 || y < 1010) continue;
    const angle = Math.atan2(y - pivotY, z - pivotZ);
    if (angle > 2.45 || angle < -0.91) continue;
    const radius = Math.hypot(y - pivotY, z - pivotZ);
    const a = Math.round(angle * 37), b = Math.round((Math.abs(p[j]) * mm) / 5);
    const key = a * 512 + b;
    let cell = cells.get(key);
    if (!cell) {
      cell = { a, b, depth: depth(5 * b, a / 37), inner: radius };
      cells.set(key, cell);
    }
    cell.inner = Math.min(cell.inner, radius);
    const t = smooth(-84, -22, z) * smooth(1018, 1090, y) *
      smooth(-0.91, -0.45, angle) * smooth(2.39, 1.9, angle);
    points.push({ j, angle, cell, t });
  }
  // Dilate the minimum clearance over seams, then blend adjacent
  // columns. A nearby ridge may push a strap out, never pull it through.
  for (const c of cells.values()) c.delta = clamp(c.depth + 3.2 - c.inner, -37, 12);
  for (const [key, c] of cells) {
    c.move = c.delta;
    for (let i = -11; i <= 11; i++)
      for (let j = -9; j <= 9; j++) {
        const near = cells.get(key + i * 512 + j);
        if (near) c.move = Math.max(c.move, near.delta - 0.22 * i * i - 0.417 * j * j);
      }
  }
  for (const [key, c] of cells) {
    let sum = 0, total = 0;
    for (let i = -6; i <= 6; i++)
      for (let j = -5; j <= 5; j++) {
        const near = cells.get(key + i * 512 + j);
        if (!near) continue;
        const w = Math.exp(-0.088 * (i * i + j * j));
        sum += w * near.move;
        total += w;
      }
    c.offset = Math.max(sum / total, c.move - 2.55) / mm;
  }
  for (const { j, angle, cell, t } of points) {
    p[j + 1] += Math.sin(angle) * cell.offset * t;
    p[j + 2] += Math.cos(angle) * cell.offset * t;
  }
}
