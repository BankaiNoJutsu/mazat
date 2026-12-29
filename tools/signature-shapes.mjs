// Sweep helpers for the small, curved hard goods in bake-signature-gear.
// The numbers in each model are millimetres in the carrier bind frame.
// Keep adjacent strip normals smooth but split bevels at material breaks.
import { Vector2, Vector3, ShapeUtils } from "three";

export const V = (...p) => new Vector3(...p);
const { sin, cos, PI, abs, min, max } = Math;
export const tau = PI * 2;
export const clamp = (t) => max(0, min(1, t));
export const shift =
  (map, x, y, z = 0, roll = 0) =>
  (u, v, d) =>
    map(x + u * cos(roll) - v * sin(roll), y + v * cos(roll) + u * sin(roll), z + d);
export const ellipse = (rx, ry, n = 20) =>
  Array.from({ length: n }, (_, i) => [rx * cos((i * tau) / n), ry * sin((i * tau) / n)]);
export function rounded(w, h, radius, n = 3) {
  const r = min(radius, w / 2 - 0.002, h / 2 - 0.002);
  if (r <= 0)
    return [
      [w / 2, h / 2],
      [-w / 2, h / 2],
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
    ];
  const points = [];
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k <= n; k++) {
      const a = ((i + k / n) * PI) / 2;
      points.push([
        (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + r * cos(a),
        (i <= 1 ? 1 : -1) * (h / 2 - r) + r * sin(a),
      ]);
    }
  }
  return points;
}

