// A pulled cap. The same field carves shallow channels in the scalp
// form and places the tapered dark and light sides of each channel.
// Each comb line is specified by its position along the centre part,
// then converges on its own side's tie. No planes can intersect here.
import { sin, cos, atan2, unit, vec, PI, tau, bell, lift, abs, ease, rad, radial } from "../salon/comb.mjs";
import { outer } from "./pigment.mjs";
// Shared by the original gather and the rounded Lab 08 crown.
export function capPoint(u, v) {
  const a = tau * (u - 0.5),
    r = abs(a);
  const end =
    1.14 + 0.665 * ease(0.45, 1.41, r) + 0.659 * ease(1.36, 2.793, r) + 0.128 * bell(r - 1.16, 0.197);
  const t = end * v + 0.00006;
  const X = sin(a) * sin(t),
    Y = cos(t),
    Z = cos(a) * sin(t);
  return { a, r, t, X, Y, Z };
}
export function gatheredCap(h, pin, grooves, { m = 88, n = 31, volume = 1 } = {}) {
  const [x, y, z] = pin;
  const pivot = unit(x / 108, (y - 1552) / 120, (z + 30) / 122);
  const B = vec()
    .crossVectors(pivot, vec(0, 1, 0))
    .normalize();
  const A = vec().crossVectors(B, pivot).normalize();
  const mark = (u, v, w) => atan2(B.x * u + B.y * v + B.z * w, A.x * u + A.y * v + A.z * w);
  const lanes = grooves.map(([angle, breadth = 1, weight = 1, deflect = 0], i) => {
    const a = rad(angle);
    const theta = mark(0, cos(a), sin(a));
    return { theta, breadth, weight, deflect: rad(deflect) };
  });
  function sample(u, v, xyz = false) {
    const { a, r, t, X, Y, Z } = capPoint(u, v);
    const d = abs(X) * pivot.x + Y * pivot.y + Z * pivot.z;
    const dist = Math.sqrt(Math.max(0.0001, 1 - d * d));
    const fan = mark(abs(X), Y, Z);
    const side = abs(X);
    const front = ease(0.77, 0.42, Z);
    const u0 = side / (side + dist);
    const sweep = sin(u0 * PI);
    const gather = ease(0.06, 0.365, dist) * front;
    const pinch = ease(1, 0.96, v) * ease(1.11, 2.04, r);
    const join = bell(X, 0.034) * ease(0.982, 0.88, v) * front;
    let line = 0,
      height = 0;
    for (const { theta, breadth, weight, deflect } of lanes) {
      const phase = cos(theta * 7.23 + 0.59);
      const delta = fan - theta - deflect * sweep + X * 0.081 * phase + 0.018 * sin(4 * theta) * X * X;
      const q = delta > PI ? delta - tau : delta < -PI ? delta + tau : delta;
      if (abs(q) > 0.52) continue;
      const offset = q * dist * 116;
      const w = breadth * (0.42 + 0.59 * sweep + 0.12 * dist);
      // Deepest at the origin, thin and almost flat across the open
      // part of the head, then compressed again right at the root.
      const shade = offset / (w * (0.74 + 0.72 * ease(0.37, 0.02, side)));
      const notch = bell(shade - 1.3, 2.02);
      const band = lift(shade, -2.4, -0.28, 1.02, 10);
      const fade =
        (0.755 + 0.173 * cos(u0 * tau)) *
        weight *
        (0.818 + 0.182 * sin(phase * 6 + u0 * 8 + X * 0.573)) *
        ease(-0.057 + phase * 0.053, 0.147 + phase * 0.074, side);
      line += fade * (0.19 * notch + 0.131 * band - 0.068 * bell(shade + 5.2, 5.51));
      height += fade * (1.44 * bell(shade + 7.8, 7.9) - 3.18 * bell(shade - 2.4, 4.61));
    }
    if (!xyz)
      return (0.136 * join + line * gather + 0.036 * ease(0.81, 1, d)) * (0.61 + 0.39 * ease(1, 0.966, v));
    const groove = gather * height * volume - 1.19 * join * ease(1, 0.9, Y) + 13.42 * ease(0.745, 1, d);
    const width = 107 + groove - 12 * ease(0.65, 1, v);
    const depth = 121 + groove - (12 - 13 * ease(1.47, 2.66, r)) * ease(0.63, 1, v);
    return vec(
      X * width,
      Y * (119 + groove) - 1.4 * pinch + 3.7 * sin(6 * a - 0.48) * pinch + 1552,
      Z * depth - 30,
    );
  }
  h.surface("crown ground", m, n, (u, v) => sample(u, v, true), {
    closed: true,
    reverse: true,
    align: (p, u, v, b, N) => N.lerp(radial(p), 0.77).normalize(),
    ink: {
      role: "root",
      static: true,
      disk: true,
      rate: 1.32,
      chart: 0,
      dye: outer,
      grade: (u, v) => sample(u, v),
    },
  });
}
