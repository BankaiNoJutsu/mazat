import { raw, byId } from "../../base/catalog.js";
import { curls } from "../../base/groom.js";
import { vec, min, max, abs, clamp, ease, mix } from "../../shape.js";
import { widthSampler } from "../contourMap.js";

// Profiles measured across the two neutral Mazat heads, in mm. The
// same taper fits both, without a second painted shadow hanging below
// the temple. The element entering the head does not inflate with volume.
function profile(values, t) {
  const i = min(values.length - 2, max(0, Math.floor(t)));
  return mix(values[i], values[i + 1], clamp(t - i));
}
function barber(k, j, m, short) {
  const theta = (2 * Math.PI * k) / m,
    a = (min(k, m - k) * 360) / m;
  const arch = profile(
    [0, 0, 1, 3, 6, 11, 18, 27, 39, 51, 61, 66, 68, 68, 65, 40, 61, 76, 80, 105, 105, 105, 105, 105, 105],
    a / 7.5,
  );
  const outer = ease(122, 154, a);
  const y0 = 1474 + arch - (short ? 0 : 4),
    y1 = mix(1564 + 14 * ease(20, 89, a), 1601, outer);
  const y = mix(y0, y1, max(0, (j - 2) / 14)) + (j === 0 ? 3.1 : j === 1 ? 0.7 : 0);
  const back = profile([74, 82, 89, 95, 99, 103, 105, 106, 107, 107, 106, 104, 102, 99, 94, 87], (y - 1470) / 10);
  const width = profile([69, 77, 82, 87, 91, 94, 96, 97, 98, 98, 97, 96, 94, 91, 86, 79], (y - 1470) / 10);
  const front = profile([90, 94, 98, 100, 102, 103, 105, 106, 107, 108, 107, 105, 103, 98], (y - 1480) / 10);
  const phi = a / 15;
  const fit = mix(width, back, profile([1, 0.82, 0.58, 0.52, 0.41, 0.11, -0.1, 0, 0], phi));
  const taper = (1 - ease(1, 7, j)) * (3.82 * ease(72, 31, a) + 2.94 * outer);
  const r =
    mix(fit, front, ease(101, 151, a)) +
    (j === 0 ? -8 : j === 1 ? -3 : j === 2 ? 0.93 : 1.99 + 1.75 * ease(4, 15, j)) +
    outer * 1.54 -
    taper;
  return vec(-Math.sin(theta) * r, y, -32 - Math.cos(theta) * r);
}
export function coilSize(mesh, values) {
  const free = clamp((values.hairVolume || 0) / 100, -1, 1),
    height = clamp((values.hairLength || 0) / 100, -1, 1);
  if (!free && !height) return mesh;
  const {
    pos: p,
    normal: n,
    parts: [part],
  } = mesh;
  for (let j = 0; j <= part.n; j++) {
    const open = ease(12, 35, j),
      length = ease(17, 42, j);
    const x = 1 + open * free * (free > 0 ? 0.139 : 0.067),
      z = 1 + open * free * (free > 0 ? 0.126 : 0.058);
    for (let i = part.stride * j; i < (j + 1) * part.stride; i += 3) {
      p[i] *= x;
      p[i + 2] = (p[i + 2] + 0.032) * z - 0.032;
      p[i + 1] += height * 0.012 * length;
      const nor = vec(n[i] / x, n[i + 1], n[i + 2] / z).normalize();
      nor.toArray(n, i);
    }
  }
  return mesh;
}
// Keep the two existing cuts' shaped hairlines. Their rings begin inside
// the skull and meet at the pole. The UV seam lives under the back fade.
// All the clumps are formed in 3D, without a repeating painted curl tile.
export function coilShape(h, id) {
  const who = byId(h.locks.AllHair),
    short = id === 4;
  const source = curls(raw(who.id), who).pos;
  const m = 148,
    n = 62,
    joint = m * n;
  if (source.length !== 3 * (joint + 1)) throw Error("Coil source layout changed");
  const at = (k, j) => (j === n ? joint : j * m + ((k + 74 + m) % m));
  const point = (k, j) =>
    vec()
      .fromArray(source, 3 * at(k, j))
      .multiplyScalar(1000);
  const rows = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: m }, (_, k) => {
      const a = point(k, j);
      if (j <= 10) return barber(k, j, m, short);
      // Low pass the very fine grain of the previous mesh. Increase the
      // angular support near the pole, where the spacing gets tighter.
      const t = ease(8, 19, j),
        w = 2 + Math.floor(6 * ease(45, 62, j));
      const b = vec();
      let total = 0;
      for (let l = -2; l <= 2; l++)
        for (let i = -w; i <= w; i++) {
          const weight = (w + 1 - abs(i)) * (3 - abs(l));
          b.addScaledVector(point(k + i, Math.min(n, j + l)), weight);
          total += weight;
        }
      const upper = a.lerp(b.multiplyScalar(1 / total), 0.94 * t);
      if (j >= 22) return upper;
      return barber(k, j, m, short).lerp(upper, ease(10, 22, j));
    }),
  );
  const pole = rows[n].reduce((a, b) => a.add(b), vec()).multiplyScalar(1 / m);
  // Do not offset along the old cut’s noisy normals near the pole.
  // Average each tight ring into an ellipse before building the curls.
  for (let j = 34; j < n; j++) {
    const row = rows[j],
      t = ease(34, 52, j);
    const mean = row.reduce((a, b) => a.add(b), vec()).multiplyScalar(1 / m);
    const rx = 0.5 * (row[111].x - row[37].x),
      rz = 0.5 * (row[74].z - row[0].z);
    for (let k = 0; k < m; k++) {
      const a = (Math.PI * 2 * k) / m;
      row[k].lerp(vec(pole.x - rx * Math.sin(a), mean.y, pole.z - rz * Math.cos(a)), t);
    }
  }
  pole.y = rows[n - 1][0].y + (short ? 0.02 : 0.085);
  const P = (i, j) => (j >= n ? pole : rows[max(0, j)][(i + m) % m]);
  const normal = (Q, i, j) => {
    const k = Q(i + 1, j)
        .clone()
        .sub(Q(i - 1, j)),
      l = Q(i, j + 1)
        .clone()
        .sub(Q(i, j - 1));
    const axis = k.cross(l).normalize();
    if (Q === P && j > 40) axis.lerp(vec(0, 1, 0), ease(40, 62, j) * 0.81).normalize();
    return axis;
  };
  const offsets = [],
    radiance = new Float32Array((m + 1) * (n + 1));
  // Poisson spacing is measured on the surface. Large locks can span
  // multiple rows on the curved top, unlike a latitude-aligned stamp.
  let seed = short ? 1073 : 74223;
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) + 0.5) / 4294967296;
  const sizes = short ? [13.9, 18.9] : [17, 24];
  for (let k = 0; k < 4500; k++) {
    const i = Math.floor(rand() * m),
      j = Math.floor(10 + rand() * 53),
      p = P(i, j);
    const size = mix(sizes[0], sizes[1], rand()) * (0.73 + 0.27 * ease(11, 26, j));
    if (offsets.some((b) => p.distanceToSquared(b.p) < (0.48 * (size + b.r)) ** 2)) continue;
    const ax = (rand() - 0.5) * 2,
      ay = rand(),
      d = vec(0.73, ax, -0.7)
        .cross(j === n ? vec(0, 1, 0) : normal(P, i, j))
        .normalize();
    offsets.push({ p, r: size, a: short ? 2.5 + 2.8 * ay : 4.8 + 4.22 * ay, d, bend: rand() * 0.91 - 0.455 });
  }
  const turns = [];
  for (let j = 0; j <= n; j++) {
    const row = [];
    for (let k = 0; k < m; k++) {
      const p = P(k, j),
        axis = j === n ? vec(0, 1, 0) : normal(P, k, j);
      let peak = 0,
        relief = 0;
      const core = ease(short ? 15 : 13, short ? 30 : 24, j);
      if (core > 0)
        for (const bud of offsets) {
          const dist = p.distanceToSquared(bud.p),
            r2 = bud.r ** 2;
          if (dist > r2 * 1.65) continue;
          const b = bud.d.dot(p) - bud.d.dot(bud.p),
            u = (dist - 0.26 * b * b) / r2;
          const v = clamp(1 - u);
          const g = bud.a * Math.sqrt(v) * v * (1 + (bud.bend * b) / bud.r);
          const h = max(0, 1 - abs(g - peak) / 1.37);
          peak = max(g, peak) + 0.3425 * h * h * (g > 0);
          relief = max(relief, v);
        }
      const weight = short ? 1.8 : 3.9;
      const height = core * (peak - weight);
      const depth = core * (0.76 * relief + 0.24 * clamp(peak / (short ? 5 : 9)));
      radiance[j * (m + 1) + k] = depth;
      row.push(p.clone().addScaledVector(axis, height));
    }
    radiance[j * (m + 1) + m] = radiance[j * (m + 1)];
    turns.push(row);
  }
  const Q = (k, j) => turns[max(0, min(n, j))][(k + m) % m];
  const high = vec(),
    base = vec();
  // One normal for every copy of the pole, and one seamlessly joined rim.
  for (let k = 0; k < m; k++) {
    high.add(normal(Q, k, n - 1));
    base.add(normal(P, k, n - 1));
  }
  high.normalize();
  base.normalize();
  for (let j = 0; j <= n; j++)
    for (let k = 0; k <= m; k++) {
      const p = Q(k, j);
      const broad = j === n ? base : normal(P, k, j),
        lobed = j === n ? high : normal(Q, k, j);
      const v = lobed
        .clone()
        .lerp(broad, short ? 0.343 : 0.275)
        .normalize();
      h.pos.push(p.x, p.y, p.z);
      h.nor.push(v.x, v.y, v.z);
      if (k < m && j < n) {
        const a = j * (m + 1) + k,
          c = a + m + 1;
        h.faces.push(a, a + 1, c);
        if (j < n - 1) h.faces.push(a + 1, c + 1, c);
      }
    }
  h.parts.push({
    start: 0,
    m,
    n,
    length: n + 1,
    stride: 3 * (m + 1),
    name: "curl dome",
    width: 628,
    height: 314,
    closed: false,
    back: 0,
    ink: { static: true, place: "head", rate: 1 },
    radiance,
  });
}
function curlInk(short) {
  return {
    layout() {},
    bottom: 1478,
    protect: true,
    region: (g, p) => {
      const depth = widthSampler(p, p.radiance);
      return {
        layer: () => 0,
        edge: (e, u, v, y) =>
          max(
            0.845 * ease(0.19, 0.35, v),
            0.19 * ease(0.07, 0.194, v),
            0.963 * ease(0.32, 0.88, e) * ease(0.13, 0.26, v),
          ),
        shade: (d, x, y, z, u, v) => {
          const crown = ease(0.082, short ? 0.442 : 0.35, v);
          const curl = depth(u, v, false),
            ramp = ease(0.98, 0.31, v);
          const valley = (1 - ease(0.19, 0.69, curl)) * crown;
          const fade = (0.32 + 0.26 * ease(-92, -108, z)) * ease(0.241, 0.059, v) * ease(42, -21, z);
          return (
            d * 0.64 +
            0.195 * (1 - crown) +
            0.062 * ramp -
            0.066 * ease(1593, 1649, y) -
            fade +
            0.188 * valley -
            0.072 * ease(0.658, 0.962, curl) +
            0.065 * ease(1568, 1496, y)
          );
        },
      };
    },
  };
}
export const coils = { 4: curlInk(true), 5: curlInk(false) };
