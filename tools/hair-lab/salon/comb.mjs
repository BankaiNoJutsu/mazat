// Internal comb tools. All controls are millimetres in the neutral
// Mazat head. A lock is authored on the lit edge, not its centre of mass.
import { roots } from "../roots.mjs";
import { Quaternion } from "three";
import {
  Hair,
  vec,
  unit,
  radial,
  path,
  clamp,
  cos,
  sin,
  PI,
  abs,
  atan2,
  mix,
  ease,
  bell,
  lift,
  max,
  min,
} from "../../../src/detailed/hair/shape.js";
export { vec, unit, radial, path, clamp, cos, sin, PI, abs, atan2, mix, ease, bell, lift, max, min };
export const tau = 2 * PI;
export const rad = (d) => (d * PI) / 180;
export function scalp(
  h,
  { width = 105, depth = 121, top = 117, dip = 0, part = 0, temple = 0, feed = 0, m = 72, n = 25 } = {},
) {
  const ground = (u, v) => {
    const a = tau * (u - 0.5),
      r = abs(a);
    const ear = ease(0.47, 1.41, r),
      behind = ease(1.43, 2.58, r);
    const edge = 1.13 + 0.7 * ear + 0.58 * behind + temple * (ear - behind);
    const t = v * edge + 0.00004;
    const drop = ease(0.64, 1, v);
    const track = sin(a) * sin(t);
    const swell = sin(v * PI);
    const x = part * ease(1.05, 0.015, t) + (width + 1.8 * cos(a * 6 + 0.78) * swell - 13 * drop) * track;
    const y = 1552 + top * cos(t) - dip * bell(x - part, 7) * ease(1.05, 0.02, t) + swell * sin(a * 3 + 0.61);
    const z = -30 + feed * ease(1.4, 0, t) + (depth - 11 * drop + 1.4 * swell * sin(5 * a)) * cos(a) * sin(t);
    return vec(x, y, z);
  };
  h.surface("crown ground", m, n, ground, {
    closed: true,
    reverse: true,
    align: (p) => radial(p),
    ink: { role: "root", static: true, disk: true, rate: 1.16 },
  });
}
const flip = (s) => (s < 0 ? -1 : 1);
// For a lock with a strong turn, strictly radial frames can flip as
// the crest starts travelling away from the skull. Transport a normal
// along the curve, easing it back to the art-directed face gradually.
// Sampling on a fixed grid also keeps the twist stable at lower tessellation.
export function guidedTurn(points, mirror, rate, light, settle) {
  const at = path(
    points.map((p) => [p[0] * mirror, p[1], p[2]]),
    { rate },
  );
  const Q = new Quaternion(),
    steps = 112,
    frames = [];
  let prev, normal;
  for (let i = 0; i <= steps; i++) {
    const v = i / steps,
      p = vec(...at(v)),
      t = vec(...at(v + 0.0001))
        .sub(vec(...at(v - 0.0001)))
        .normalize();
    const aim = vec().copy(light(p, v)).normalize();
    aim.addScaledVector(t, -aim.dot(t));
    const authority = ease(0.23, 0.84, aim.length());
    if (!i) {
      if (aim.lengthSq() < 0.000001) {
        aim.set(0, 0, 1);
        if (abs(t.z) > 0.99) aim.set(0, 1, 0);
        aim.addScaledVector(t, -aim.dot(t));
      }
      normal = aim.normalize();
    } else {
      normal.applyQuaternion(Q.setFromUnitVectors(prev, t));
      const turn = atan2(t.dot(vec().crossVectors(normal, aim)), normal.dot(aim));
      normal.applyAxisAngle(t, clamp(turn, -0.62, 0.62) * authority * settle);
    }
    prev = t;
    frames.push(normal.clone());
  }
  return (_, v) => {
    const a = clamp(v) * steps,
      i = min(steps - 1, Math.floor(a));
    return frames[i]
      .clone()
      .lerp(frames[i + 1], a - i)
      .normalize();
  };
}
// Reuse only the original draped scalp. The salon draws its own
// temples, nape, frontal sections and decorative work above this skin.
export function gathered(h, pin) {
  const master = roots(pin);
  const { m, n, stride, start, ink } = master.data["silk pull"].el;
  h.surface(
    "tension",
    m,
    n,
    (u, v) => vec().fromArray(master.pos, start + Math.round(u * m) * 3 + Math.round(v * n) * stride),
    {
      closed: true,
      reverse: true,
      ink: { ...ink, place: "head" },
      align: (p) => radial(p),
    },
  );
}
export function salon(set) {
  const h = new Hair("silk");
  h.design = set;
  // A cut runs around an oval head form. Split a single flowing sheet into
  // panels whose lower edges share one height, with optional staggered
  // corners and slits. Each panel has an actual bevel and a closed lip.
  h.shears = (profile, { part = 0 } = {}) => {
    const at = path(profile);
    return (name, left, right, options = {}) => {
      const {
        slope = 0,
        bend = 0,
        stagger = 0,
        flare = 0,
        offset = 0,
        gap = 3,
        soft = 0.33,
        thick = 4,
        mirror = 1,
        turn = 0,
        edge = 1,
        n = 25,
        m = 7,
        ink = {},
        zone = "front",
      } = options;
      const shape = (u, v, b) => {
        const [y, rx, rz, zc] = at(v);
        const s = 1 - u,
          r = s * 2 - 1;
        const tip = ease(0.55, 1, v),
          open = ease(0, 0.57, v);
        const a = rad(
          mirror * (mix(left, right, s) + r * gap * (1 - tip) + turn * (1 - open) + bend * sin(PI * v)),
        );
        const x = sin(a),
          z = cos(a);
        const d =
          offset * open - thick * (b ? 1 + 0.67 * Math.sqrt(max(0, 1 - r * r)) : 1 - (1 - r * r) ** 0.72);
        const fall = (slope * r + stagger + 0.51 * abs(r) ** 3) * tip;
        return vec(part * (1 - open) + x * (rx + d + flare * tip), y + fall, zc + z * (rz + d));
      };
      return h.surface(name, m, n, (u, v, b) => shape(mirror < 0 ? 1 - u : u, v, b), {
        back: 3,
        tension: 0.5,
        ink: { role: "lock", side: edge * mirror, place: zone, rate: 1.18, ...ink },
        align: (p, u, v, b, N, i) => {
          if (b) return N;
          const toward = unit(p.x, max(0, p.y - 1550) * 0.87, (p.z + 29) * 0.82);
          const core = ease(0, 0.24, u) * ease(1, 0.76, u);
          return N.lerp(toward, mix(soft + core * (0.92 - soft), 1, ease(1529, 1610, p.y)));
        },
      });
    };
  };
  // Control rows [x,y,z,half width,relief,twist]. Curve thickness,
  // expression of the painted edge and participation in motion are
  // independent. Small releases borrow their parent's path.
  h.lock = (name, points, o = {}) => {
    const {
      mirror = 1,
      kind = "lock",
      edge = 1,
      static: fixed = false,
      zone = "head",
      ink: extra = {},
      sweep = 0,
      facing,
      settle = 0.18,
      ...opt
    } = o;
    const fine = kind === "slip",
      inset = kind === "liner";
    const rows = points.map(([x, y, z, w, d = 0.49 * w, tw = 0]) => [x, y, z, w, d, 0, 0, 1, tw]);
    const ink = {
      role: kind,
      side: edge * flip(mirror),
      place: zone,
      static: fixed,
      rate: fine ? 0.8 : inset ? 0.66 : 1.06,
      ...extra,
    };
    const direction =
      facing ||
      ((p, t) => {
        const n = unit(p.x, (p.y - 1552) * ease(1500, 1566, p.y) * 0.83, (p.z + 30) * 0.83);
        if (sweep) n.lerp(unit(0, 0, 1), sweep * ease(1645, 1570, p.y));
        return n.normalize();
      });
    return h.silk(name, rows, {
      mirror,
      n: fine ? 16 : inset ? 14 : Math.min(29, Math.max(18, points.length * 3 - 2)),
      m: fine ? 4 : inset ? 5 : 7,
      back: fine ? 2 : 3,
      flat: fine ? 0.8 : 0.76,
      edge: 0.49,
      tension: 0.47,
      ink,
      facing: settle ? guidedTurn(points, mirror, opt.rate ?? 0.57, direction, settle) : direction,
      ...opt,
    });
  };
  h.trace = (name, parent, rows, o = {}) => {
    const { ink = {}, ...rest } = o;
    return h.accent(
      name,
      parent,
      rows.map(([u, v, l, w, h = w * 0.47, a = 0]) => [u, v, l, w, h, a]),
      {
        m: 4,
        n: 15,
        back: 2,
        ink: { place: parent.el.ink.place, role: "slip", side: 1, rate: 0.8, ...ink },
        ...rest,
      },
    );
  };
  return h;
}

