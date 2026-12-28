import { vec, unit, radial, ease, sin, cos, abs, bell, lift, max, sqrt } from "../shape.js";
import { fil, seed } from "./brush.js";

// At the part, the locks belong to one broad surface. Change positions,
// normals and the painted flow together in head space before atlas
// packing. The merge stops above the temple, preserving separate tips.
export function parting(h, o = {}) {
  h.crown = { x: 0, z: -25, sd: 71, vol: 0, drift: 0, turn: 0, bow: 0, bias: 1, strength: 1, style: "soft", ...o };
}
function formula(o) {
  const { x, z, sd, drift, turn, bow, style, bias, strength } = o,
    r = seed(sd * 83);
  const run = o.run ?? 0;
  const fringe = o.front ?? (style === "open" ? 0.54 : style === "fringe" ? 1.084 : 0.78);
  const fin = o.fin ?? 0;
  const fork = o.fork ?? 0;
  const glance = sd % 2 ? 1 : -1;
  const inc = o.long ?? (style === "fringe" ? 0.763 : 1);
  const split = style === "open" ? 1.2 : style === "brushed" ? 0.64 : 1;
  const waves = (o.ridge ?? 0.32) * sd * 0.074;
  const origin = z + 0.21 * run;
  const where = (Z) =>
    x +
    (Z - origin) * (0.006 * drift + turn) +
    bow * bell(Z - origin - 22, 54) +
    0.91 * sin((Z - origin) * 0.16 + waves);
  const rows = [[], []];
  for (let k of [0, 1]) {
    const s = k * 2 - 1;
    let q = origin - (s === 1 ? 36 : 29) * inc;
    const cnt = style === "brushed" ? 3 : style === "fringe" ? 2 : s > 0 ? 4 : 3;
    for (let j = 0; j < cnt; j++) {
      const n = j === cnt - 1 ? 1 : 0;
      const v = j / (cnt - 1);
      const a =
        (j === cnt - 1 ? origin + (s === 1 ? 37 : 32) * inc : q + 10 * r()) +
        (o.forkSpacing || 0) * (s * 7 + 3.47 * sin(sd * 2.741 + j * 1.682 + s));
      const b = -0.777 + 0.33 * r() + v * 0.097 + (o.sweep ?? 0) + 0.114 * s;
      const c = 0.00836 * (r() - 0.48);
      const w = (0.73 + r() * 0.82) * (1 + 0.49 * n);
      rows[k].push({
        z0: a,
        b,
        c,
        w,
        d: (13 + r() * 12 + n * 9) * bias,
        l: (36 + 28 * r()) * bias,
        i: j,
        h: 0.026 * r() + 0.011,
      });
      q += (83 * inc) / (cnt - 1) - 0.72;
    }
  }
  const flow = (X, Z) => {
    const dx = X - where(Z);
    const S = dx >= 0 ? 1 : -1;
    const x = abs(dx);
    const med = lift(Z, origin - 72 * inc, origin - 24 * inc, origin + 39 * inc, origin + 67 * inc);
    const m = bell(dx, 1.48),
      outer = bell(dx, 9.7);
    const u = rows[dx >= 0 ? 1 : 0];
    const v = Z + 0.02 * x;
    let depth = 0,
      crease = 0;
    if (x < 103 * max(1, bias)) {
      for (let j = 0; j < u.length; j++) {
        const { z0, b, c, w, d, l, h } = u[j];
        if (x > l) continue;
        const a = z0 + x * (b + x * c);
        const D = v - a;
        if (abs(D) > 16) continue;
        const end = ease(l, l * 0.413, x);
        const f = ease(d, 0, x);
        const t = lift(x, 0.0, 1.4, d * 0.29, d);
        const L = (0.65 + 0.51 * w) * (0.74 * t + 0.42 * f + 0.121);
        depth +=
          end *
            (0.207 * ease(L + 0.329, L * 0.56, abs(D)) + 0.209 * ease(0.737, 0.322, abs(D)) * (0.819 * f + 0.181)) +
          t * 0.064 * ease(0.71 + 0.24 * w, 0, abs(D - 1.16 - 1.3 * t)) +
          0.043 * bell(D, 2.7) * end +
          end * (0.084 * bell(D - 2.72, 3) * f - h * bell(D + 5.23, 3.3));
        crease += end * 0.98 * bell(D, 4.2) * (0.65 + 0.56 * f);
      }
    }
    const brushBreak = o.forkSpacing ? 1 - 0.421 * bell(Z - origin + 4 + 13 * sin(sd), 11.1) : 1;
    const mark = (0.179 * m + 0.066 * outer + 0.291 * ease(0.79, 0.264, x)) * med * brushBreak + depth;
    const trough = (3.48 * bell(dx, 6.8) + 1.049 * outer) * med + crease * 0.9;
    const brush = Z - x * 0.076 + 0.61 * sin(0.044 * x) + 12 * cos(0.028 * Z) * sin(x * 0.017);
    const waved = 0.82 * cos(brush * 0.09 + 0.5 * S) + 0.537 * sin(brush * 0.232 + S) + 0.2 * cos(0.41 * brush + S);
    const side = lift(x, 6, 26, 73, 116) * lift(Z, origin - 115, origin - 49, origin + 51, origin + 102);
    const brushTone = (0.016 * waved + 0.028 * ease(0.68, 1.23, waved - 0.11)) * side;
    // Tapered seam at the change of comb direction over the bangs.
    // Split the lit and unlit sides, leaving small breaks near the part.
    const a = origin + 40 * inc;
    const direction = S === glance ? 1 : 0.78;
    const ridge = Z - a + (0.344 + fin * S) * x + 0.00091 * x * x - 3.38 * sin(x * 0.074 + S * 0.096);
    const f = lift(x, -3, 7, 53 + 21 * direction, 107);
    const crest = lift(x, 0, 22, 44, 89) * fringe;
    const band =
      (0.207 * ease(1.416, 0.37, abs(ridge)) +
        0.049 * bell(ridge + 1, 6.6) +
        0.069 * ease(5, 1, abs(ridge + 1.93)) * ease(57, 6, x)) *
      f;
    const trail = ridge + 5.3 + 9.2 * sin(0.039 * x);
    const reed = lift(x, 1, 11, 29, 59);
    const line = (S === glance ? 0.091 : 0.174) * ease(1.03, 0.324, abs(trail)) * 0.8 * reed;
    const light = -0.051 * bell(ridge - 4.63, 4.73) * f;
    const fall = lift(Z, origin + 32, origin + 51, origin + 92, origin + 124);
    const pv = x - ((Z - a) * (0.34 + 0.31 * direction + fork) + 0.00331 * (Z - a) ** 2);
    const pull = (0.168 * ease(1.63, 0.43, abs(pv)) + 0.055 * bell(pv + 1.567, 3.18)) * fall;
    // Two fine divisions turn away from the part. They continue as
    // soft tapered lines where the back curtain enters the crown.
    const gate = lift(Z, origin - 127, origin - 99, origin - 40, origin - 13);
    const lag = origin - Z;
    const path0 = x - lag * (S === glance ? 0.29 : 0.437) + 0.00083 * lag * lag + 3.21 * sin(lag * 0.058 + S);
    const path1 = x - lag * (S === glance ? 1.21 : 1.477) - 4.6 - 0.001727 * lag * lag + 1.88 * sin(lag * 0.099);
    const dip =
      (0.177 * ease(1.38, 0.39, abs(path0)) + 0.089 * bell(path0 + 2.2, 3.1)) * gate +
      (0.149 * ease(1.35, 0.46, abs(path1)) + 0.044 * bell(path1 - 3.9, 4.41)) * lift(lag, 14, 38, 54, 84);
    const d =
      trough * split +
      0.884 * side * waved +
      fringe * f * 1.6 * bell(ridge, 5.4) -
      1.294 * crest * bell(ridge - 9, 8.61);
    return {
      d,
      t:
        mark * 0.89 * strength * split +
        (!o.noPatch ? dip * 0.91 : 0) +
        brushTone +
        fringe * (band + line + light) +
        pull,
    };
  };
  return flow;
}
export function combine(h) {
  if (!h.crown) return;
  const { pos: P, nor: N } = h,
    { vol, x: part } = h.crown,
    flow = h.crown.flow ?? formula(h.crown);
  const blend = h.crown.blend ?? 1,
    power = h.crown.power ?? 1;
  const shell = !h.crown.noPatch;
  const until = h.crown.end ?? (shell ? 1586 : 1602);
  const binding = h.crown.bound,
    reach = binding ? (h.crown.frontGate ?? -94) : shell ? -308 : -169;
  const Y = 1552,
    R = 122.93 + vol;
  const yTest = (y) => ease(until, until + 59, y);
  // Single smooth quad patch over the radial cap. The rim submerges
  // under the outer locks at varied heights along the head.
  const patch = (u, v) => {
    if (shell) {
      const a = (2 * u - 1) * 1.33,
        b = (2 * v - 1) * 1.322;
      const X = (119 + (h.crown.side || 0)) * sin(b) * cos(a);
      const Z = 135.13 * sin(a) - 28,
        Y = 1552 + R * cos(a) * cos(b);
      const p = vec(X, Y, Z);
      const rad = radial(p);
      const gate = (z) => ease(30, -33, z);
      const join = gate(Z);
      const falloff = ease(1667 - 8 * join, 1601 - 13 * join, Y);
      const variegated =
        lift(Y, 1574, 1601, 1637, 1665) * join * (2.71 * sin(0.11 * X + 0.021 * Z) + 1.13 * cos(0.063 * X));
      const vg = ease(1631, 1661, Y);
      const f = flow(X, Z);
      const ripple =
        (1.12 * sin(0.092 * Z + 0.89 * b) + 0.548 * cos(0.125 * X + sin(0.063 * Z))) * (0.16 + 0.54 * vg);
      if (h.crown.loft) {
        // Let the combed crown meet each outer lock on a tangent. Taper
        // after the turn, so the ring where the lining ends is never felt
        // as a horizontal pinch above the temples.
        const { gain = 0, side = 0, front = 0, rear = 0, depth = 1, low = 1570, high = 1622 } = h.crown.loft;
        const around = rad.x ** 2;
        const back = join * rad.z ** 2;
        const shelf =
          (h.crown.loft.bend || 0) *
          ease(0.29, 0.77, rad.z) *
          ease(0.04, 0.54, abs(rad.x)) *
          ease(0.75, 0.4, rad.y);
        const gap = around * side + rear * back + front * max(0, rad.z) ** 2 + shelf;
        const lip = ease(high, low, Y);
        const swell = (2.8 + gain) * rad.y ** 2 + gap;
        p.addScaledVector(rad, swell + 1.01 + variegated * 0.158 + ripple * 0.376 - f.d * depth - 20 * lip ** 1.94);
      } else
        p.addScaledVector(
          rad,
          vg * 1.872 +
            1.46 -
            falloff * 21 +
            variegated +
            ripple -
            f.d * 0.921 -
            (binding ? 18 * ease(-26, reach, Z) : 0),
        );
      // The lower corners of the crown sheet can otherwise project past
      // the face between open bangs. Fold the shared underlay inward,
      // preserving all outer fringe shapes.
      if (h.crown.clearBrow && !h.crown.exposed) {
        const t = ease(17, 69, Z) * (h.crown.loft?.fringe ? ease(1627, 1570, Y) : ease(1642, 1590, Y));
        p.z -= t * 24.5;
        p.x *= 1 - 0.08 * t;
      }
      if (h.crown.exposed) {
        const t = ease(22, 63, Z) * ease(1644, 1589, Y);
        p.z -= t * 32;
        p.x *= 1 - 0.141 * t;
      }
      return p;
    }
    const a = (2 * u - 1) * 1.04,
      b = (2 * v - 1) * 1.172;
    const X = 119 * sin(b) * cos(a),
      Z = 133 * sin(a) - 28,
      Y = 1552 + R * cos(a) * cos(b);
    const p = vec(X, Y, Z);
    const f = flow(X, Z);
    const shadow = 14 * max(ease(0.276, 0.795, abs(a)), ease(0.334, 0.894, abs(b)));
    const top = lift(Y, 1640, 1668, 1692, 1704);
    const wiggle = 1.51 * sin(0.074 * Z + 1.17 * b) + 0.871 * cos(0.106 * X + 0.424 + sin(0.037 * Z));
    const fld = top * max(0.0, 1 - 0.54 * bell(X - part, 9));
    p.addScaledVector(
      radial(p),
      -shadow + fld * (3.07 + 0.38 * wiggle) - f.d * 0.982 - (binding ? 18 * ease(-26, reach, Z) : 0),
    );
    return p;
  };
  if (!h.crown.noPatch)
    h.surface("root satin", 46, 50, patch, {
      ink: {
        place: "head",
        rate: 1.4,
        root: 0.0,
        end: 0.03,
        mass: 0,
        left: 0.0,
        right: 0.0,
        weight: 0.0,
        contrast: 0.08,
        edge: 0.064,
        fuse: { flow, until, blend, reach, shell },
      },
      tension: 0.12,
      align: (p, u, v, b, N) => N.lerp(radial(p), h.crown.normal ?? 0.56).normalize(),
    });
  for (const { name, start, stride, length, ink } of h.parts) {
    let active = false;
    if (name === "root satin" || ink.skip || ink.pivot || ink.free || /^(spring|wisp spring|outside)/.test(name))
      continue;
    for (let j = start; j < start + stride * length; j += 3) {
      const x = P[j],
        y = P[j + 1],
        z = P[j + 2];
      if (y <= until - (shell ? 21 : 0)) continue;
      const rear = shell ? ease(39, -35, z) : 0;
      const angle = (shell ? ease(until - 21 * rear, 1658 - 21 * rear, y) : yTest(y)) * power * ease(reach, -25, z);
      const cx = x / (119 + (h.crown.side || 0)),
        cy = (y - Y) / R,
        cz = (z + 28) / (z > -28 ? 131.25 : 135.25);
      const dist = sqrt(cx * cx + cy * cy + cz * cz);
      if (dist < 0.813 || dist > 1.228) continue;
      const focus = angle * ease(0.813, 0.979, dist) * ease(1.228, 1.105, dist);
      const q = flow(x, z);
      const bulk = 1.0 + max(0, dist - 1) * 0.19;
      let where = focus * ((bulk - dist) * R * 0.732 - 0.919 * q.d);
      if (shell) {
        where -= 1.79 * focus * ease(1637 - 14 * rear, 1668 - 21 * rear, y);
      } else {
        // Hide the leading edges of the sewn-in fringe under the crown.
        // Otherwise their back faces can project a row of short black lines
        // even with outline width nearly zero.
        const q = ease(1652, 1674, y) * ease(38, 11, z - 0.106 * abs(x));
        where += name.startsWith("silk pull") ? 3.4 * q : -1.9 * q;
      }
      const n = unit(cx, cy, cz);
      P[j] += n.x * where;
      P[j + 1] += n.y * where;
      P[j + 2] += n.z * where;
      const normal = vec(N[j], N[j + 1], N[j + 2]);
      let k = focus * (h.crown.smooth ?? 0.907);
      if (normal.dot(n) < -0.42) k = 0.0;
      normal.lerp(n, k).normalize();
      N[j] = normal.x;
      N[j + 1] = normal.y;
      N[j + 2] = normal.z;
      active = true;
    }
    if (active) ink.fuse = { flow, until, blend, reach, shell };
  }
}

