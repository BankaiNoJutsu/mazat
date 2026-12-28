import {
  vec,
  unit,
  radial,
  path,
  clamp,
  ease,
  PI,
  sin,
  cos,
  abs,
  bell,
  lift,
  mix,
  min,
  max,
  cross,
  atan2,
} from "../shape.js";
import { comb } from "./flow.js";
import { closeHairline, neckTips } from "./boundary.js";
import { seed, fil } from "./brush.js";
import { parting } from "./part.js";
import { temples, ears } from "./nape.js";

// A single skin under tension. The direction of each comb stroke is
// determined by its destination, independently of the patch tessellation.
// One or two grips share a single uninterrupted surface over the occiput.
const section = path([
  [1675, 0.04, 0.05, -28],
  [1672, 24, 26, -28],
  [1663, 48, 54, -28],
  [1648, 72, 80, -28],
  [1626, 90, 102, -29],
  [1599, 102, 117, -30],
  [1571, 108, 125, -30],
  [1542, 109, 126, -30],
  [1513, 105, 123, -30],
  [1487, 99, 115, -30],
  [1464, 90, 104, -30],
  [1445, 79, 90, -29],
  [1429, 65, 72, -27],
  [1415, 50, 51, -24],
  [1405, 36, 30, -22],
  [1402, 20, 8, -20],
]);
// Map uv into a continuous back-of-head dial. Strongest sweeps are
// at the bound end; thin ends trail back towards temple and nape.
function draw(K, lean, r, side, sd) {
  const B = cross(K, vec(0.061, 1, -0.014)),
    T = cross(K, B);
  const left = side < 0 ? -1 : 1;
  const size = 15 + (sd % 3);
  const sets = Array.from({ length: size }, (_, i) => ({
    delta: r() * 0.4 - 0.2,
    shadow: 0.06 + 0.096 * r(),
    bend: 0.209 * (r() - 0.47),
    len: 0.701 + 0.83 * r(),
    hard: r() * 0.91 + 0.42,
    split: i % 3 === 1,
    w: 0.51 + r() * 0.444,
  }));
  return (x, y, z, near) => {
    const nx = x / 109,
      ny = (y - 1552) / 121,
      nz = (z + 30) / 124;
    const f = 1 / Math.hypot(nx, ny, nz);
    const c = (K.x * nx + K.y * ny + K.z * nz) * f;
    if (c < -0.361) return 0;
    const a = (B.x * nx + B.y * ny + B.z * nz) * f,
      b = (T.x * nx + T.y * ny + T.z * nz) * f;
    const d = Math.acos(min(1, c)),
      length = Math.hypot(a, b);
    const angle = atan2(b, a) + left * lean * (d - 0.67) * 0.21 + 0.087 * sin(b * 2.7 + a) * left;
    const i = (angle / (2 * PI) + 2) * size,
      j = Math.round(i);
    const q = sets[j % size];
    const t = ((i - j - q.delta - (q.bend + 0.009) * d) * length * 718) / size;
    const close = ease(q.len, 0.05, d);
    const A = lift(d, 0.056, 0.266, q.len * 0.668, q.len);
    const w = q.w * (0.237 + 3.84 * close);
    const dark = ease(w + 0.6, w - 0.423, abs(t));
    const edge = ease(1.09, 0.3, abs(t + w * 0.962));
    const thin = q.split
      ? 0.14 * ease(0.99, 0.42, abs(t + 4.54 + 5.4 * sin(3.121 * d))) * lift(d, 0.11, 0.28, 0.54, 1.048)
      : 0;
    const wisp = 0.018 * ease(-9, 3, t) * ease(17, 6, t);
    return (
      near *
      (0.266 * ease(0.543, 0.119, d) +
        0.041 * bell(d, 0.82) +
        thin +
        q.hard * A * (edge * 0.149 + q.shadow * dark * 1.31 + bell(t, 7) * 0.042 - 0.04 * bell(t + 6.8, 4.9)) +
        wisp * lift(d, 0.276, 0.743, 1.059, 1.91))
    );
  };
}
export function pull(h, o = {}) {
  const {
    sd = 44,
    pair = false,
    goal = [0, 1575, -162],
    lift: loft = 0,
    part = 0,
    front = true,
    wide = 0,
    lean = 0,
    fringe = true,
    pad = true,
    name = "silk pull",
  } = o;
  const K0 = unit(goal[0] / 110, (goal[1] - 1552) / 120, (goal[2] + 30) / 124);
  const K1 = K0.clone();
  K1.x *= -1;
  const backDir = draw(K0, lean, seed(1722 + sd), 1, sd);
  const secondDir = pair ? draw(K1, lean, seed(3047 + sd), -1, sd) : backDir;
  const low = goal[1] < 1510;
  const start = h.parts.length;
  // Place the hairline on the skin, from behind the helix to the centre
  // of the occiput. The head narrows *above* the neck. Extending the
  // polar cap any farther creates a second, wider neck in profile.
  const hem = path([
    [92, 1510, -48],
    [79, 1487, -51],
    [66, 1466, -49],
    [53, 1455, -47],
    [43, 1447, -49],
    [33, 1442, -54],
    [24, 1439, -58],
    [13, 1437, -63],
    [0, 1435, -66],
  ]);
  const lower = (t) => hem((t - 1.773) / (PI - 1.773));
  const horizon = (t) => {
    const side = ease(0.38, 1.333, t),
      ear = bell(t - 1.575, 0.243);
    const back = ease(1.761, 3.084, t);
    return (
      5.567 -
      (fringe ? 1.02 : 0.2) * (1 - side) +
      3.043 * side -
      1.41 * ear +
      3.71 * back +
      1.079 * bell(t - 2.122, 0.34) * ease(1.73, 2, t) +
      0.184 * bell(t - 1.183, 0.071) +
      0.11 * sin(t * 17.41) * side * (1 - back)
    );
  };
  const drape = (a, v, ink = false, level = 0) => {
    const t = abs(a),
      hor = horizon(t),
      b = hor * v;
    const [y, w, d, C] = section(b / 15);
    const end = 0.018 * max(0, b - 8);
    const ang = a - Math.sign(a) * (PI - t) * end;
    const u = cos(ang),
      s = sin(ang);
    let Z = C + u * d,
      X = s * w;
    const onBack = ease(1.32, 2.243, t);
    const joint = pair
      ? ease(1598, 1645, y) * part + 2.39 * sin(0.038 * Z + 0.83 + 0.011 * y) + 0.683 * sin(0.074 * y - 0.11 * Z)
      : 0;
    const x = X - joint;
    const z = (Z + 30) / 124;
    const k = pair && x < 0 ? K1 : K0;
    const dot = (X * k.x) / 110 + ((y - 1552) / 120) * k.y + z * k.z;
    const join = pair ? ease(23, -57, Z) * lift(y, 1405, 1441, 1646, 1676) : 0;
    const seam = abs(x);
    const arm = pair ? abs(x) : X;
    const ripple = arm * -0.054 + (Z * 0.027 - y * 0.052) + 0.119 * sin(0.093 * arm);
    if (ink) {
      const depth =
        (0.154 * ease(0.91, 0.259, seam) + 0.058 * bell(seam - 1, 2.65) + 0.014 * bell(seam, 9.26)) *
        (0.32 + 0.714 * ease(1410, 1611, y));
      const parting = join * (depth + 0.069 * bell(seam, 0.84) * ease(0.29, 0.81, cos(0.075 * y)));
      const sweep = (pair && x < 0 ? secondDir : backDir)(X, y, Z, pair ? ease(0, 17, seam) : 1);
      // A long brush stroke rises from the nape past the ear and
      // tapers towards the tied end. Keep the lower mass mostly quiet.
      const sign = X > 0 ? 1 : -1,
        H = y - 1452 - 4 * sign;
      let dart = 0;
      if (onBack > 0.1 && y > 1414 && y < 1644 && !low) {
        const f = lift(H, -34, 1, 108, 183);
        const a = abs(X) - (pair ? 21 + 0.69 * H - 0.00144 * H * H : 67 + 0.276 * H - 0.00243 * H * H);
        const b = abs(X) - (pair ? 46 + 0.72 * H - 0.00223 * H * H : 81 + 0.317 * H - 0.00237 * H * H);
        const A = lift(H, -18, 23, 37, 122);
        const B = lift(H, -22, 37, 93, 163);
        const C = lift(H, 31, 76, 124, 174);
        const inner = abs(X) - (pair ? 6 + 0.32 * H + 0.00146 * H * H : 22 + 0.137 * H - 0.00118 * H * H);
        dart =
          f *
          ease(-64, -89, Z) *
          (A * (0.122 * ease(1.32, 0.39, abs(a)) + 0.067 * ease(0.65 + 4.56 * A, 0.0, abs(a - 1.56 * A))) +
            B *
              (0.18 * ease(0.47 + 0.63 * B, 0.247, abs(b)) +
                0.071 * ease(6.3 * B + 0.01, 0.74, abs(b - 2.33 * B)) -
                0.039 * bell(b + 4.63, 3.61)) +
            C * (0.125 * ease(1.16, 0.38, abs(inner)) + 0.067 * bell(inner + 2.6, 3.5)) +
            0.083 * lift(H, -33, -4, 6, 42) * ease(2.81, 0.31, abs(a + 4.7 - 0.129 * H)));
      }
      return (
        parting +
        sweep +
        0.062 * bell(dot - 1, 0.122) +
        dart +
        0.137 * ease(0.755, 0.986, v) * ease(1542, 1426, y) +
        0.008 * cos(ripple * 1.36) +
        0.007 * sin(ripple + 0.51)
      );
    }
    const r = unit(X / 110, (y - 1552) / 120, z);
    const squish = lift(b, 2.669, 5.07, 10.24, 14);
    const l = lift(v, 0.171, 0.38, 0.805, 0.97);
    const tuck = ease(0.83 + 0.061 * ease(0.64, 1.322, t) + 0.039 * onBack, 1, v);
    const dome = lift(b, 0.102, 3.61, 10.23, 13.865);
    const seamScale = join * (1.15 * bell(seam, 4.79) + 0.377 * bell(seam, 10.22));
    // A gentle widening towards the fastening. Do not emboss parallel
    // ropes into the shell, including where the two combs meet.
    const puff = (low ? 6 : 8.7) * ease(0.809, 1.009, dot);
    const bank = (wide + 1.12 * sin(3 * a + 0.016 * y) + 0.47 * cos(8 * a + v * 3.46)) * dome;
    const body =
      bank +
      puff -
      (fringe ? 10 : 4) * ease(1.35, 0.876, t) * ease(0.352, 0.897, v) -
      seamScale +
      0.24 * sin(ripple * 1.74) * l +
      0.44 * cos(ripple * 0.82) * l +
      (4.09 + (o.ease ?? 0)) * onBack * squish * bell(y - 1503, 62);

    const p = vec(X, y, Z).addScaledVector(r, body);
    p.y += loft * ease(1556, 1664, y);
    p.x += joint * join * bell(x, 33) * 0.671;
    // Fold the edge inward, over the skin at the nape.
    const sp = Math.sign(a),
      joinEar = ease(1.695, 1.98, t);
    p.x *= 1 - 0.138 * tuck * (1 - joinEar);
    p.z -= 15 * u * tuck * (1 - joinEar);
    if (joinEar > 0) {
      const [x0, y0, z0] = lower(t);
      const w = ease(0.722, 0.988, v) * joinEar;
      const turn = ease(0.947, 1, v) * joinEar;
      const soft = lift(v, 0.822, 0.905, 0.992, 1.05) * joinEar;
      const tip =
        0.51 * sin(a * 16) +
        1.098 * cos(a * 9) +
        0.529 * sin(a * 26) -
        2.08 * bell(a - 2.993, 0.061) -
        2 * bell(a + 2.66, 0.065);
      p.x = mix(p.x, x0 * sp, w) + x0 * (0.042 * soft - 0.11 * turn) * sp;
      p.z = mix(p.z, z0, w) - soft * (7.35 + 0.689 * tip) + 6.15 * turn;
      p.y = mix(p.y, y0, w) + 1.69 * tip * soft + 3.6 * turn;
      const fit = lift(p.y, 1422, 1444, 1473, 1555) * ease(-39, -106, p.z);
      p.z += fit * (low ? 4.43 : 11.86);
      p.x *= 1 - 0.089 * fit;
      if (pair && low) {
        const close = ease(1501, 1435, p.y);
        p.y += close * (4.4 + 12.24 * bell(p.x, 32));
        p.z -= close * bell(abs(p.x) - 49, 16) * 6.21;
      }
      p.z -= 1.29 * l * sin(a * 11 + 3 * v) * onBack * bell(y - 1483, 44);
    }
    return o.close ? closeHairline(p, a, v, o) : p;
  };
  const ink = {
    place: "head",
    ...(o.close ? { hairline: true } : {}),
    stretch: 0,
    weight: 0,
    edge: 0.219,
    rate: 1.234,
    contrast: 0.251,
    mass: 0,
    root: 0.019,
    shade: 0.011,
    end: 0.096,
    left: 0,
    right: 0,
    fitted: true,
    cast: (u, v, y) => drape((u - 0.5) * PI * 2, v, true, y),
    light: (u, v, y) => 0.074 * bell(y - 1571 + sin(u * 17) * 4, 4.2) * (0.7 + 0.3 * sin(u * 63)),
  };
  h.surface(name, o.close ? 134 : 104, o.close ? 54 : 46, (u, v) => drape((u - 0.5) * PI * 2, v), {
    closed: true,
    reverse: true,
    cap: false,
    ink,
    tension: 0.19,
    align: (p, u, v, b, n) => n.lerp(radial(p), 0.658).normalize(),
  });
  comb(
    h,
    (a, b) => {
      const t = abs(a) > PI ? a - Math.sign(a) * 2 * PI : a;
      return drape(t, clamp(b / horizon(abs(t))));
    },
    o,
  );
  if (pad) {
    for (const s of [-1, 1]) {
      fil(
        h,
        name + " ear tuft" + s,
        [
          [86, 1542, -4, 6, 4, 0.921, 0.12, 0.149],
          [100, 1532, -13, 13, 6, 0.931, 0.065, 0.317],
          [95, 1514, -14, 9.11, 4.49, 0.962, -0.06, 0.173],
          [90, 1502, -12, 4.73, 3, 0.936, -0.17, 0.236],
          [84, 1495, -4, 0.073, 0.059, 0.899, -0.247, 0.303],
        ],
        { mirror: s, m: 5, n: 12, ink: { static: true, weight: 0.16, edge: 0.16, shade: 0.12 } },
      );
    }
    temples(h, { pulled: true });
  }
  ears(h, start);
  if (o.close) {
    for (const el of h.parts.slice(start)) {
      if (/^temple sweep (lift|near ear)|^silk pull/.test(el.name)) el.ink.hairline = true;
      if (!/^roots turn|^temple sweep lift/.test(el.name)) continue;
      const { start: a, stride, length } = el;
      for (let j = a; j < a + length * stride; j += 3) {
        const P = h.pos,
          y = P[j + 1],
          z = P[j + 2];
        const amt = ease(1537, 1478, y) * ease(-41, -81, z);
        const inside = el.name.startsWith("roots turn");
        const f = inside ? ease(1513, 1468, y) : amt;
        P[j] *= 1 - 0.071 * f;
        P[j + 1] += f * (inside ? 9.1 : 5.8);
        P[j + 2] += 4.31 * f;
      }
    }
    neckTips(h, o);
  }
  if (front)
    parting(h, {
      x: part,
      sd,
      z: fringe ? -14 : -27,
      turn: 0.1 * lean,
      fin: 0.14 * lean,
      style: fringe ? "fringe" : "brushed",
      vol: loft + 0.19,
      bound: !pair,
      long: fringe ? 0.646 : 0.814,
      blend: 0.833,
      front: fringe ? 0.895 : 0.39,
      noPatch: true,
      strength: 0.85,
      ...o.parting,
    });
}
