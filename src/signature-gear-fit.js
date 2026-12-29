// Narrow straps need a different clearance than a padded combat belt.
// Fit in the shared bind frame after shirt/waist nesting. Keep the original
// three dye zones, weights and rigid fasteners in the ordinary VRM streams.
import { stream, syncBounds } from "./fit.js";
import { coverage, project, columns, rows, centerZ, angle, ring, start, step } from "./layers.js";

export const signatureBelt = (id) =>
  /^AccessoryWaist-(Switchback|Orbit|Meridian|Transit|Jacket)$/.test(id);
const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(t, b));
const wrap = (x) => (x + columns) % columns;

// Pattern block shared with the generator. Y and the half-extents are mm.
export function waistBlock(male, y) {
  const low = clamp((900 - y) / 134),
    high = clamp((y - 900) / 80);
  const span = male ? 129 + 20 * low - 16 * high : 149 + 29 * low - 31 * high;
  const front = male ? 107 + 2 * low - 7 * high : 120 + 2 * low - 6 * high;
  const back = male ? 86 + 27 * low - 19 * high : 99 + 30 * low - 45 * high;
  return [span, (front + back) / 2, (front - back) / 2];
}

// Use the ellipse/ray intersection measured from the same origin as
// layers.project. Extra relief of buckles, clips and trim rides on top.
function support(male, height, theta) {
  const [w, d, z] = waistBlock(male, height);
  const x = Math.sin(theta) / w,
    y = Math.cos(theta) / d,
    t = (1000 * centerZ - z) / d;
  const a = x * x + y * y,
    b = t * y;
  return (Math.sqrt(b * b + a * (1 - t * t)) - b) / a;
}

function heightMap(field, male) {
  const dz = new Float32Array(field.length);
  const min = Math.floor(ring(0.68)),
    max = Math.ceil(ring(0.995));
  for (let row = min; row <= max; row++) {
    const y = (start + step * row) * 1000;
    for (let col = 0; col < columns; col++) {
      const i = col + row * columns;
      dz[i] = field[i]
        ? clamp(1000 * field[i] + 5 - support(male, y, (col * 2 * Math.PI) / columns), -20, 51)
        : -20;
    }
  }
  // Span individual pleats and belt loops without copying abrupt folds into
  // a smooth closure. A gentle upper envelope limits the effect of outliers.
  const lift = new Float32Array(dz.length);
  for (let row = min + 3; row <= max - 3; row++) {
    for (let col = 0; col < columns; col++) {
      let top = -20,
        total = 0;
      for (let i = -3; i <= 3; i++) {
        const a = (row + i) * columns;
        for (let j = -3; j <= 3; j++) {
          const d = dz[a + wrap(col + j)];
          top = Math.max(top, d - 0.37 * i * i - 0.8 * j * j);
          total += d;
        }
      }
      lift[row * columns + col] = top * 0.58 + (total * 0.42) / 49;
    }
  }
  return (x, y, z) => {
    const d = angle(x, z - 1000 * centerZ);
    const i = clamp(ring(y * 0.001), min + 3, max - 3.001);
    const r = Math.floor(i),
      c = Math.floor(d),
      t = d - c;
    const at = (v) => lift[v * columns + wrap(c)] * (1 - t) + lift[v * columns + wrap(c + 1)] * t;
    return at(r) * (r + 1 - i) + at(r + 1) * (i - r);
  };
}

function fitAccessory(model, q, unit, mounts, shift) {
  const a = q.attributes.POSITION;
  const p = stream(model, a);
  let k = 0;
  for (let i = 0; i < p.length / 3;) {
    // Apply one translation per rigid span. Keep the band flexible between
    // spans so that it can still seat against an asymmetric garment.
    const end = mounts?.[k]?.[0] === i ? mounts[k++][1] : i + 1;
    let x = 0,
      y = 0,
      z = 0;
    for (let j = i; j < end; j++) {
      x += p[j * 3];
      y += p[j * 3 + 1];
      z += p[j * 3 + 2];
    }
    const scale = unit * (end - i);
    const [dx, dy, dz] = shift(x / scale, y / scale, z / scale);
    for (; i < end; i++) {
      p[i * 3] += unit * dx;
      p[i * 3 + 1] += unit * dy;
      p[i * 3 + 2] += unit * dz;
    }
  }
  syncBounds(model.doc.accessors[a], p);
}

