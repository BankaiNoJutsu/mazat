import { Quaternion, Vector3 } from "three";
import { abs, bell, cos, ease, mix, PI, sin, vec } from "./shape.js";

export function refine(key, frame, guide, meta, pos, normal) {
  if (meta.covered || frame.layer) return;
  if (key === "hime") carry(frame, guide, pos, normal);
  else if (meta.long)
    combFall(
      frame,
      guide,
      pos,
      normal,
      (p) => p.ink.region === "back" || p.ink.region === "tail" || p.ink.role === "liner",
    );
  if (key === "side" || meta.tucked) roundCrown(frame, guide.parts[0], pos, normal);
}

function capPoint(u, v) {
  const a = 2 * PI * (u - 0.5),
    r = abs(a);
  const end = 1.14 + 0.665 * ease(0.45, 1.41, r) + 0.659 * ease(1.36, 2.793, r) + 0.128 * bell(r - 1.16, 0.197);
  const t = end * v + 0.00006;
  const X = sin(a) * sin(t),
    Y = cos(t),
    Z = cos(a) * sin(t);
  return { a, r, t, X, Y, Z };
}

// The first loop of the gathered cap is ~0.014 mm across. Its hem
// offsets used to run all the way to that loop, making a small spike
// under grazing light. Ease onto the crown ellipsoid and its normal.
// Keep the attachment, UVs, vertices and outline setting of each lock.
function roundCrown(frame, part, position, normal) {
  const { scale, delta } = frame;
  const size = 1000 / scale;
  for (let i = part.start; i < part.start + part.stride * part.length; i += 3) {
    const x = (position[i] - delta[0]) * size,
      y = (position[i + 1] - delta[1]) * size,
      z = (position[i + 2] - delta[2]) * size + 30;
    const col = ((i - part.start) % part.stride) / 3,
      row = Math.floor((i - part.start) / part.stride);
    const { t: arc, X: sx, Y: sy, Z: sz } = capPoint(col / part.m, row / part.n);
    if (arc >= 1.53) continue;
    // Fade out near the fastening and below the temple.
    const t = ease(1.53, 0.694, arc) * ease(0.919, 0.74, Math.abs(sx) * 0.802 + sy * 0.347 - sz * 0.411);
    if (!t) continue;
    const dx = t * (sx * 107 - x),
      dy = t * (1552 + 119 * sy - y),
      dz = t * (sz * 121 - z);
    position[i] += dx / size;
    position[i + 1] += dy / size;
    position[i + 2] += dz / size;
    const nx = sx / 107,
      ny = sy / 119,
      nz = sz / 121;
    const mag = Math.hypot(nx, ny, nz);
    const a0 = mix(normal[i], nx / mag, t),
      b = mix(normal[i + 1], ny / mag, t),
      c = mix(normal[i + 2], nz / mag, t);
    const m = Math.hypot(a0, b, c);
    normal[i] = a0 / m;
    normal[i + 1] = b / m;
    normal[i + 2] = c / m;
  }
}

// A long straight lock can carry a contact across many rows. Keep every
// baked shoulder clearance, then spread the push over the neighboring
// rings. Do this on the back train alone, leaving the fringe untouched.
function carry(frame, guide, pos, normal) {
  const { scale, delta } = frame;
  const axis = new Vector3(),
    q = new Quaternion();
  const before = pos.slice();
  for (const { ink, start, stride, length } of guide.parts) {
    if (!ink.drape || ink.region !== "back") continue;
    const rows = Array.from({ length }, (_, j) => {
      const i = start + j * stride;
      let y = 0,
        z = 0;
      for (let k = i; k < i + stride; k += 3) {
        y += guide.pos[k + 1];
        z += guide.pos[k + 2] - (pos[k + 2] - delta[2]) / scale;
      }
      return { i, y: (y * 3000) / stride, contact: Math.max(0, (z * 3000) / stride) };
    });
    for (const { i, y, contact } of rows) {
      if (y >= 1540) continue;
      let push = 0;
      for (const tip of rows) {
        const t = (y - tip.y) / (y > tip.y ? 94 : 136);
        push = Math.max(push, tip.contact * Math.exp(-0.5 * t * t));
      }
      const amt = Math.max(0, push * ease(1540, 1444, y) - contact);
      for (let j = i; j < i + stride; j += 3) pos[j + 2] -= scale * amt * 0.001;
    }
    const direction = (points, i) => {
      const v = new Vector3();
      const lo = Math.max(start, i - stride),
        hi = Math.min(start + stride * (length - 1), i + stride);
      for (let j = 0; j < stride; j += 3) v.add(axis.fromArray(points, hi + j)).sub(axis.fromArray(points, lo + j));
      return v.normalize();
    };
    for (const { i, y } of rows) {
      if (y > 1570) continue;
      q.setFromUnitVectors(direction(before, i), direction(pos, i));
      for (let j = i; j < i + stride; j += 3) axis.fromArray(normal, j).applyQuaternion(q).toArray(normal, j);
    }
  }
}

