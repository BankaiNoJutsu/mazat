import { abs, min, max, mix, clamp, ease, bell, lift } from "../shape.js";

// A crown guide drives a bevel, a broken contact line and a flat sliver of
// shade along ONE hand-combed path. Evaluate in head space, for continuity
// across separate locks, then bake in combRoots. No triplanar shader needed.
export function crownGuide(strokes, { indent = 1, ink = 1, extent = 0 } = {}) {
  const scale = extent ? 2 : 2.5,
    W = extent ? extent * 4 + 2 : 726,
    H = extent ? extent * 4 + 2 : 767,
    axis = extent ? extent * 2 : 363,
    origin = extent ? extent * 2 : 449;
  const total = W * H;
  const tone = new Float32Array(total),
    depth = new Float32Array(total);
  const best = new Float32Array(total),
    side = new Float32Array(total),
    along = new Float32Array(total);
  const mark = new Uint16Array(total),
    list = new Uint32Array(total);
  for (let n = 0; n < strokes.length; n++) {
    const [keys, opacity = 1, width = 1, lean = 1, hollow = 1, root = 0, peak = 0.3, stop = 1, cut = 0] =
      strokes[n];
    const count = keys.length / 2;
    const points = [];
    let length = 0,
      seen = 0;
    for (let j = 0; j < count - 1; j++) {
      const a = max(0, j - 1) * 2,
        b = j * 2,
        c = j * 2 + 2,
        d = min(count - 1, j + 2) * 2;
      const steps = max(3, Math.ceil(Math.hypot(keys[c] - keys[b], keys[c + 1] - keys[b + 1]) * 0.22));
      for (let i = j ? 1 : 0; i <= steps; i++) {
        const t = i / steps;
        const get = (k) => {
          const u = keys[a + k],
            v = keys[b + k],
            w = keys[c + k],
            x = keys[d + k];
          return v + 0.5 * t * (w - u + t * (2 * u - 5 * v + 4 * w - x + t * (3 * v - 3 * w + x - u)));
        };
        const x = get(0),
          y = get(1);
        if (points.length) {
          const p = points.at(-1);
          length += Math.hypot(x - p[0], y - p[1]);
        }
        points.push([x, y, length]);
      }
    }
    const pad = hollow ? 14 : 7,
      r2 = pad * pad;
    for (let k = 1; k < points.length; k++) {
      const [x0, y0, d0] = points[k - 1],
        [x1, y1, d1] = points[k],
        u = x1 - x0,
        v = y1 - y0;
      const inv = 1 / (u * u + v * v + 0.000001);
      const right = min(W - 1, axis + Math.ceil((max(x0, x1) + pad) * scale)),
        left = max(0, axis + Math.floor((min(x0, x1) - pad) * scale));
      const bottom = min(H - 1, origin + Math.ceil((max(y0, y1) + pad) * scale)),
        top = max(0, origin + Math.floor((min(y0, y1) - pad) * scale));
      for (let j = top; j <= bottom; j++) {
        const dy = (j - origin) / scale - y0;
        for (let i = left; i <= right; i++) {
          const dx = (i - axis) / scale - x0;
          const a = clamp((dx * u + dy * v) * inv);
          const x = dx - u * a,
            y = dy - v * a,
            d = x * x + y * y,
            ix = j * W + i;
          if (d > r2) continue;
          if (mark[ix] !== n + 1) {
            mark[ix] = n + 1;
            list[seen++] = ix;
          } else if (best[ix] < d) continue;
          best[ix] = d;
          side[ix] = u * dy - v * dx < 0 ? -1 : 1;
          along[ix] = mix(d0, d1, a) / length;
        }
      }
    }
    for (let j = 0; j < seen; j++) {
      const id = list[j],
        s = along[id];
      if (s >= stop) continue;
      const head = mix(root, 1, ease(0, min(peak, 8 / length), s)),
        out = ease(stop, max(peak, stop - 0.37), s);
      const f = head * out;
      const y = Math.sqrt(best[id]),
        x = y * side[id] * Math.sign(lean);
      const w = width * (0.32 + 0.47 * f) * (0.91 + 0.25 * ease(0.78, 0.15, s));
      const notch = 1 - 0.79 * (cut ? bell(s - cut, 0.034) : 0);
      const valley = 1 - ease(0.304 * w, 0.771 * w + 0.28, y);
      const ramp = lift(s, 0.001, peak, peak + 0.043, min(stop, peak + 0.335));
      const wing = abs(lean) * w * (0.53 + 5.93 * ramp);
      const facet = ease(wing + 0.75, wing - 0.28, x) * ease(-0.47, 0.13, x) * ramp;
      const light = bell(x + 1.2 * w + 2.75, 2.34 * w) * ramp;
      const shade =
        (0.282 * valley + 0.057 * bell(y, 2.47 * w)) * notch +
        0.118 * facet +
        0.024 * bell(x - 1.69, 3.7) -
        0.049 * light;
      tone[id] += opacity * shade * f;
      depth[id] += f * hollow * (3.27 * bell(y, 3.9 * w) - 1.52 * bell(x + 6.893, 6.39)) * ease(pad, pad - 4, y);
    }
  }
  // Only the two immutable fields are needed after the drawing pass.
  return (X, Z) => {
    const u = X * scale + axis,
      v = Z * scale + origin,
      i = Math.floor(u),
      j = Math.floor(v);
    if (i < 0 || i > W - 2 || j < 0 || j > H - 2) return { t: 0, d: 0 };
    const k = i + j * W,
      r = u - i,
      s = v - j;
    const get = (A) => mix(mix(A[k], A[k + 1], r), mix(A[k + W], A[k + W + 1], r), s);
    return { d: clamp(get(depth) * indent, -3.96, 6.9), t: clamp(get(tone) * ink, -0.109, 0.566) };
  };
}