export function shapes({ rig, doc, atlas, neck }) {
  const male = rig === "Rimor";
  const scale = male ? 0.00117 : 0.001;
  const skin = doc.nodes.find((n) => n.name === "Body" && n.mesh != null).skin;
  const joint = (k) =>
    doc.skins[skin].joints.indexOf(doc.extensions.VRMC_vrm.humanoid.humanBones[k].node);
  const hips = joint("hips"),
    spine = joint("spine");
  const chest = joint("upperChest"),
    throat = joint("neck"),
    head = joint("head");
  const left = joint("leftUpperLeg"),
    right = joint("rightUpperLeg");
  const pos = [],
    normal = [],
    uv = [],
    bones = [],
    weights = [],
    index = [],
    mounts = [];

  function bind(p) {
    if (neck) {
      const blend = clamp((p.y - 1258) / 36);
      const turn = 0.27 * clamp((p.y - 1272) / 41);
      return [
        [chest, throat, head, 0],
        [1 - 0.82 * blend, 0.82 * blend - turn, turn, 0],
      ];
    }
    const upper = 0.29 * clamp((p.y - 870) / 74);
    const lower = 0.84 * clamp((867 - p.y) / 136);
    const side = 0.5 + 0.5 * Math.tanh(p.x / 45);
    return [
      [hips, spine, left, right],
      [1 - upper - lower, upper, lower * side, lower * (1 - side)],
    ];
  }

  // The enclosed vertices use one anchor sample during both the detailed
  // physique fit and skinning, so hard closures and enamel stay intact.
  let anchor = null;
  function mount(p, draw) {
    const start = pos.length / 3;
    if (anchor) throw Error("Nested mount");
    anchor = bind(p);
    draw();
    anchor = null;
    mounts.push([start, pos.length / 3]);
  }

  function point(p, c, u = 0.5, v = 0.5) {
    const i = pos.length / 3;
    const [j, w] = anchor || bind(p);
    pos.push(p.x * scale, p.y * scale, p.z * scale);
    normal.push(0, 0, 0);
    uv.push(...atlas.at(c, u, v));
    bones.push(...j);
    weights.push(...w);
    return i;
  }
  const a = V(),
    b = V(),
    d = V();
  function triangle(x, y, z) {
    a.fromArray(pos, x * 3);
    b.fromArray(pos, y * 3).sub(a);
    d.fromArray(pos, z * 3).sub(a);
    const dir = b.cross(d);
    if (dir.lengthSq() < 1e-25) return;
    for (const i of [x, y, z]) {
      normal[i * 3] += dir.x;
      normal[i * 3 + 1] += dir.y;
      normal[i * 3 + 2] += dir.z;
    }
    index.push(x, y, z);
  }

  // Alternatively close U and/or V. Parametric wrap uses shared seam vertices.
  function patch(n, m, f, paint, wrapU = false, wrapV = false, flip = false) {
    const start = pos.length / 3,
      w = wrapU ? n : n + 1,
      h = wrapV ? m : m + 1;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const p = f(i / n, j / m, i, j);
        point(p, paint, i / n, j / m);
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = start + w * j + i,
          b = start + w * j + ((i + 1) % w);
        const c = start + w * ((j + 1) % h) + i,
          d = start + w * ((j + 1) % h) + ((i + 1) % w);
        if (flip) {
          triangle(a, c, b);
          triangle(c, d, b);
        } else {
          triangle(a, b, c);
          triangle(c, b, d);
        }
      }
  }

  // A bevelled, extruded contour. The top island uses the whole front
  // elevation, including cut-ins on the charms and the bag's curved gusset.
  function badge(f, path, levels, back, front) {
    const n = path.length;
    for (let r = 1; r < levels.length; r++) {
      const c = levels[r][2];
      patch(
        n,
        1,
        (u, v, i, j) => {
          const [d, sx, , sy = sx] = levels[r + j - 1];
          return f(path[i][0] * sx, path[i][1] * sy, d);
        },
        c,
        true,
      );
    }
    const faces = ShapeUtils.triangulateShape(
      path.map(([x, y]) => new Vector2(x, y)),
      [],
    );
    const w = 2 * max(...path.map(([x]) => abs(x)));
    const h = 2 * max(...path.map(([, y]) => abs(y)));
    for (const light of [false, true]) {
      const c = light ? front : back;
      if (c == null) continue;
      const [d, sx, , sy = sx] = light ? levels.at(-1) : levels[0];
      const start = pos.length / 3;
      for (const [x, y] of path) point(f(x * sx, y * sy, d), c, 0.5 + x / w, 0.5 + y / h);
      for (const [a, b, v] of faces)
        triangle(start + a, start + (light ? b : v), start + (light ? v : b));
    }
  }
  function pad(f, x, y, z, w, h, depth, c, r = 1.5, edge = c - 2, shine = c + 1) {
    const bevel = min(r, w * 0.14, h * 0.14, depth * 0.4, 1.6);
    badge(
      shift(f, x, y, z),
      rounded(w, h, r, 2),
      [
        [0, 1],
        [depth - bevel, 1, edge],
        [depth, 1 - (2 * bevel) / w, shine, 1 - (2 * bevel) / h],
      ],
      edge,
      c,
    );
  }
  function stud(f, x, y, z, r, c, n = 10) {
    badge(
      shift(f, x, y, z),
      ellipse(r, r, n),
      [
        [0, 1],
        [r * 0.36, 1, c - 3],
        [r * 0.65, 0.78, c],
        [r * 0.76, 0.48, c + 1],
      ],
      null,
      c + 2,
    );
  }
  function ring(f, rx, ry, r, c, n = 20, sides = 6) {
    patch(
      n,
      sides,
      (u, v) => {
        const a = tau * u,
          d = tau * v;
        return f((rx + r * cos(d)) * cos(a), (ry + r * cos(d)) * sin(a), r * sin(d));
      },
      c,
      true,
      true,
    );
  }
  function cord(points, radius, c, sides = 6) {
    let axis;
    const rows = points.map((p, i) => {
      const dir = points[min(i + 1, points.length - 1)]
        .clone()
        .sub(points[max(i - 1, 0)])
        .normalize();
      axis ??= abs(dir.y) < 0.89 ? V(0, 1, 0) : V(0, 0, 1);
      const normal = dir.clone().cross(axis).normalize();
      axis = normal.clone().cross(dir);
      return [p, axis, normal];
    });
    patch(
      sides,
      rows.length - 1,
      (u, v, i, j) => {
        const [p, ax, n] = rows[j];
        return p
          .clone()
          .addScaledVector(ax, radius * cos(u * tau))
          .addScaledVector(n, radius * sin(u * tau));
      },
      c,
      true,
    );
  }
  // Flexible fabric with independent coloured front, back and finished edges.
  // Frame maps 0..1 across and 0..1 from bottom to top. Local depth in mm.
  function tape(f, n, m, t, c, edge, back = edge, closed = false) {
    patch(n, m, (u, v) => f(u, v, t), c);
    patch(n, m, (u, v) => f(u, v, 0), back, false, false, true);
    for (const top of [0, 1]) {
      patch(n, 1, (u, v) => f(u, top, v * t), edge, false, false, !!top);
      if (!closed) patch(1, m, (u, v) => f(top, v, u * t), edge, false, false, !!top);
    }
  }
  function pack() {
    if (pos.length > 65535 * 3) throw Error("Split the mesh at 65535 vertices");
    if (bones.some((i) => i < 0) || ![pos, uv, normal, weights].every((q) => q.every(Number.isFinite)))
      throw Error("Invalid vertex stream");
    for (let i = 0; i < normal.length; i += 3) {
      const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]);
      if (!l) throw Error("Zero normal at " + i / 3);
      for (let k = i; k < i + 3; k++) normal[k] /= l;
    }
    const bytes = Buffer.concat(
      [pos, normal, uv, bones, weights, index].map((a, k) =>
        Buffer.from(new (k === 3 || k === 5 ? Uint16Array : Float32Array)(a).buffer),
      ),
    );
    return { bytes, n: pos.length / 3, count: index.length, ...(mounts.length ? { mounts } : {}) };
  }
  return { male, patch, badge, pad, stud, ring, cord, tape, mount, pack };
}
