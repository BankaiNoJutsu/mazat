// Bake a soft stop ONLY for locks that enter the face during the challenge
// poses. The rest mesh stays exactly where the artist drew it. Interpolate
// the influence back toward the head in a smooth neighbourhood of each
// risky location. Free ends keep moving. No extra bones or runtime checks.
import { Vector3 as V, Matrix4, Ray } from "three";
import { posed } from "../flow/measure.mjs";
import { bounds, contactDepth, facial } from "./face.mjs";
import { keepFour } from "../flow/anchor.mjs";
import { targets } from "./profiles.mjs";

export function protect(
  key,
  h,
  rig,
  m,
  takes,
  { radius = 26, margin = 1.7, select = (n) => targets(key, n, "smooth") } = {},
) {
  const body = facial(rig);
  const skin = m.doc.skins[m.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const head = skin.joints.findIndex((i) => m.doc.nodes[i].name === "J_Bip_C_Head");
  const ids = [];
  for (const p of h.parts)
    if (select(p.name)) {
      const start = p.start / 3,
        end = (p.start + p.length * p.stride) / 3;
      for (let i = start; i < end; i++) ids.push(i);
    }
  const rest = ids.map((i) => new V().fromArray(m.pos, i * 3).multiplyScalar(1000));
  const buf = new Float32Array(m.pos.length);
  const local = new Matrix4(),
    world = new Matrix4(),
    end = new V(),
    ray = new Ray(),
    hit = new V(),
    box = {};
  const cut = new Float64Array(ids.length);
  for (const { rows } of takes)
    for (const { a } of rows) {
      const inv = world.fromArray(a[head]).invert();
      const basis = a.map((mat) => (mat ? local.fromArray(mat).premultiply(inv).toArray() : null));
      posed(basis, m.pos, m.joints, m.weights, buf, ids);
      for (let j = 0; j < ids.length; j++) {
        const p = rest[j];
        end.fromArray(buf, 3 * ids[j]);
        if ((end.y > body.y1 && p.y > body.y1) || (end.z < body.z && p.z < body.z)) continue;
        const distance = p.distanceTo(end);
        if (distance < 0.05) continue;
        ray.origin.copy(p);
        ray.direction.subVectors(end, p).divideScalar(distance);
        end.addScaledVector(ray.direction, margin);
        const depth = contactDepth(body, ray, distance + margin, bounds(p, end, p, box), hit);
        if (depth < distance + margin) {
          cut[j] = Math.max(cut[j], Math.min(0.935, 1 - (depth - margin) / distance));
        }
      }
    }
  // Merge close samples to avoid a different weight at every neighbour.
  const nodes = [];
  for (const i of cut.map((_, i) => i).sort((a, b) => cut[b] - cut[a])) {
    if (!cut[i]) break;
    if (!nodes.some((n) => rest[i].distanceToSquared(n.p) < 36)) nodes.push({ p: rest[i], amount: cut[i] });
  }
  const out = { ...m, joints: m.joints.slice(), weights: m.weights.slice() };
  const w = new Float64Array(skin.joints.length);
  const scale = -0.5 / (radius * radius);
  for (let j = 0; j < ids.length; j++) {
    const k = ids[j] * 4;
    let a = 0,
      b = 0;
    for (const n of nodes) {
      const v = n.amount * Math.exp(rest[j].distanceToSquared(n.p) * scale);
      const t = v ** 6;
      a += t * v;
      b += t;
    }
    const amount = b > 1e-22 ? Math.min(0.952, (a / b) * 1.17) : 0;
    if (amount < 1e-6) continue;
    w.fill(0);
    for (let i = k; i < k + 4; i++) w[m.joints[i]] += m.weights[i] * (1 - amount);
    w[head] += amount;
    keepFour(w, out.joints, out.weights, k);
  }
  return { skin: out, nodes };
}
