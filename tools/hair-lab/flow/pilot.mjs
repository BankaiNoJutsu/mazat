// Offline drape on the two fixed Yvette gallery rigs. Coordinates in mm
// except for the arrays read back from glTF. Never apply this to the catalog.
import { atRoot, keepFour } from "./anchor.mjs";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { ease, clamp } from "../salon/comb.mjs";
import assert from "node:assert/strict";

export const profiles = {
  tails: {
    start: 1510,
    enter: 0.185,
    leave: 0.31,
    shoulder: 0.37,
    neck: 0.29,
    bias: 0,
    clearance: 11,
    trace: { at: 0.167, across: 0.198, depth: 0.37, fade: 0.264 },
  },
  layers: {
    start: 1484,
    enter: 0.08,
    leave: 0.22,
    shoulder: 0.358,
    neck: 0.172,
    bias: -0.12,
    clearance: 11,
    drape: 69,
    wave: 38,
  },
};
// The integral of smoothstep over each end and a constant slope between.
// This keeps the handoff from the head C2 without collecting all the bend
// into a narrow band at the shoulders.
export function gradual(u, enter, leave) {
  const area = (t) => t ** 3 * (1 - 0.5 * t),
    speed = 1 / (1 - 0.5 * (enter + leave));
  if (u < enter) return enter * area(u / enter) * speed;
  if (u > 1 - leave) return 1 - leave * area((1 - u) / leave) * speed;
  return (u - 0.5 * enter) * speed;
}

// Narrow the buried end about the middle of the front surface. Scale
// every point on the ring, including the underside, to keep it closed.
export function taperRoot(pos, source, part, i, t, { width = 0.097, hold = 0.107, end = 0.429 } = {}) {
  const row = i - ((i - part.start) % part.stride);
  const a = row + 3 * Math.floor(part.m / 2),
    b = row + 3 * Math.ceil(part.m / 2);
  const fade = 1 - ease(hold, end, t);
  for (let k = 0; k < 3; k++) {
    const mid = 0.5 * (source[a + k] + source[b + k]);
    pos[i + k] += (mid - pos[i + k]) * (1 - width) * fade;
  }
  return fade;
}

function tie(pos, source, part, i, arm, clearance) {
  const t = Math.floor((i - part.start) / part.stride) / part.n;
  const sign = Math.sign(source[i]);
  pos[i + 2] -= 0.001 * arm * clearance;
  // Keep the two sheets in a definite order all the way around the bow.
  if (part.name.startsWith("ribbon arc 4 ")) {
    const weight = ease(0.26, 0.479, t) * ease(0.83, 0.7, t);
    pos[i + 2] -= 0.005 * weight;
    pos[i] += sign * 0.0009 * weight;
  }
  if (part.name.startsWith("ribbon reprise ")) {
    const fade = taperRoot(pos, source, part, i, t);
    pos[i + 2] += 0.0025 * fade;
    pos[i] -= sign * 0.0012 * fade;
  }
}

function drape(y, d, z, { clearance, drape, wave }) {
  // Work from the authored fall, before the generic shoulder clearance.
  // The lower return starts below the elbow. Let outer locks bow further.
  const field = ease(1420, 1260, y) * ease(1004, 1174, y) * ease(-179, -27, z);
  const release = ease(71, 135, d) * ease(-129, -52, z) * ease(1195, 1090, y) * ease(955, 1038, y);
  const bow =
    ease(1404, 1218, y) * ease(1025, 1215, y) * ease(-46, -160, z) * (0.27 + 0.73 * ease(13, 111, d));
  return 0.001 * (z - field * drape - release * clearance - bow * wave);
}

export function profile(m, cfg = profiles[m.name]) {
  const { bones, parts, name } = m;
  const { scale, delta } = scalpFrame(m.model);
  assert.ok(
    cfg && profiles[name] && Math.abs(scale - 0.89403) < 0.0001 && Math.abs(delta[1] - 0.04997) < 0.0001,
    "Use the two Yvette study rigs",
  );
  const { start, enter, leave, neck, shoulder, bias, clearance } = cfg;
  assert.ok(enter > 0 && leave > 0 && enter + leave <= 1 && start > 1352);
  const tail = name === "tails";
  const out = { ...m, pos: m.pos.slice(), joints: m.joints.slice(), weights: m.weights.slice() };
  const { pos, joints, weights } = out;
  const slot = (k) => {
    const i = bones.indexOf(k);
    assert.ok(i >= 0, "Missing " + k);
    return i;
  };
  const head = slot("J_Bip_C_Head"),
    cervical = slot("J_Bip_C_Neck"),
    upper = slot("J_Bip_C_UpperChest"),
    fall = slot("Mazat_Hair_Fall2_0");
  const sides = ["R", "L"].map((s) => ({
    pivot: tail ? slot("Mazat_Hair_" + s + "_Tail0_0") : head,
    arm: slot("J_Bip_" + s + "_Shoulder"),
  }));
  const w = new Float64Array(bones.length);
  for (const part of parts) {
    const end = part.start + part.stride * part.length;
    for (let i = part.start; i < end; i += 3) {
      const off = 4 * (i / 3),
        x = 1000 * pos[i],
        z = 1000 * pos[i + 2];
      let y = 1000 * pos[i + 1];
      const d = Math.abs(x),
        radius = Math.hypot(x, z);
      const { pivot, arm } = sides[x < 0 ? 0 : 1];
      if (tail) {
        const air = ease(78, 145, d) * ease(-136, -72, z) * ease(1237, 1116, y) * ease(938, 1030, y);
        tie(pos, m.pos, part, i, air, clearance);
        y = 1000 * pos[i + 1];
      } else pos[i + 2] = drape(y, d, delta[2] * 1000 + scale * m.h.pos[i + 2], cfg);
      if (y >= start || y <= 1131) continue;
      const top = tail ? 1454 + (start - 1454) * ease(108, 175, d) : start - 13 * ease(140, 72, radius);
      const u = clamp((top - y) / (top - 1150));
      const travel = gradual(u, enter, leave);
      const torso = clamp(travel + (0.043 + bias * (0.5 - travel)) * 4 * travel * (1 - travel));
      const lateral = tail ? 1 : ease(14, 98, d);
      const neckWeight = neck * torso * ease(1256, 1380, y) * (1 + 0.38 * (1 - lateral));
      const lower = torso - neckWeight;
      const shoulderWeight = lower * (shoulder - 0.1 * ease(1280, 1154, y)) * lateral;
      const free = ease(1256, 1110, y) * 0.606;
      const base = lower - shoulderWeight;
      // Fade back to the existing spring chain at the ends. Keep the
      // original root weights on the interior of the long cut as well.
      let amount = ease(1131, 1170, y);
      if (!tail) {
        const outer = ease(79, 115, radius);
        amount *= ease(start, start - 24, y) * ease(89, -1, z);
        amount *= outer + (1 - outer) * ease(start - 19, 1352, y);
      }
      if (!amount) continue;
      w.fill(0);
      for (let k = off; k < off + 4; k++) w[joints[k]] += weights[k] * (1 - amount);
      w[pivot] += (1 - torso) * amount;
      w[cervical] += neckWeight * amount;
      w[arm] += shoulderWeight * amount;
      w[upper] += base * (1 - free) * amount;
      w[fall] += base * free * amount;
      keepFour(w, joints, weights, off);
    }
  }
  if (tail && cfg.trace !== false)
    for (const side of [-1, 1]) atRoot(out, "windward trace " + side, cfg.trace);
  return out;
}