// Transfer the wardrobe solver's contact to the whole fall. Sampling each
// edge independently can crease a wide lock and let the lining switch
// places with the outer face. One displacement per point in the frontal
// plane keeps depth order; the normal follows the Jacobian of that warp.
function combFall(frame, guide, pos, norm, filter) {
  const { scale, delta, layer, surface } = frame;
  if (layer) return; // Keep the hood, mantle and ruck's preset tuck intact.
  const chosen = guide.parts.filter(filter);
  // The short setting on Long Bunches ends near the elbows. Its outer
  // panels deliberately use the head volume slider. Include their nearest
  // garment sample even when the shirt solver only moved the inner core.
  const skirt = guide.recipe.finish === "bunches" ? surface() : null;
  const v = [];
  for (const p of chosen) {
    for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
      const x = 1000 * guide.pos[i],
        y = 1000 * guide.pos[i + 1],
        z = 1000 * guide.pos[i + 2];
      const dz = z - (1000 * (pos[i + 2] - delta[2])) / scale;
      let need = 0;
      if (skirt && y < 1431) {
        const at = skirt.index(x, y);
        if (at >= 0)
          for (let a = -1; a <= 1; a++)
            for (let b = -1; b <= 1; b++) {
              const d = skirt.aft[at + a + b * skirt.width];
              if (Number.isFinite(d)) need = Math.max(need, z - d + 10 - a * a - b * b);
            }
      }
      if (y < 1600) v.push([i, x, y, z, Math.max(need, dz)]);
    }
  }
  if (v.length === 0) return;
  const lo = Math.floor(Math.min(...v.map((p) => p[2])) / 18) - 8;
  const hi = Math.ceil(1600 / 18) + 8;
  const table = new Map();
  for (const [, x, y, , d] of v) {
    if (d < 1) continue;
    const a = Math.round(Math.abs(x) / 10),
      b = Math.round(y / 14);
    const k = a * 1000 + b;
    const cur = table.get(k);
    if (!cur || d > cur[2]) table.set(k, [Math.abs(x), y, d]);
  }
  if (!table.size) return;
  const cells = [...table.values()];
  const field = Array.from({ length: 23 }, (_, i) =>
    Array.from({ length: hi - lo }, (_, j) => {
      const x = i * 13,
        y = (j + lo) * 18;
      let c = 0;
      for (const [a, b, w] of cells)
        c = Math.max(c, w * Math.exp(-0.5 * ((x - a) ** 2 / 38 ** 2 + (y - b) ** 2 / (y > b ? 59 : 103) ** 2)));
      return c;
    }),
  );
  const kernel = (t) => [(1 - t) ** 3, 4 - 6 * t * t + 3 * t ** 3, 1 + 3 * t + 3 * t * t - 3 * t ** 3, t ** 3];
  function shift(x, y) {
    const a = Math.min(20, Math.abs(x) / 13),
      b = y / 18 - lo;
    const ix = Math.floor(a),
      iy = Math.floor(b);
    const d = kernel(a - ix),
      e = kernel(b - iy);
    let total = 0;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) total += d[i] * e[j] * field[Math.abs(ix + i - 1)][iy + j - 1];
    return (total / 36) * ease(1594, 1460, y) * 1.042;
  }
  const n = vec();
  for (const [i, x, y, z] of v) {
    const dx = (shift(x + 1, y) - shift(x - 1, y)) * 0.5,
      dy = (shift(x, y + 1) - shift(x, y - 1)) * 0.5;
    pos[i + 2] = delta[2] + scale * (z - shift(x, y)) * 0.001;
    n.fromArray(guide.normal, i);
    n.set(n.x + dx * n.z, n.y + dy * n.z, n.z)
      .normalize()
      .toArray(norm, i);
  }
}
