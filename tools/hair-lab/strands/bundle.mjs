// Build a gathered section in a transported oval frame. Place locks by
// row on that oval. A change to the fall moves the lining, long panels
// and the flying tips together. Positive angles turn toward the ear.
import { vec, unit, guidedTurn, path, ease, sin, cos, rad, tau, mix } from "../salon/comb.mjs";
import { outer } from "./pigment.mjs";

export function bundle(
  h,
  label,
  rows,
  {
    side,
    zone = "back",
    n = 32,
    m = 16,
    rate = 0.71,
    settle = 0.164,
    aim = () => unit(0, 0, 1),
    ink = {},
    fixed = false,
    core = true,
  } = {},
) {
  const center = path(rows, { rate });
  const up = guidedTurn(rows, 1, rate, aim, settle);
  function frame(v, ang, r = 0) {
    const [x, y, z, w, d] = center(v);
    const t = vec(...center(v + 0.0001))
      .sub(vec(...center(v - 0.0001)))
      .normalize();
    const a = up(null, v);
    const b = vec().crossVectors(a, t).normalize();
    const q = sin(ang),
      u = cos(ang);
    const normal = a
      .clone()
      .multiplyScalar(u * w)
      .addScaledVector(b, q * d)
      .normalize();
    return {
      p: vec(x, y, z)
        .addScaledVector(a, u * d)
        .addScaledVector(b, q * w)
        .addScaledVector(normal, r),
      normal,
    };
  }
  const times = center.times;
  const at = (i) => mix(times[Math.floor(i)], times[Math.ceil(i)], i % 1);
  // The core is slightly inset. Close both ends inside the locks.
  const data = { place: zone, dye: outer, ...ink };
  if (core)
    h.surface(
      label + " core " + side,
      m,
      n,
      (u, v) => {
        const a = u * tau * side;
        const limit = 0.038 + 0.795 * ease(0, 0.093, v) * ease(1, 0.795, v);
        const c = vec(...center(v));
        const p = c.lerp(frame(v, a).p, limit);
        p.x *= side;
        return p;
      },
      {
        closed: true,
        reverse: true,
        ink: { ...data, static: fixed, role: "liner", bias: 0.115, chart: 0, rate: 0.52 },
      },
    );
  // Keys [row,angle,width,depth,lift,twist]. Interpolate directions in
  // lock distance, not in a fraction of the entire bundle. Ends can
  // finish on different rows or depart the bundle by changing lift.
  function stroke(name, keys, options = {}) {
    const normals = [];
    const guide = keys.map(([i, angle, w, d = 0.42 * w, r = 0, roll = 0]) => {
      if (!Number.isFinite(i) || i < 0 || i > rows.length - 1) throw Error("Missing bundle row " + i);
      const { p, normal } = frame(at(i), rad(angle), r);
      normals.push(normal);
      return [...p.toArray(), w, d, roll];
    });
    const directions = path(
      normals.map((a, j) => [...guide[j].slice(0, 3), ...a.toArray()]),
      { rate: options.rate ?? 0.62 },
    );
    return h.cutLock(label + " " + name + " " + side, guide, {
      mirror: side,
      zone,
      fixed,
      n: 30,
      facing: (_p, t) => unit(...directions(t).slice(3)),
      settle: 0.24,
      ...options,
      ink: { ...data, chart: 0, from: 0.132, ...options.ink },
    });
  }
  return { stroke, frame, at };
}
