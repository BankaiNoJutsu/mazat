import { shell } from "../hair/base/shell.js";
import { clamp, smooth } from "./warp.js";

const bell = (d, r) => Math.exp(-((d / r) ** 2));

// Apply the same continuous displacement to skin, fabric and attached trim
// after the base wardrobe fit. The rig stays in its existing stance. With
// large changes the coarse garment cage alone flattens the rear profile.
export function expandLower(p, strength, part, surface, fit) {
  if (!strength && !surface) return;
  const rigid = part?.rigid ?? [], skirt = part?.mat?.extras?.mazatFabric?.skirt;
  const amount = strength * 0.00001; // percent of millimetres, in metres
  const original = rigid.length ? p.slice() : null;
  if (surface) fitBand(p, part, surface, fit);
  for (let k = 0; strength && k < p.length; k += 3) {
    const y = p[k + 1] * 1000;
    if (y <= 512 || y >= 1006) continue;
    const x = Math.abs(p[k]) * 1000, z = p[k + 2] * 1000;
    const w = amount * smooth(512, 570, y) * smooth(1006, 951, y) *
      smooth(370, 265, Math.hypot(x, z));
    if (!w) continue;

    // Two different arcs meet at the upper thigh. Keep the high hip
    // round in profile and give the quad a lower, more gradual taper.
    const lateral = smooth(55, 174, x);
    const rear = smooth(-5, -119, z), front = smooth(-10, 85, z);
    const hip = bell(y - 821 - 9 * rear, 85);
    const quad = bell(y - 631 - 26 * lateral, 97);
    const flank = (25 * hip + 21 * quad) * lateral;
    // The adductor rolls inward without crossing the centreline. A
    // continuous skirt bridges the legs instead of following this fold.
    const inside = skirt ? 0 : smooth(7, 42, x) * smooth(95, 32, x) * bell(y - 640, 91);
    p[k] += Math.sign(p[k]) * w * (flank - 9 * inside);

    // Tilt the seat toward the outer hip. Share the peak across a
    // skirt panel while keeping separate left and right forms in a suit.
    const peak = skirt ? smooth(224, 106, x) : bell(x - 94, 86) * smooth(0, 58, x);
    const seat = bell(y - 799 - 0.10 * (x - 94), 81);
    const thigh = skirt ? smooth(236, 134, x) : bell(x - 114, 78) * smooth(0, 55, x);
    const under = bell(y - 717 - 0.15 * (x - 94), 39);
    const hamstring = bell(y - 644, 77);
    const back = seat * (9 + 28 * peak) + thigh * (14 * hamstring - 2 * under);
    const forward = thigh * (19 * quad + 3.5 * bell(y - 756, 58)) + 4 * hip;
    p[k + 1] += w * rear * peak * (3 * seat + 2 * under);
    p[k + 2] += w * (front * forward - rear * back);
  }
  // Buckles, pouches and clips follow the average motion at their mount.
  // Preserve distances inside each rigid island.
  for (const [start, end] of rigid) {
    for (let axis = 0; axis < 3; axis++) {
      let delta = 0;
      for (let k = start * 3 + axis; k < end * 3; k += 3) delta += p[k] - original[k];
      delta /= end - start;
      for (let k = start * 3 + axis; k < end * 3; k += 3) p[k] = original[k] + delta;
    }
  }
}

// Body-matched stretch fabric has a donor correspondence for each vertex.
// Take in excess fabric along the normal only. Tangential offsets carry the
// cut and UV details. Ignore uncertain matches, hems and the inner bridge.
export function snugShell(p, skin, links, strength) {
  const { POSITION: body, NORMAL: normal } = skin;
  for (let i = 0; i < links.length; i++) {
    const a = links[i] * 3, k = i * 3;
    if (a < 0) continue;
    const y = body[a + 1];
    if (y < 0.52 || y > 1.06) continue;
    const x = p[k] - body[a], h = p[k + 1] - y, z = p[k + 2] - body[a + 2];
    const u = normal[a], v = normal[a + 1], w = normal[a + 2];
    const gap = x * u + h * v + z * w;
    if (gap <= 0.004) continue;
    const offset = x * x + h * h + z * z - gap * gap;
    const trust = smooth(0.027 ** 2, 0.009 ** 2, offset) * smooth(0.034, 0.019, gap);
    const edge = smooth(0.52, 0.61, y) * smooth(1.06, 0.991, y) * smooth(0.012, 0.061, Math.abs(body[a]));
    const move = strength * 0.0082 * edge * trust * Math.min(0.012, gap - 0.004);
    p[k] -= u * move;
    p[k + 1] -= v * move;
    p[k + 2] -= w * move;
  }
}

