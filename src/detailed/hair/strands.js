import { bell, clamp, ease, mix, vec } from "./shape.js";

// The silk atlas has a rectangular island per lock. A row runs across
// the visible face of the lock, then returns along its underside.
function ribbon(p) {
  return !p.closed && !p.ink?.disk && p.m >= 4 && p.n >= 8 &&
    p.n + 1 === p.length && (p.m + 1) * 3 <= p.stride;
}

// Split a tapered wisp away from the combed surface. Use the final fitted
// rows, after hats, shoulders and spring binding, and share the parent's
// four weights at each row. The strip has a curved cross section.
export function splitLocks(parts, fitted, strength) {
  const locks = parts.filter(p => ribbon(p) && ["lock", "sheet"].includes(p.ink?.role) && p.ink.region !== "crest");
  if (!locks.length) return;
  const rows = locks.reduce((n, p) => n + p.length, 0);
  const count = fitted.position.length / 3 + 3 * rows;
  function expand(a, size) {
    const out = new a.constructor(size * count);
    out.set(a);
    return out;
  }
  const position = expand(fitted.position, 3), normal = expand(fitted.normal, 3);
  const skinIndex = expand(fitted.skinIndex, 4), skinWeight = expand(fitted.skinWeight, 4);
  const uv = expand(fitted.uv, 2);
  const Indices = count >= 65535 ? Uint32Array : Uint16Array;
  const index = new Indices(fitted.index.length + (rows - locks.length) * 12);
  index.set(fitted.index);
  let vertex = fitted.position.length / 3, at = fitted.index.length;
  const point = vec(), N = vec(), across = vec(), other = vec();
  for (const [id, p] of locks.entries()) {
    const side = id % 2 ? 1 : -1, phase = Math.sin(id * 4.7);
    const long = ["back", "tail"].includes(p.ink.region);
    const amplitude = (long ? 0.011 : 0.0055) * (1 + phase * 0.28) * strength;
    for (let j = 0; j <= p.n; j++) {
      const t = j / p.n, arch = Math.sin(Math.PI * t);
      const flow = ease(0.13, 0.94, t);
      const u = 0.5 + side * (0.10 + 0.25 * flow + 0.055 * Math.sin(6.28 * t + phase));
      const col = u * p.m, a = (p.start + j * p.stride) / 3 + Math.floor(col), f = col % 1;
      const k = a * 3;
      point.fromArray(position, k);
      across.fromArray(position, k + 3).sub(point);
      point.addScaledVector(across, f);
      N.fromArray(normal, k).lerp(other.fromArray(normal, k + 3), f).normalize();
      across.addScaledVector(N, -across.dot(N)).normalize();
      const width = (long ? 0.0022 : 0.0016) * strength * (0.025 + arch ** 0.72);
      const lift = amplitude * (0.65 * arch + 0.42 * flow) - 0.0006 * (1 - flow);
      point.addScaledVector(N, lift).addScaledVector(across, side * amplitude * flow * (1.1 + phase * 0.4));
      const src = a + Math.round(f);
      for (let c = -1; c <= 1; c++, vertex++) {
        other.copy(point).addScaledVector(across, c * width).addScaledVector(N, c ? 0 : width * 0.35)
          .toArray(position, vertex * 3);
        other.copy(N).addScaledVector(across, c * 0.54).normalize().toArray(normal, vertex * 3);
        skinIndex.set(fitted.skinIndex.subarray(4 * src, 4 * src + 4), 4 * vertex);
        skinWeight.set(fitted.skinWeight.subarray(4 * src, 4 * src + 4), 4 * vertex);
        uv[2 * vertex] = mix(uv[2 * a], uv[2 * a + 2], f + c * 0.36);
        uv[2 * vertex + 1] = uv[2 * a + 1];
        if (j && c < 1) {
          index.set([vertex - 3, vertex - 2, vertex, vertex, vertex - 2, vertex + 1], at);
          at += 6;
        }
      }
    }
  }
  return { position, normal, uv, skinIndex, skinWeight, index };
}