// The printed label has its own UV island below the palette. Mirroring
// the clip swaps the hardware too, but the lettering still reads forward.
function flipLabel(p, uv) {
  let lo = 1,
    hi = 0;
  for (let i = 0; i < uv.length; i += 2)
    if (uv[i + 1] > 0.05) {
      lo = Math.min(lo, uv[i]);
      hi = Math.max(hi, uv[i]);
    }
  for (let i = 0, j = 0; i < uv.length; i += 2, j += 3)
    if (uv[i + 1] > 0.05 && p[j] > 0) uv[i] = lo + hi - uv[i];
}

// Pick a clear attachment on each belt. Rotate the whole assembly rigidly
// between tangents before following the shirt or skirt underneath it.
function moveClip(model, q, male, unit, belt, side) {
  const p = stream(model, q.attributes.POSITION),
    normal = stream(model, q.attributes.NORMAL);
  function frame(u, y, d) {
    const [w, r, z] = waistBlock(male, y);
    const a = u / 140,
      c = Math.cos(a),
      s = Math.sin(a);
    return [
      (w + d) * s * unit,
      y * unit,
      (z + (r + d) * c) * unit,
      Math.atan2((r + d) * s, (w + d) * c),
    ];
  }
  for (const sign of side === "both" ? [-1, 1] : [side === "left" ? 1 : -1]) {
    let target;
    if (belt === "AccessoryWaist-Jacket") target = [129 * sign, 919, 29];
    else if (belt === "AccessoryWaist-Meridian" && sign < 0) target = [-127, 920, 17];
    else if (sign > 0) {
      if (belt === "AccessoryWaist-Transit") target = [47, 895, 16];
      else if (belt === "AccessoryWaist-Meridian") target = [13, 919, 16];
      else if (belt === "AccessoryWaist-Orbit") target = [42, 899, 14];
      else if (belt === "AccessoryWaist-Switchback") target = [127, 904, 13];
    }
    if (!target) continue;
    const [x, y, z, a] = frame(102 * sign, 904, 13),
      [X, Y, Z, b] = frame(...target);
    const c = Math.cos(b - a),
      s = Math.sin(b - a);
    for (let i = 0; i < p.length; i += 3) {
      if (sign * p[i] < 0) continue;
      const px = p[i] - x,
        pz = p[i + 2] - z,
        nx = normal[i],
        nz = normal[i + 2];
      p[i] = X + px * c + pz * s;
      p[i + 1] += Y - y;
      p[i + 2] = Z + pz * c - px * s;
      normal[i] = nx * c + nz * s;
      normal[i + 2] = nz * c - nx * s;
    }
  }
}

// Move the waist rasterizer up to the clavicles. Neck radii are smaller than
// its near plane so magnify them about the neck axis during projection.
function collarSurface(surface, scale) {
  const pos = surface.pos.slice();
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (pos[i] / scale) * 1.5;
    pos[i + 1] = pos[i + 1] / scale - 0.35;
    pos[i + 2] = (pos[i + 2] / scale + 0.024) * 1.5 + centerZ;
  }
  return { ...surface, pos };
}

function collarFit(field, male, id) {
  const at = (y, deg = 0) => {
    const r = Math.round(ring(y * 0.001 - 0.35)) * columns,
      c = Math.round((deg * columns) / 360);
    return (1000 / 1.5) * Math.max(field[r + wrap(c)], field[r + wrap(-c)]);
  };
  // Keep one clean oval over closed collars. The open lapels of a jacket
  // should overlap a snug choker like an open shirt over a necklace.
  const front = at(1298),
    side = at(1298, 90),
    back = at(1298, 180);
  const covered = front > 38;
  if (id === "AccessoryNeck-Velvet") {
    const dx = covered ? clamp(side + 2 - (male ? 48 : 37), 0, 20) : male ? 0 : -4;
    const f = covered ? clamp(front + 3 - (male ? 46 : 44), 0, 20) : male ? 0 : -5;
    const b = covered ? clamp(back + 3 - (male ? 46 : 44), 0, 16) : male ? -2 : -5;
    return (x, y, z) => {
      const r = Math.max(1, Math.hypot(x, z + 24));
      return [(dx * x) / r, 0, ((z + 24 < 0 ? b : f) * (z + 24)) / r];
    };
  }
  // Let the chain clear a raised collar or a thicker sweater by bridging
  // between the shoulder and breastbone. A discrete zipper or pocket must
  // not leave a corresponding kink in the ribbon.
  const shoulder = clamp((at(1284, 80) - 53) * 0.55, -3, 15);
  const upper = clamp(at(1225, 23) - (male ? 78 : 94), -4, 15);
  const lower = clamp(at(1140) - (male ? 124 : 158), male ? -6 : -2, 20);
  return (x, y, z) => {
    const turn = clamp((y - 1230) / 47);
    const front = clamp(z / 50);
    const fraction = clamp((1225 - y) / 68);
    const snug = id === "AccessoryNeck-Lanyard" && male ? 3 : 0;
    const depth = upper + (lower - upper) * fraction - snug;
    return [turn * shoulder * 0.41 * Math.sign(x), turn * shoulder, front * depth];
  };
}

