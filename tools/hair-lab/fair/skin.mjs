// Sample the existing rig's influence field on the finished lock rather
// than transferring a crease from the previous shape through its weights.
// Keep one continuous set of at most four joint functions over each
// lock. A per-vertex top-four switch would put the crease back.
import { ease } from "../salon/comb.mjs";
import assert from "node:assert/strict";
import { keepFour } from "../flow/anchor.mjs";
import { targets } from "./profiles.mjs";

export function spread(
  key,
  h,
  model,
  {
    radius = 25,
    depth = 1,
    gain = 1,
    sideGain = 1.068,
    shoulder = 1,
    region = "side",
    select = (name) => targets(key, name, "smooth"),
  } = {},
) {
  const { doc, pos } = model;
  const skin = doc.skins[doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const names = skin.joints.map((i) => doc.nodes[i].name);
  const head = names.indexOf("J_Bip_C_Head");
  assert.ok(head >= 0 && radius >= 5 && radius < 100);
  const groups = new Map();
  const out = { ...model, joints: model.joints.slice(), weights: model.weights.slice() };
  for (const [
    id,
    {
      section: { el: p },
      parent,
    },
  ] of h.strokes) {
    if (!select(id)) continue;
    const wide = /^(silk curl |silk slip |inner turn |temple curl )/.test(id);
    const family = parent || id;
    const group =
      region === "all"
        ? wide
          ? "long"
          : "short"
        : region === "side"
          ? (wide ? "long" : "short") + (id.endsWith("-1") ? "-" : id.endsWith(" 1") ? "+" : "0")
          : family;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ id, p, wide });
  }
  const part = new Float64Array(names.length);
  for (const items of groups.values()) {
    const samples = [];
    for (const { p } of items) {
      const rowSize = p.stride / 3;
      for (let j = 0; j < p.length; j++) {
        const off = p.start / 3 + j * rowSize;
        const indices = [0, Math.round(p.m * 0.33), Math.round(p.m * 0.67), p.m];
        // Give the points on a fine split less area than the main lock.
        const w = p.ink.thin ? 0.38 : 1;
        for (const k of indices) {
          const i = off + k;
          samples.push({
            x: pos[3 * i] * 1000,
            y: pos[3 * i + 1] * 1000,
            z: pos[3 * i + 2] * 1000,
            off: 4 * i,
            w,
          });
        }
      }
    }
    for (const { p, wide, id } of items) {
      const sum = new Float64Array(names.length);
      const start = p.start / 3,
        end = (p.start + p.stride * p.length) / 3;
      for (let i = start * 4; i < 4 * end; i++) sum[model.joints[i]] += model.weights[i];
      const take = Array.from(sum, (_, i) => i)
        .filter((i) => i !== head && sum[i] > 0)
        .sort((i, j) => sum[j] - sum[i])
        .slice(0, 3);
      const r2 = -0.5 / (radius * radius);
      for (let i = start; i < end; i++) {
        const x = 1000 * pos[3 * i],
          y = 1000 * pos[3 * i + 1],
          z = 1000 * pos[3 * i + 2];
        part.fill(0);
        let den = 0;
        for (const s of samples) {
          const k = r2 * ((x - s.x) ** 2 + (y - s.y) ** 2 + depth * (z - s.z) ** 2);
          if (k < -21) continue;
          const w = s.w * Math.exp(k);
          den += w;
          for (let a = s.off; a < s.off + 4; a++) part[model.joints[a]] += w * model.weights[a];
        }
        let others = 0;
        for (let j = 0; j < part.length; j++) {
          if (!take.includes(j)) {
            part[j] = 0;
            continue;
          }
          const adj = names[j].includes("Shoulder") ? shoulder : 1;
          part[j] *= ((wide ? sideGain : gain) * adj) / den;
          others += part[j];
        }
        part[head] = Math.max(0, 1 - others);
        keepFour(part, out.joints, out.weights, i * 4);
      }
    }
  }
  return out;
}

// A long curl ending by the shoulder needs a little of the existing
// clavicle motion. Leave its cheek attachment alone. Never let the hand
// or upper-arm bones pull the point around when the arm is raised.
export function supportTips(key, h, skin) {
  if (key !== "layers") return;
  const { doc, weights, joints } = skin;
  const bones = doc.skins[doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin].joints;
  const w = new Float64Array(bones.length);
  for (const mirror of [-1, 1]) {
    const p = h.data["silk curl " + mirror].el;
    const bone = bones.findIndex(
      (id) => doc.nodes[id].name === "J_Bip_" + (mirror < 0 ? "R" : "L") + "_Shoulder",
    );
    assert.ok(bone >= 0);
    for (let j = 0; j <= p.n; j++) {
      const amount = 0.19 * ease(0.588, 0.98, j / p.n);
      if (amount === 0) continue;
      for (let i = p.start + j * p.stride; i < p.start + (j + 1) * p.stride; i += 3) {
        const k = (4 * i) / 3;
        w.fill(0);
        for (let q = k; q < k + 4; q++) w[joints[q]] += weights[q] * (1 - amount);
        w[bone] += amount;
        keepFour(w, joints, weights, k);
      }
    }
  }
}
