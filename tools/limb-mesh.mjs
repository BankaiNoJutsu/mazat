// A frame on a fitted limb. Distances are millimetres. Longitudinal
// measurements in a design use Astrid's proportions. The rings and elbow
// weights themselves come from each rig, including the wrist's oval section.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { stream } from "../src/fit.js";
import { bandProfile } from "../src/equipment.js";

const { cos, sin, PI, max, min, floor, ceil, abs } = Math;
export const tau = 2 * PI;
const lerp = (a, b, f) => a + (b - a) * f;
const dirs = 64;
const step = 4;
const vector = (...p) => new Vector3(...p);

// Intersect horizontal or vertical slices of the skin with radial lines.
// Use the outermost hit at UV splits and carry the arm blend off the skin,
// so a fitted racing sleeve bends on the same crease as the elbow.
function slices(skin, arm, from, to) {
  const { points, tris } = skin;
  const k = arm ? 0 : 1;
  const first = floor(from / step);
  const sections = Array.from({ length: ceil(to / step) - first + 1 }, () => []);
  for (let i = 0; i < tris.length; i += 3) {
    const tri = [0, 1, 2].map((j) => points[tris[i + j]]);
    if (tri.some(([x, y]) => x < 0 || (arm && y < 1080))) continue;
    const axis = tri.map((p) => p[k]);
    const lo = max(first, ceil(min(...axis) / step));
    const hi = min(first + sections.length, ceil(max(...axis) / step));
    for (let n = lo; n < hi; n++) {
      const edges = [];
      for (let j = 0; j < 3; j++) {
        const a = tri[j], b = tri[(j + 1) % 3];
        const x = n * step;
        if ((a[k] > x) === (b[k] > x)) continue;
        const f = (x - a[k]) / (b[k] - a[k]);
        edges.push([1 - k, 2, 3].map((q) => lerp(a[q], b[q], f)));
      }
      if (edges.length === 2) sections[n - first].push(edges);
    }
  }
  const profiles = sections.map((edges) => {
    const center = [0, 1].map((k) => {
      const coords = edges.flat().map((p) => p[k]);
      return (min(...coords) + max(...coords)) / 2;
    });
    const radial = [], blend = [];
    for (let j = 0; j < dirs; j++) {
      const theta = tau * j / dirs, u = cos(theta), v = sin(theta);
      let radius = 0, weight = 0;
      for (const [a, b] of edges) {
        const x = a[0] - center[0], z = a[1] - center[1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const den = dx * v - dz * u;
        if (abs(den) < 1e-7) continue;
        const f = (z * u - x * v) / den;
        if (f < -1e-5 || f > 1.00001) continue;
        const r = (x + f * dx) * u + (z + f * dz) * v;
        if (r <= radius) continue;
        radius = r;
        weight = lerp(a[2], b[2], f);
      }
      if (radius < 8) throw Error("Incomplete limb slice");
      radial.push(radius);
      blend.push(weight);
    }
    return [...center, radial, blend];
  });
  function sample(x, theta) {
    const row = max(0, min(x / step - first, profiles.length - 1.000001));
    const a = floor(row), fy = row - a;
    const angle = (theta / tau - floor(theta / tau)) * dirs;
    const i = floor(angle) % dirs, j = (i + 1) % dirs;
    const l = profiles[a], r = profiles[a + 1];
    const polar = (q) => lerp(q[i], q[j], angle - floor(angle));
    return [
      lerp(l[0], r[0], fy), lerp(l[1], r[1], fy),
      lerp(polar(l[2]), polar(r[2]), fy), lerp(polar(l[3]), polar(r[3]), fy),
    ];
  }
  return sample;
}

export function limbRig(model, male) {
  const { doc } = model;
  const node = doc.nodes.find((n) => n.name === "Body");
  const bones = doc.skins[node.skin].joints.map((k) => doc.nodes[k].name);
  const skin = doc.meshes[node.mesh].primitives.find((p) =>
    /_Body_\d+_SKIN/.test(doc.materials[p.material].name),
  );
  const attr = (key) => stream(model, skin.attributes[key]);
  const positions = attr("POSITION"), w = attr("WEIGHTS_0"), j = attr("JOINTS_0");
  const points = [];
  const elbow = bones.indexOf("J_Bip_L_LowerArm");
  for (let i = 0; i < positions.length / 3; i++) {
    let weight = 0;
    for (let q = i * 4; q < i * 4 + 4; q++)
      if (j[q] === elbow) weight += w[q];
    points.push([positions[3 * i] * 1000, positions[3 * i + 1] * 1000,
      positions[3 * i + 2] * 1000, weight]);
  }
  const source = { points, tris: stream(model, skin.indices) };
  const arm = slices(source, true, male ? 240 : 190, male ? 632 : 505);
  const leg = slices(source, false, 150, male ? 882 : 744);
  return { bones, male, arm, leg };
}

// Surface convention: +u runs towards the front of the limb, +v towards
// the extremity. +d points out. This makes all hardware interchangeable.
export function limbMesh(rig, paint, design) {
  const { male, arm, leg, bones } = rig;
  const position = [], uv = [], joints = [], weights = [], faces = [];
  const mounts = [], seams = [];
  for (const sign of [1, -1]) {
    const bone = (name) => {
      const id = bones.indexOf("J_Bip_" + (sign > 0 ? "L" : "R") + "_" + name);
      if (id < 0) throw Error("Missing " + name);
      return id;
    };
    const upper = bone("UpperArm"), lower = bone("LowerArm");
    let fixed;
    function rigid(joint, build) {
      const start = position.length / 3;
      fixed = bone(joint);
      build();
      fixed = null;
      mounts.push([start, position.length / 3]);
    }
    function onArm(t, a, d) {
      const x = male ? t * 1.25 + 2 : t;
      const [y, z, radius, f] = arm(x, a);
      const r = radius + d;
      return [x, y + r * cos(a), z + r * sin(a), upper, lower, f];
    }
    const band = bandProfile(male);
    function onBand(t, a, d) {
      const s = male ? 1.17 : 1;
      const r = band.radius + d - 0.055 * t;
      return [(band.pivot + t) * s, (band.height + r * cos(a)) * s,
        (band.depth + r * sin(a)) * s, upper];
    }
    function onLeg(t, a, d) {
      const y = male ? t * 1.18 : t;
      const [x, z, radius] = leg(y, a);
      const r = radius + d;
      return [x + r * cos(a), y, z + r * sin(a),
        bone(t > 500 ? "UpperLeg" : "LowerLeg")];
    }
    function vertex(q, tex) {
      const [x, y, z, joint, other = 0, w = 0] = q;
      if (!(x > 0)) throw Error("Limb crossed the centre line");
      const i = position.length / 3;
      position.push(sign * x / 1000, y / 1000, z / 1000);
      joints.push(fixed ?? joint, fixed != null ? 0 : other, 0, 0);
      weights.push(fixed != null ? 1 : 1 - w, fixed != null ? 0 : w, 0, 0);
      uv.push(...paint(tex));
      return i;
    }
    const tri = (a, b, c) => {
      if (sign > 0) faces.push(a, b, c);
      else faces.push(a, c, b);
    };
    // Split UVs at the seam without splitting the shading normals.
    function patch(nx, ny, fn, tex, wrap = false) {
      const start = position.length / 3;
      for (let j = 0; j <= ny; j++) {
        for (let i = 0; i <= nx; i++) {
          const s = i / nx, t = j / ny;
          const q = fn(s, t, i, j);
          const d = vertex(q, typeof tex === "function" ? tex(s, t, i, j) : tex);
          if (i && j) {
            const a = d - nx - 2;
            tri(a, a + 1, d);
            tri(a, d, d - 1);
          }
        }
        const k = start + j * (nx + 1);
        if (wrap) seams.push([k, k + nx]);
      }
    }
    // Contour points visit the face clockwise in image space (Y down).
    // Bevel faces use independent normals. A centre fan keeps convex
    // panels planar and the printed artwork aligned to their centre.
    function badge(frame, loop, rows, tex, cx = 0, cy = 0) {
      const at = (a, r, d) => frame(cx + a[0] * r, cy + a[1] * r, d);
      for (let j = 1; j < rows.length; j++) {
        const [r, z] = rows[j - 1], [s, t, color] = rows[j];
        patch(loop.length, 1, (_, v, i) => at(loop[i % loop.length],
          v ? s : r, v ? t : z), color, true);
      }
      if (tex == null) return;
      const [r, d] = rows.at(-1);
      const uvAt = (x, y) => typeof tex === "function" ? tex(x, y) : tex;
      const id = vertex(frame(cx, cy, d), uvAt(0, 0));
      const rim = loop.map((a) => vertex(at(a, r, d), uvAt(a[0], a[1])));
      for (let i = 0; i < rim.length; i++) tri(id, rim[i], rim[(i + 1) % rim.length]);
    }
    function plate(frame, x, y, d, width, height, thick, edge, face, radius = 1, chamfer = 0.6) {
      const r = min(radius, width * 0.49, height * 0.49);
      const ring = [];
      for (let n = 0; n < 4; n++) {
        const a = PI * n / 2;
        const cx = Math.sign(cos(a + PI / 4)) * (width / 2 - r);
        const cy = Math.sign(sin(a + PI / 4)) * (height / 2 - r);
        for (let i = 0; i <= 3; i++) {
          const b = a + PI * i / 6;
          ring.push([cx + r * cos(b), cy + r * sin(b)]);
        }
      }
      const inset = 1 - min(0.34, 2 * chamfer / min(width, height));
      badge(frame, ring, [[1, d], [1, d + thick * 0.75, edge],
        [inset, d + thick, typeof face === "number" ? face + 1 : edge]], face, x, y);
    }
    function disk(frame, x, y, rx, ry, rows, face, count = 16) {
      const ring = Array.from({ length: count }, (_, i) =>
        [rx * cos(tau * i / count), ry * sin(tau * i / count)]);
      badge(frame, ring, rows, face, x, y);
    }
    function tube(frame, path, radius, tone, sides = 6) {
      const line = path.map((p) => vector(...frame(...p).slice(0, 3)));
      let axis;
      const bases = line.map((p, i) => {
        const dir = line[min(line.length - 1, i + 1)].clone().sub(line[max(0, i - 1)]).normalize();
        axis ??= abs(dir.y) > 0.85 ? vector(1, 0, 0) : vector(0, 1, 0);
        const normal = dir.clone().cross(axis).normalize();
        axis = normal.clone().cross(dir);
        return [axis, normal, ...frame(...path[i]).slice(3)];
      });
      patch(sides, line.length - 1, (u, v, i, j) => {
        const [a, b, ...skin] = bases[j];
        const point = line[j].clone().addScaledVector(a, cos(tau * u) * radius)
          .addScaledVector(b, sin(tau * u) * radius);
        return [...point.toArray(), ...skin];
      }, tone, true);
    }
    design({ male, sign, onArm, onBand, onLeg, rigid, bone, badge, patch, plate, disk, tube });
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(position, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const normal = geo.attributes.normal.array;
  const a = vector(), b = vector();
  for (const [i, j] of seams) {
    a.fromArray(normal, 3 * i).add(b.fromArray(normal, 3 * j)).normalize();
    a.toArray(normal, 3 * i);
    a.toArray(normal, 3 * j);
  }
  const n = position.length / 3;
  if (n >= 65536 || [position, normal, uv, weights].some((x) => !x.every(Number.isFinite)))
    throw Error("Invalid mesh in " + design.name);
  if (uv.some((v) => v < 0 || v > 1)) throw Error("UV outside the atlas in " + design.name);
  for (let i = 0; i < n; i++) {
    if (a.fromArray(normal, i * 3).lengthSq() < 0.99 ||
        Math.abs(weights[i * 4] + weights[i * 4 + 1] - 1) > 1e-6)
      throw Error("Invalid normal or weights in " + design.name);
  }
  for (let i = 0; i < faces.length; i += 3) {
    const x = position[3 * faces[i]];
    if (x * position[3 * faces[i + 1]] <= 0 || x * position[3 * faces[i + 2]] <= 0)
      throw Error("Cannot separate sides of " + design.name);
  }
  const streams = [new Float32Array(position), normal, new Float32Array(uv),
    new Uint16Array(joints), new Float32Array(weights), new Uint16Array(faces)];
  const buffer = Buffer.concat(streams.map((s) => Buffer.from(s.buffer)));
  return { n, count: faces.length, ...(mounts.length ? { mounts } : {}), buffer };
}
