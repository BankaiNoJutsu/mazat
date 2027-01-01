import { stream } from "../fit.js";
import { retarget } from "../retarget.js";
import { smooth } from "./fit/warp.js";

// Integral of a linear ramp. Adjacent segments meet with a continuous
// slope so a knee, cuff or collar never acquires a hard ring at a pivot.
function ramp(x, radius) {
  if (x < -radius) return 0;
  if (x > radius) return x;
  return (x + radius) ** 2 / (4 * radius);
}

// All fitted surfaces share the same T-pose space in metres. Keep the
// ankle and sole fixed, add most of the height through shin and femur,
// then taper the growth across the pelvis and through the rib cage.
function figure(t) {
  function point(x, y, z) {
    const a = Math.abs(x);
    const height = 0.19 * ramp(y - 0.135, 0.018) - 0.115 * ramp(y - 0.79, 0.073) +
      0.071 * ramp(y - 0.954, 0.077) - 0.236 * ramp(y - 1.283, 0.024);
    // Scale the face, skull, hair roots and head gear as one unit.
    // Long locks regain their clearance as they cross the shoulders.
    // Keep the full reach across the entire wrist and cuff.
    const sleeve = smooth(0.105, 0.177, a) * smooth(1.399, 1.305, y);
    const head = smooth(1.243, 1.306, y) * (1 - sleeve);
    const arm = smooth(1.045, 1.175, y) * (1 - head);
    const reach = 0.016 * smooth(0.04, 0.129, a) +
      0.26 * ramp(a - 0.126, 0.047) - 0.155 * ramp(a - 0.51, 0.043);
    const width = arm * reach - 0.09 * head * a;
    const depth = 0.085 * arm * smooth(0.45, 0.544, a) - 0.09 * head;
    return [x + Math.sign(x) * t * width, y + t * height, z + t * depth * (z + 0.025)];
  }
  return { head: point, body: point, collider: point, headScale: 1 - 0.09 * t };
}

// Rotate artist normals by the inverse transpose of the local deformation.
// Height depends only on y, and x is independent of depth. This also keeps
// smooth normals continuous across split UV islands and clothing panels.
function transform(point, p, normals, targets) {
  const h = 0.00001;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const v = point(x, y, z);
    for (const d of targets) {
      if (!(d[i] || d[i + 1] || d[i + 2])) continue;
      const end = point(x + d[i], y + d[i + 1], z + d[i + 2]);
      for (let k = 0; k < 3; k++) d[i + k] = end[k] - v[k];
    }
    p.set(v, i);
    if (y > 1.4 || y < 0.117) continue;
    const dx = point(x + h, y, z), dy = point(x, y + h, z), dz = point(x, y, z + h);
    for (const n of normals) {
      const nz = n[i + 2] * h / (dz[2] - v[2]);
      const nx = (n[i] * h - nz * (dx[2] - v[2])) / (dx[0] - v[0]);
      const ny = (n[i + 1] * h - nx * (dy[0] - v[0]) - nz * (dy[2] - v[2])) / (dy[1] - v[1]);
      const length = Math.hypot(nx, ny, nz) || 1;
      n[i] = nx / length;
      n[i + 1] = ny / length;
      n[i + 2] = nz / length;
    }
  }
}

export function fitProportions(model, settings) {
  if (settings?.sex !== "F" || !settings.proportions) return;
  const map = figure(settings.proportions / 100);
  retarget(model, map, 1);
  // Several primitives use the same positions, including the skin and
  // scalp. The face has an additional normal stream in AAA Anime.
  const groups = new Map();
  for (const mesh of model.doc.meshes) {
    for (const { attributes: a, targets } of mesh.primitives) {
      if (!groups.has(a.POSITION)) groups.set(a.POSITION, { normals: new Set(), deltas: new Set() });
      const group = groups.get(a.POSITION);
      if (a.NORMAL != null) group.normals.add(a.NORMAL);
      for (const t of targets ?? []) if (t.POSITION != null) group.deltas.add(t.POSITION);
    }
  }
  const arrays = ids => Array.from(ids, id => stream(model, id));
  for (const [id, { normals, deltas }] of groups)
    transform(map.body, stream(model, id), arrays(normals), arrays(deltas));
}