// Sample the outside of the dressed body. Two straps can cross the
// same angle at different heights.
// Measure only flexible webbing. Rigid attachments follow the nearby band.
export function bandSurface(skin, parts, clothes) {
  const surface = shell(1.5);
  const add = (p, t) => surface.add(p.map(v => v * 1000), t);
  add(skin.POSITION, skin.grid.faces);
  for (const [i, part] of parts.entries()) {
    if (["Bottoms", "Onepiece", "Tops"].includes(part.slot) && clothes[i].POSITION.length === 5035 * 3)
      add(clothes[i].POSITION, part.src.t);
  }
  return surface;
}

function fitBand(p, part, surface, strength) {
  const leg = part.slot === "AccessoryLeg";
  const cells = new Map(), samples = [];
  const bins = leg ? 108 : 192, spacing = bins / (2 * Math.PI);
  const key = (a, b, cx) => ((a + bins) % bins + (cx < 0 ? bins : 0)) * 256 + b;
  const cz = leg ? 0 : -22;
  for (let k = 0; k < p.length; k += 3) {
    const cx = leg ? 103 * Math.sign(p[k]) : 0;
    const x = p[k] * 1000 - cx, y = p[k + 1] * 1000, z = p[k + 2] * 1000 - cz;
    if (leg ? y < 530 || y > 766 : y < 786 || y > 1000) continue;
    const u = Math.atan2(x, z) * spacing, v = y / 6;
    const a = Math.round(u), b = Math.round(v);
    const r = Math.hypot(x, z);
    if (r < 20) continue;
    const id = key(a, b, cx);
    if (!cells.has(id)) cells.set(id, { a, b, cx, min: Infinity, delta: 0 });
    const cell = cells.get(id);
    // Work with the inner face, so straps keep their thickness and trim.
    if (!part.rigid?.some(([i, j]) => k >= 3 * i && k < 3 * j)) cell.min = Math.min(cell.min, r);
    samples.push({ k, cx, u, v, dx: x / r, dz: z / r });
  }
  for (const cell of cells.values()) {
    if (!Number.isFinite(cell.min)) continue;
    const angle = cell.a / spacing;
    const u = Math.sin(angle), v = Math.cos(angle);
    // The opposite thigh must never become a support for the inner strap.
    for (let r = cell.min + 16; r >= cell.min - 40; r--) {
      const x = cell.cx + u * r;
      if (x * cell.cx < 0) continue;
      const i = surface.index(x, cell.b * 6), z = cz + v * r;
      if (i < 0 || z < surface.aft[i] || z > surface.fore[i]) continue;
      cell.delta = clamp(r + (leg ? 4.5 : 6) - cell.min, leg ? -5 : -11, 10);
      break;
    }
  }
  // A short neighbourhood bridges holes in the webbing. Favour high
  // supports so a tight corner does not pull the next segment through.
  for (const { k, cx, u, v, dx, dz } of samples) {
    let sum = 0, weight = 0, high = -Infinity;
    // Evaluate at the continuous vertex location. A single offset per
    // bin can flip the tiny triangles of a stitched edge across a bin.
    for (let a = Math.round(u) - 5; a <= Math.round(u) + 5; a++) {
      for (let b = Math.round(v) - 5; b <= Math.round(v) + 5; b++) {
        const near = cells.get(key(a, b, cx));
        if (!near || !Number.isFinite(near.min)) continue;
        const d = (a - u) ** 2 + (b - v) ** 2, w = smooth(25, 0, d) / (3 + d);
        sum += w * near.delta;
        weight += w;
        high = Math.max(high, near.delta - 0.45 * d);
      }
    }
    if (!weight) continue;
    const move = Math.max(sum / weight, high - 1.35) * strength * 0.00001;
    p[k] += move * dx;
    p[k + 2] += move * dz;
  }
}