// Lay in broad masses first. The silhouette and a few tapering cuts
// define a clump. Keep its center quiet between the painted reflections.
function inkLock(data, offset, u, t, h, phase, shine, strength, fine) {
  const { sin, abs } = Math;
  const seed = sin(phase);
  const across = seed < 0 ? 1 - u : u;
  const twist = sin(phase + 4.4 * t);
  const width = 0.166 + 0.10 * twist + 0.14 * t;
  const cut = across + 0.06 * sin(t * 7.1 + phase);
  const acrossEdge = 1 - 2 * Math.min(u, 1 - u);
  const edge = ease(0.68, 1, acrossEdge);
  const fold = ease(width + 0.026, width, cut) * ease(0.12, 0.66, t);
  const fringe = ease(1.58, 1.505, h) * ease(1.37, 1.48, h);
  const baseShadow = 0.31 * ease(0.4, 0, t) + 0.19 * fringe + 0.11 * t;
  const stroke = bell(cut - width - 0.062 - 0.063 * twist, 0.012 + 0.01 * t) * bell(t - 0.57, 0.31);
  const fork = ease(0.029, 0.003, abs(cut - 0.72 + 0.094 * twist)) * ease(0.39, 0.92, t);
  const inner = bell(cut - 0.46 - 0.115 * twist - 0.096 * seed, 0.008 + 0.01 * t) * bell(t - 0.43, 0.252);
  const deep = ease(0.945, 0.998, acrossEdge) * ease(0.04, 0.24, t);
  const shadow = baseShadow + 0.41 * fold + 0.26 * edge + 0.36 * deep +
    fine * (0.48 * stroke + 0.36 * fork + 0.29 * inner);
  // A broken band of tapered, slightly slanted facets, at the same
  // height on adjacent locks. The second stroke catches the lower curl.
  const center = 1.565 + 0.008 * seed + 0.015 * (u - 0.5) * Math.cos(phase);
  const f = 3.4 * u + 0.35 * seed + 0.11 * sin(14 * u + phase);
  const tooth = 1 - 2 * abs(f - Math.floor(f) - 0.5);
  const d = h - center - 0.003 * tooth;
  const span = 0.003 + 0.009 * tooth ** 3 + 0.002 * sin(21 * u + phase);
  const chip = ease(span + 0.0016, span, abs(d)) * ease(0.07, 0.34, tooth);
  const satellite = bell(d + 0.015, 0.0023) * bell(across - 0.49, 0.125);
  const ribbon = bell(d, 0.027) * 0.16 + 0.61 * chip + 0.39 * satellite;
  const split = bell(cut - 0.83 + 0.038 * twist, 0.017) * bell(t - 0.53 - seed * 0.2, 0.18);
  const turn = bell(h - 1.401 - 0.044 * across, 0.013) * bell(cut - 0.71, 0.17);
  const high = bell(h - 1.626 - 0.027 * u + 0.004 * tooth, 0.006 + 0.006 * tooth) * bell(across - 0.4, 0.23);
  const catchLight = bell(cut - 0.49 - 0.115 * twist - 0.096 * seed, 0.012) * bell(t - 0.4, 0.19);
  const glint = shine * ((1 - edge) * (ribbon * (0.69 - 0.23 * seed) + 0.21 * high) +
    fine * (0.31 * split + 0.22 * catchLight) + 0.27 * turn);
  const warm = ease(15, 108, data[offset] - data[offset + 2]);
  const violet = ease(23, 155, data[offset + 2] - data[offset]);
  for (let c = 0; c < 3; c++) {
    const original = data[offset + c];
    const absorb = [0.48, 0.55, 0.34][c] + warm * [-0.21, 0.14, 0.19][c] + violet * [0.03, 0.1, 0.17][c];
    const bounce = (edge + 0.47 * fold) * [8, 1, 19][c];
    const pigment = original * (1 - absorb * shadow) + bounce;
    const highlight = [255, 250, 255][c] - warm * [0, 6, 33][c] - violet * [83, 20, 0][c];
    const color = pigment + (highlight - 0.81 * pigment) * glint;
    data[offset + c] = Math.round(clamp(mix(original, color, strength), 0, 255));
  }
}

