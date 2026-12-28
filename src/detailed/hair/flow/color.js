import { paintColor as oldColor, paintMap as oldMap } from "../base/paint.js";
import { dipDye, fadeRamp, rgb } from "../base/ink.js";
import { ambient } from "../base/visibility.js";
import { mix, abs, min, max, clamp, ease, bell, lift, path } from "./shape.js";

// Unwrap each shaped patch with a genuine underside. Width and length are
// measured in model space, with extra resolution at the face and roots.
const g = 7;
function pack(parts) {
  const R = 2048,
    step = 4,
    ridge = new Uint16Array(R / step);
  const tiles = parts
    .map((el) => {
      const { width, height, back, ink } = el;
      const side = back ? (ink.back ?? 0.39) : 0;
      const rate = ink.rate ?? 1;
      return { el, side, w: max(26, width * rate * (1 + side) * 2.54), h: max(35, height * rate * 2.38) };
    })
    .sort((a, b) => b.h - a.h);
  function attempt(d) {
    ridge.fill(0);
    for (const p of tiles) {
      const span = min(R / step, Math.ceil((2 * g + p.w * d) / step)),
        height = Math.ceil(2 * g + p.h * d);
      let ix = 0,
        y = Infinity;
      for (let start = 0; start <= ridge.length - span; start++) {
        let t = 0;
        for (let j = start; j < start + span; j++) {
          t = max(t, ridge[j]);
          if (t >= y) break;
        }
        if (t < y) {
          ix = start;
          y = t;
          if (t === 0) break;
        }
      }
      p.x = ix * step + g;
      p.y = y + g;
      p.W = span * step - 2 * g - 1;
      p.H = height - 2 * g - 1;
      p.U = p.side ? Math.round(p.W / (1 + p.side)) : p.W;
      ridge.fill(y + height, ix, ix + span);
    }
    return max(...ridge);
  }
  let lo = 0.06,
    hi = 2.4;
  for (let k = 0; k < 8; k++) {
    const d = (lo + hi) * 0.5;
    if (attempt(d) <= R) lo = d;
    else hi = d;
  }
  if (attempt(lo) > R) throw Error("Could not arrange paint islands");
  return { tiles, R };
}
// The silhouette gets a dyed line. The common plane stays open and only
// the tucks have strong pigment. No view-dependent lighting baked in.
function palette(hex, strength, shine) {
  const [r, g, b] = rgb(hex),
    v = r * 0.26 + g * 0.62 + b * 0.12,
    hi = max(r, g, b),
    lo = min(r, g, b);
  const sat = ease(37, 204, hi - lo),
    white = ease(193, 243, v),
    dark = ease(116, 26, v);
  const base = [r, g, b].map(
    (c, j) => mix(c, v, 0.045 + sat * 0.15) + dark * [32, 33, 39][j] - white * [7, 6, 2][j] + [2, 1, 2][j],
  );
  const light = base.map((c, k) =>
    min(255, c + (1 + 0.225 * dark) * [58, 58, 65][k] + (v - c) * 0.144 + white * [0, 1, 2][k]),
  );
  const shade = base.map((c, k) =>
    max(
      k === 2 ? 9 : 5,
      c * ([0.39, 0.31, 0.4][k] + 0.116 * white - 0.078 * dark) + [0, 0, 5][k] + [0, 9, 18][k] * white,
    ),
  );
  const lut = new Uint32Array(256 * 72);
  for (let j = 0; j < 72; j++) {
    const z = j / 71;
    const cool = ease(0.52, 1, z),
      hue = 0.6 * sat + 0.45 * dark;
    const warm = bell(z - 0.31, 0.29),
      tap = lift(z, 0, 0.14, 0.68, 1);
    const depth = dark * (4 - 7 * z),
      tint = [
        warm * (4 + 4 * dark) - 0.5 + cool * (3 * hue - 1) + depth,
        warm * 3 - 0.75 + cool * (dark * 4 - 1.5) + depth,
        2 + 3 * tap + cool * (8 - 2 * white + dark * 4) + depth,
      ];
    for (let i = 0; i < 256; i++) {
      const q = (i - 154) / 154,
        amp = q < 0 ? -q * strength * (1 + 0.163 * dark * (1 + q)) : q * shine * (1 + 0.122 * dark);
      const end = q < 0 ? shade : light;
      const col = base.map((a, j) => Math.round(clamp(mix(a, end[j], amp) + tint[j], 0, 255)));
      lut[256 * j + i] = col[0] + (col[1] << 8) + (col[2] << 16) + 0xff000000;
    }
  }
  return lut;
}
export function paintColor(data, hex, strength = 1, shine = 1, tips, reach) {
  if (!data?.comb) return oldColor(data, hex, strength, shine, tips, reach);
  const { width, height, tone, depth, gradient } = data;
  const bytes = new Uint32Array(tone.length),
    a = palette(hex, strength, shine);
  if (!tips || tips === hex) {
    for (let i = 0; i < bytes.length; i++) bytes[i] = a[tone[i] + 256 * depth[i]];
  } else {
    const b = palette(tips, strength, shine);
    const r = Float32Array.from({ length: 256 }, (_, i) => fadeRamp(i / 255, reach));
    for (let i = 0; i < bytes.length; i++) {
      const k = tone[i] + 256 * depth[i];
      bytes[i] = dipDye(a[k], b[k], r[gradient[i]]);
    }
  }
  return { width, height, channels: 4, data: new Uint8Array(bytes.buffer) };
}
// Pressure marks in flow coordinates. x y radius are normalized to each
// island. Tapered shapes can run along the lock or across a reflected band.
export function stroke(amount, points, soft = 0.52) {
  return { amount, points, soft };
}
export function gleam(amount, points, soft = 0.52) {
  return { amount, points, soft, across: true };
}
export function shine(y, x = 0.5, w = 0.78, t = 0.016, k = 0.37, lean = 0.018, flip = 1) {
  const a = (u, h, r) => [x + (u - 0.5) * w * flip, y + h * t + (u - 0.5) * lean * flip, r * t];
  return [
    gleam(k, [
      a(0.01, -0.62, 0.02),
      a(0.096, 0.12, 0.39),
      a(0.148, 0.21, 0.49),
      a(0.209, 0.1, 0.41),
      a(0.24, -0.58, 1.06),
      a(0.255, 0.2, 0.62),
      a(0.38, 0.4, 0.62),
      a(0.48, 0.52, 0.68),
      a(0.52, 0.93, 0.92),
      a(0.549, 0.6, 0.6),
      a(0.6, 0.42, 0.72),
      a(0.626, 0.26, 0.62),
      a(0.673, -0.21, 0.11),
    ]),
    gleam(k * 0.89, [
      a(0.679, 0.21, 0.09),
      a(0.712, 0.27, 0.62),
      a(0.746, 0.07, 0.71),
      a(0.78, -0.17, 0.38),
      a(0.83, -0.25, 0.14),
    ]),
    gleam(k * 0.92, [a(0.852, -0.32, 0), a(0.893, -0.39, 0.34), a(0.94, -0.54, 0.34), a(0.982, -1, 0)]),
    gleam(k * 0.6, [a(0.302, -0.49, 0), a(0.34, -0.58, 0.26), a(0.38, -0.6, 0)]),
  ];
}
function lay({ tone, width: W }, tile, s) {
  const { x, y, U, H } = tile,
    { amount, soft = 0.5, across, points: P } = s;
  const p = P[0][across ? 0 : 1] > P.at(-1)[across ? 0 : 1] ? [...P].reverse() : P;
  const points = p.map(([u, v, r]) => (across ? [u * U, v * H, r * H] : [v * H, u * U, r * U]));
  const h = across ? U : H,
    w = across ? H : U;
  const sample = path(points);
  let j = 0;
  for (let a = max(0, Math.ceil(points[0][0])); a <= min(h, points.at(-1)[0]); a++) {
    while (j + 2 < points.length && points[j + 1][0] < a) j++;
    const f = clamp((a - points[j][0]) / max(0.0000001, points[j + 1][0] - points[j][0]));
    const [, cx, rx] = sample((j + f) / (points.length - 1));
    const r = max(0.0, rx),
      blur = soft < 1 ? soft : max(0.55, soft * r);
    const t0 = max(0, Math.floor(cx - r - blur)),
      t1 = min(w, Math.ceil(cx + r + blur));
    const base = x + y * W + a * (across ? 1 : W),
      step = across ? W : 1;
    for (let l = t0; l <= t1; l++) {
      const weight = ease(r + blur, r - blur, abs(l - cx)) * clamp(r / 0.47);
      const o = base + l * step;
      tone[o] = clamp(Math.round(tone[o] + 154 * weight * amount), 0, 255);
    }
  }
}
function pad(data, R, t) {
  const { x, y, W, H } = t;
  for (let j = y; j <= y + H; j++) {
    const k = j * R + x;
    data.fill(data[k], k - g, k);
    data.fill(data[k + W], k + W + 1, k + W + g + 1);
  }
  const a = y * R + x - g,
    b = a + H * R;
  for (let d = 1; d <= g; d++) {
    data.copyWithin(a - d * R, a, a + W + 2 * g + 1);
    data.copyWithin(b + d * R, b, b + W + 2 * g + 1);
  }
}
function fill(t, buf, mesh, ao) {
  const { width: R, tone, depth, gradient, line } = buf;
  const { x, y, W, H, U, el } = t,
    { m, n, back, start, ink } = el;
  const {
    root = 0.3,
    end = 0.085,
    left = 0.122,
    right = 0.13,
    under = 0.32,
    shade = 0.01,
    edge = 0.55,
    mass = 0.38,
    strokes = [],
    zDepth,
    roll,
    contrast = 0.39,
    cast,
    light,
    along,
  } = ink;
  const K = m + 1 + back,
    first = start / 3;
  const occ = new Float32Array(K * (n + 1)),
    level = occ.slice();
  const wx = new Float32Array(n + 1),
    baseWeight = ink.weight ?? 0.59;
  const norm = mesh.attach?.scale || 1,
    base = mesh.attach?.delta[1] || 0;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i < K; i++) {
      const p = j * K + i,
        q = p + first;
      const u = i <= m ? i / m : 1 - (i - m) / back;
      const k = i <= m ? u * U : W - u * (W - U);
      mesh.uv[q * 2] = (x + 0.5 + k) / R;
      mesh.uv[q * 2 + 1] = (y + 0.5 + (H * j) / n) / R;
      if (i < m)
        wx[j] += 1000 * Math.hypot(...[0, 1, 2].map((k) => (mesh.pos[3 * q + k] - mesh.pos[3 * q + 3 + k]) / norm));
      const mid = ao[q],
        up = ao[q - (j ? K : 0)],
        down = ao[q + (j < n ? K : 0)];
      const side = i === 0 || i === m || i === K - 1 ? mid : 0.5 * (ao[q - 1] + ao[q + 1]);
      occ[p] = 0.34 * mid + 0.195 * (up + down) + 0.27 * side;
      level[p] = ((mesh.pos[3 * q + 1] - base) / norm) * 1000;
    }
  for (let v = 0; v <= H; v++) {
    const a = v / H,
      i = min(n - 1, Math.floor(a * n)),
      f = a * n - i,
      offset = (y + v) * R + x;
    const tip = ease(0.62, 1, a),
      foot = 1 - ease(0, 0.32, a);
    const depth0 = shade + foot * root + tip * end;
    const em = clamp(0.81 / max(2.7, mix(wx[i], wx[i + 1], f)), 0.0055, 0.21);
    const flush = 1 - 0.84 * ease(0.725, 0.995, a);
    const weight = typeof baseWeight === "function" ? baseWeight(a) : baseWeight;
    const pressure = typeof edge === "function" ? edge(a) : edge;
    for (let u = 0; u <= W; u++) {
      const underside = u > U,
        b = underside ? 1 - (u - U) / (W - U) : u / U;
      const j0 = underside ? m + back * (1 - b) : m * b,
        j = min(K - 2, Math.floor(j0)),
        r = j0 - j;
      const k = i * K + j;
      const blend = (t) => mix(mix(t[k], t[k + 1], r), mix(t[k + K], t[k + K + 1], r), f);
      const height = blend(level);
      const ambient = blend(occ);
      const dark = contrast * (ease(0.06, 0.79, ambient) * 0.916 + 0.129 * ease(0.44, 0.48, ambient));
      const s = offset + u;
      const l = 1 - ease(0, 0.24, b),
        rgt = ease(0.67, 1, b);
      const rim = ease(0.024, 0, min(b, 1 - b));
      const edgeBoost =
        back && mass > 0
          ? 0.49 *
            weight *
            flush *
            clamp(mass / 0.38) *
            (ease(em * 1.48, em * 0.67, min(b, 1 - b)) + 0.14 * ease(em * 4, 0, min(b, 1 - b)))
          : 0;
      const parts = left * l + right * rgt;
      const lightness = light ? light(b, a, height) : 0;
      const gradient0 = along ? along(b, a, height) : clamp((1580 - height) / 205);
      const body = roll ? roll(b, a, height) : 0.57 * gradient0 + 0.43 * a;
      const z = zDepth ? zDepth(b, a, height) : clamp(0.82 * clamp((1688 - height) / 368) + 0.14 * a);
      const val =
        depth0 +
        edgeBoost +
        parts +
        0.092 * rim * mass +
        dark +
        (underside ? under : 0) +
        (cast ? cast(b, a, height) : 0) -
        lightness;
      tone[s] = Math.round(clamp(154 - 154 * val, 0, 255));
      depth[s] = Math.round(clamp(z) * 71);
      gradient[s] = Math.round(255 * clamp(body));
      line.data[s] = Math.round(255 * clamp(pressure));
    }
  }
  for (const mark of strokes) lay(buf, t, mark);
  for (const arr of [tone, depth, gradient, line.data]) pad(arr, R, t);
}
const memo = new WeakMap();
export function paintMap(mesh) {
  if (!mesh?.flow) return oldMap(mesh);
  const template = mesh.guide || mesh;
  const cached = memo.get(template);
  if (cached) {
    mesh.uv.set(template.uv);
    return cached;
  }
  const { tiles, R } = pack(template.parts);
  const tone = new Uint8Array(R * R),
    depth = new Uint8Array(tone.length),
    gradient = new Uint8Array(tone.length);
  const line = { width: R, height: R, channels: 1, data: new Uint8Array(tone.length) };
  const result = { comb: true, width: R, height: R, tone, depth, gradient, line };
  const { blocked } = ambient(template, 32);
  for (const t of tiles) fill(t, result, template, blocked);
  if (mesh !== template) mesh.uv.set(template.uv);
  memo.set(template, result);
  return result;
}