export function fitSignatureGear(model, maps, rig, wear, garments, side = "right") {
  if (!wear) return;
  const belt = signatureBelt(wear.AccessoryWaist);
  const charm = wear.AccessoryCharm;
  const neck = /^AccessoryNeck-(Velvet|Compass|Lanyard)$/.test(wear.AccessoryNeck);
  if (!belt && !charm && !neck) return;
  const male = rig === "Rimor",
    unit = male ? 0.00117 : 0.001;
  const field = belt || charm ? new Float32Array(columns * rows) : null;
  const collar = neck ? new Float32Array(columns * rows) : null;
  const { doc } = model;
  const anchors = [];
  for (const mesh of doc.meshes)
    for (const q of mesh.primitives) {
      const mat = doc.materials[q.material],
        f = mat?.extras?.mazatFabric;
      const slot = f?.slot;
      if (
        slot === "AccessoryCharm" ||
        (belt && slot === "AccessoryWaist") ||
        (neck && slot === "AccessoryNeck")
      ) {
        anchors.push({ slot, key: f.key, q });
        continue;
      }
      const skin = /_Body_\d+_SKIN/.test(mat?.name);
      const upper = ["Tops", "InnerTop", "Onepiece"].includes(slot);
      if (!upper && !(field && (skin || slot === "Bottoms" || slot === "AccessoryWaist"))) continue;
      const { POSITION, TEXCOORD_0 } = q.attributes;
      const surface = {
        pos: stream(model, POSITION),
        uv: stream(model, TEXCOORD_0),
        index: stream(model, q.indices),
        visible: !skin && maps.has(q.material) ? coverage(maps.get(q.material)) : undefined,
      };
      if (field) project(field, surface, unit * 1000);
      if (collar && upper) project(collar, collarSurface(surface, unit * 1000), 1);
    }
  const at = field && heightMap(field, male);
  for (const { slot, key, q } of anchors) {
    const row = garments.find((row) => key === row.id + ".0");
    const mounts = row?.parts[0][rig].mounts;
    if (slot === "AccessoryNeck") {
      fitAccessory(model, q, unit, mounts, collarFit(collar, male, wear.AccessoryNeck));
      continue;
    }
    let pad = 0;
    if (slot === "AccessoryCharm") {
      const position = row?.side ?? side;
      if (position !== "right" && row?.id === "AccessoryCharm-Token")
        flipLabel(stream(model, q.attributes.POSITION), stream(model, q.attributes.TEXCOORD_0));
      moveClip(model, q, male, unit, wear.AccessoryWaist, position);
      pad = !belt
        ? -8
        : wear.AccessoryWaist === "AccessoryWaist-Switchback"
          ? 4
          : wear.AccessoryWaist === "AccessoryWaist-Jacket"
            ? 2
            : -2;
    }
    fitAccessory(model, q, unit, mounts, (x, y, z) => {
      const d = z - centerZ * 1000;
      const clearance =
        slot === "AccessoryCharm" && wear.AccessoryWaist === "AccessoryWaist-Jacket"
          ? clamp((919 - y) / 137) * 16
          : 0;
      // A rigid charm can straddle a shirt hem. Seat the clasp against
      // the fabric above it even when its lower half is over bare trousers.
      const lift = row?.id === "AccessoryCharm-Fox" ? Math.max(at(x, y, z), at(x, 892, z)) : at(x, y, z);
      const push = (lift + pad + clearance) / Math.max(1, Math.hypot(x, d));
      return [x * push, 0, d * push];
    });
  }
}