// Comb the dye along the island, but place the broken reflection band
// at a shared height in head space so it crosses adjacent locks.
export function combDye(guide, pic, amount, shine, illustration = 0, accent, streaks = 0) {
  const { width, height, channels, data } = pic;
  const { uv, pos } = guide;
  if (!guide.paint.comb) return;
  for (const [id, p] of guide.parts.entries()) {
    if (!ribbon(p) || !["lock", "slip", "liner", "sheet"].includes(p.ink?.role)) continue;
    const first = p.start / 3, step = p.stride / 3;
    const x0 = Math.floor(width * uv[first * 2]), x1 = Math.floor(width * uv[(first + p.m) * 2]);
    const y0 = Math.floor(height * uv[first * 2 + 1]), y1 = Math.floor(height * uv[(first + step * p.n) * 2 + 1]);
    if (x1 <= x0 || y1 <= y0) continue;
    const phase = id * 2.39;
    // Carry the tip color up selected ribbons. Choose by part index in
    // the fitted guide so edits to length and motion cannot change locks.
    const streak = accent && streaks && p.ink.role === "lock" && p.ink.region !== "crest" &&
      Math.sin(phase) > 0.16;
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0), row = t * p.n, j = Math.min(p.n - 1, Math.floor(row));
      const root = 0.16 * ease(0.4, 0, t), tip = ease(0.65, 1, t);
      const sweep = 0.052 * Math.sin(5 * t + phase);
      const axis = 0.51 + 0.18 * Math.cos(phase) - sweep - 0.175 * t;
      const half = streak && (0.035 + 0.105 * streaks) * Math.sin(Math.PI * t) ** 0.68;
      for (let x = x0; x <= x1; x++) {
        const u = (x - x0) / (x1 - x0), col = u * p.m, i = Math.min(p.m - 1, Math.floor(col));
        const k = 3 * (first + j * step + i) + 1, next = k + 3 * step;
        const h = mix(mix(pos[k], pos[k + 3], col - i), mix(pos[next], pos[next + 3], col - i), row - j);
        const f = (u + sweep) * p.m + 0.18 * Math.sin(11 * u + phase + 3 * t);
        const wave = Math.sin(f * 2.35 + phase), fine = Math.sin(f * 7.8 - phase + wave);
        const edge = (2 * u - 1) ** 4;
        const groove = Math.max(0, wave + 0.19 * fine) ** 6;
        const shade = root + 0.22 * edge + 0.059 * groove + 0.037 * wave + 0.017 * fine +
          0.125 * bell(h - 1.535, 0.039) + 0.06 * tip;
        const d = h - 1.588 - 0.004 * wave - 0.002 * fine - 0.008 * Math.sin(phase);
        const band = 0.51 * bell(d, 0.008 + 0.004 * fine) + 0.15 * bell(d - 0.007, 0.023) +
          0.24 * bell(d + 0.013, 0.002) * Math.max(0, -wave);
        const light = shine * (1 - edge) * (band * (0.65 - 0.31 * wave) + 0.09 * Math.max(0, -fine) ** 6 * (0.5 + 0.5 * Math.sin(13 * t + phase + u)));
        const o = channels * (y * width + x);
        if (streak) {
          const dist = Math.abs(u - axis);
          const stripe = ease(half + 0.023, half - 0.005, dist);
          const echo = bell(u - axis - half - 0.064, 0.019) * bell(t - 0.51, 0.21);
          const coverage = streaks * (stripe + 0.53 * echo) * ease(0.05, 0.36, t) * ease(1, 0.89, t);
          for (let c = 0; c < 3; c++) {
            const dye = accent[c] * (0.83 + 0.13 * wave - 0.19 * edge);
            data[o + c] = Math.round(mix(data[o + c], dye, coverage));
          }
        }
        for (let c = 0; c < 3; c++) {
          const base = data[o + c];
          const value = base * (1 - shade * (1.11 - 0.19 * c)) + light * (255 - base * 0.65 + c * 9);
          data[o + c] = Math.round(clamp(mix(base, value, amount * (1 - 0.96 * illustration)), 0, 255));
        }
        if (illustration) inkLock(data, o, u, t, h, phase, shine, illustration, amount);
      }
    }
  }
}