// Lift a few locks off the continuous surface. A fine raised crest gives
// the profile life. The loft always starts beneath the part.
export function flick(h, s, o = {}) {
  const { x = 0, z = 2, volume = 0, weight = 1, fore = 0, label = "lick" } = o;
  const r = (u, v, w) => [x * s + u, v + volume, z + w];
  const X = x * s;
  fil(
    h,
    label + s,
    [
      [...r(-1, 1668, 2), 1.63, 0.9, 0.056, 1, 0.2],
      [...r(10, 1678 - 0.108 * X, 4), 2.17 * weight, 1.41, 0.14, 1, 0.14],
      [...r(24, 1682.6 - 0.136 * X, 5 + fore * 0.15), 2.46 * weight, 1.54, 0.24, 1, 0.17],
      [...r(43, 1679 - 0.357 * X, 5 + fore * 0.45), 2.13 * weight, 1.21, 0.44, 0.98, 0.22],
      [...r(60, 1665 - 0.492 * X, 4 + fore * 0.68), 1.65 * weight, 1.18, 0.71, 0.91, 0.22],
      [...r(72, 1642 - 0.61 * X, -3 + fore), 0.84 * weight, 0.65, 0.839, 0.72, 0.14],
      [...r(75, 1637 - 0.61 * X, -9 + fore), 0.11, 0.07, 0.826, 0.583, 0.12],
    ],
    { mirror: s, n: 22, m: 5, shine: 0, ink: { skip: true, weight: 0.289, edge: 0.426, contrast: 0.293 } },
  );
}