// A curtain built from an artist-drawn cross-section. Converge the
// leading edge, narrow the undercut and vary the overlap separately.
// Work in arc degrees to place lanes and tuck the last row inside.
export function cascade(h, profile, opts = {}) {
  const center = path(profile);
  // Rows [y,radiusX,radiusZ,zCentre,xCentre] over length.
  function point(s, v, relief = 0) {
    const [y, rx, rz, cz, cx] = center(v);
    const t = rad(s * (opts.arc?.(v) ?? 1));
    const p = vec(cx + rx * sin(t), y, cz - rz * cos(t));
    if (v > 1) p.y -= (v - 1) * (opts.spill ?? 226);
    if (relief) {
      const f = unit(sin(t), 0, -cos(t));
      const tilt = ease(1547, 1665, y);
      f.y = 1.48 * tilt - 0.24 * ease(0.76, 1, v);
      p.addScaledVector(f.normalize(), relief);
    }
    return p;
  }
  const { span = 112, bed = 0.79 } = opts;
  if (bed)
    h.surface(
      "soft lining",
      32,
      16,
      (u, v, back) => {
        const s = (u * 2 - 1) * span,
          t = 0.018 + v * (bed - 0.018);
        const p = point(s, t, -8.2 - 6 * ease(0.69, 1, v));
        if (back) {
          const a = sin(PI * u);
          p.z += a * 13;
          p.x *= 1 - a * 0.06;
        }
        return p;
      },
      {
        back: 16,
        align: (p, u, v, b, n) => (b ? n : radial(p)),
        ink: { ...opts.ink, role: "liner", rate: 0.56 },
      },
    );
  // Rows are [arc°,v,half-width in degrees,height]. Width can end in
  // a point or in a full bevel. Keep the normals continuous at the scalp.
  function layer(name, rows, o = {}) {
    const {
      mirror = 1,
      edge = 1,
      kind = "sheet",
      m = 7,
      n = 24,
      back = 3,
      ink: extra = {},
      tip,
      thick = 0.31,
      drift = 0,
    } = o;
    const line = path(rows);
    const contour = h.contour?.(name);
    const sample = (u, v, b) => {
      const [s, t, sw, r] = contour ? contour(line(v), v) : line(v),
        h0 = max(0.032, sw);
      const x = u * 2 - 1;
      const a = mirror * s + x * h0;
      let w = t + drift * x * ease(0.42, 1, v);
      if (tip) w += tip(x * mirror, v) * ease(0.68, 1, v);
      const e = point(a, w, 0),
        c = point(mirror * s, t, 0);
      const width = e.distanceTo(c);
      const d = min(15, h0 * thick * 1.86 + width * 0.08);
      return point(a, w, r - d * (b ? 1 + 0.85 * Math.sqrt(max(0, 1 - x * x)) : 1 - (1 - x * x) ** 0.61));
    };
    const patch = h.surface(name, m, n, sample, {
      back,
      tension: 0.4,
      ink: { ...opts.ink, side: mirror * edge, role: kind, ...extra },
      align: (p, u, v, b, N, i) => {
        const across = unit(p.x, 0, p.z + 28);
        const ref = radial(p)
          .lerp(across, ease(1570, 1460, p.y))
          .normalize();
        if (b) return N;
        if (i === 0 || i === m) return N.lerp(ref, 0.36);
        return N.lerp(ref, 0.68 * ease(-0.5, 0.45, ref.dot(N)));
      },
    });
    return patch;
  }
  return { point, layer };
}
