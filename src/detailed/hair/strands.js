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

// Comb the dye along the island, but place the broken reflection band
// at a shared height in head space so it crosses adjacent locks.
export function combDye(guide, pic, amount, shine) {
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
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0), row = t * p.n, j = Math.min(p.n - 1, Math.floor(row));
      const root = 0.16 * ease(0.4, 0, t), tip = ease(0.65, 1, t);
      const sweep = 0.052 * Math.sin(5 * t + phase);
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
        for (let c = 0; c < 3; c++) {
          const base = data[o + c];
          const value = base * (1 - shade * (1.11 - 0.19 * c)) + light * (255 - base * 0.65 + c * 9);
          data[o + c] = Math.round(clamp(mix(base, value, amount), 0, 255));
        }
      }
    }
  }
}
