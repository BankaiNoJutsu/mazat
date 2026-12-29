import { hairMotionFor } from "../settings.js";
import { refine } from "./contact.js";
import { dress, rings as centersOf, longBlend, setWeights, keepFour } from "./weights.js";
import { ease } from "./shape.js";

// Work on the exported skeleton, so every adjustment survives a VRM import.

// Blend the existing shoulder and spring field along each free length.
// A complete row shares one set of influences so the two lips don't shear.
function rings(rig, parts, select) {
  const { doc } = rig;
  const { skinIndex: joints, skinWeight: weights } = rig;
  const skin = doc.skins[rig.frame.node.skin];
  const frame = rig.frame;
  for (const p of parts.filter(select)) {
    const count = skin.joints.length;
    const off = (4 * p.start) / 3,
      width = (4 * p.stride) / 3;
    const rows = Array.from({ length: p.length }, (_, i) => {
      const row = new Float64Array(count);
      for (let k = off + i * width; k < off + (i + 1) * width; k++) row[joints[k]] += (weights[k] * 4) / width;
      return row;
    });
    const radius = Math.max(1.5, p.n * 0.063);
    for (let i = 0; i <= p.n; i++) {
      const w = new Float64Array(count);
      const release = ease(0, 0.24, i / p.n);
      let total = 0;
      for (let j = 0; j <= p.n; j++) {
        const c = Math.exp(-0.5 * ((j - i) / radius) ** 2);
        if (c < 0.0001) continue;
        for (let k = 0; k < count; k++) w[k] += rows[j][k] * c;
        total += c;
      }
      for (let k = 0; k < count; k++) w[k] *= release / total;
      w[frame.joint] += 1 - release;
      for (let k = off + i * width; k < off + (i + 1) * width; k += 4) keepFour(w, joints, weights, k);
    }
  }
}
// A tail may begin above the part, or reappear halfway down an existing
// panel. Its affiliation comes from height, never the first visible ring.
// Avoid assigning the leading edge to a shoulder just because it's nearby.
function hang(rig, parts, pos, { step = 111, anchor = 1495, extra = 0 } = {}) {
  const { doc } = rig,
    { scale, delta } = rig.frame;
  const { skinIndex: j, skinWeight: w } = rig;
  const skin = doc.skins[rig.frame.node.skin];
  const names = skin.joints.map((i) => doc.nodes[i].name);
  const joint = (id) => names.indexOf("Mazat_Hair_" + id + "_0");
  const head = names.indexOf("J_Bip_C_Head"),
    neck = names.indexOf("J_Bip_C_Neck"),
    chest = names.indexOf("J_Bip_C_UpperChest");
  const rootedTail = joint("Tail0");
  const falls = (prefix) => [2, 3, 4].map((i) => joint(prefix + "Fall" + i)).filter((i) => i >= 0);
  for (const p of parts) {
    const { centers } = centersOf(p, pos);
    const tail = p.ink.region === "tail" || p.name.startsWith("ribbon core");
    const side = centers[Math.round(p.n * 0.62)].x < 0 ? "R_" : "L_";
    const splitTail = joint(side + "Tail0");
    const root = splitTail >= 0 ? splitTail : rootedTail;
    const tracks = falls(side);
    const lengths = tracks.length ? tracks : falls("");
    const tied = tail || (p.ink.role === "liner" && p.name.startsWith("silk fall"));
    const chain = p.ink.longRope
      ? [
          head,
          head,
          root,
          names.indexOf("Mazat_Hair_" + side + "Tail0_1"),
          neck,
          chest,
          joint(side + "Curl"),
        ].filter((v) => v >= 0)
      : p.ink.flank
        ? [
            head,
            head,
            joint(side + "Side"),
            names.indexOf("Mazat_Hair_" + side + "Side_1"),
            neck,
            chest,
            joint(side + "Curl"),
          ].filter((v) => v >= 0)
        : [head, tied && root >= 0 ? root : head, neck, chest, ...lengths];
    for (const [row, c] of centers.entries()) {
      const y = ((c.y - 1000 * delta[1]) * 0.89403) / scale + 49.97;
      const mix = longBlend(1495 - ((anchor - y + extra) * 111) / step, chain);
      setWeights(j, w, p, row, mix);
    }
  }
}
// Do not rotate the whole sheet around the head. The nape guide adds
// follow-through only in the short span before the torso takes over.
// The same profile applies to overlapping layers at a given height.
function followThrough(key, rig, guide, pos) {
  const sheets = ["hime", "layers", "fringe", "waves"].includes(key);
  const rosette = key === "braidbob";
  if (!sheets && !rosette) return;
  const { doc } = rig,
    { scale, delta } = rig.frame;
  const skin = doc.skins[rig.frame.node.skin];
  const names = skin.joints.map((i) => doc.nodes[i].name);
  const head = names.indexOf("J_Bip_C_Head");
  const nape = names.indexOf("Mazat_Hair_Nape_0");
  const { skinIndex: j, skinWeight: w } = rig;
  if (nape < 0) return;
  for (const p of guide.parts) {
    const bundle = rosette && /^(rose core|petal )/.test(p.name);
    const rear =
      sheets && (p.ink.region === "back" || p.ink.role === "liner" || (key === "hime" && p.ink.region === "crest"));
    const curl = (key === "hime" || key === "layers") && p.ink.region === "cheek";
    if (!bundle && !rear && !curl) continue;
    const { centers } = centersOf(p, pos);
    const target = curl
      ? names.indexOf("Mazat_Hair_" + (centers[Math.floor(p.n * 0.63)].x < 0 ? "R" : "L") + "_Curl_0")
      : nape;
    if (target < 0) continue;
    for (const [row, c] of centers.entries()) {
      if (bundle) {
        // All nine wraps and the hidden core must turn as one.
        setWeights(j, w, p, row, [
          [head, 0.885],
          [nape, 0.115],
        ]);
        continue;
      }
      const k = (4 * (p.start + row * p.stride)) / 3;
      const y = (c.y - 1000 * delta[1]) / scale;
      const amount = curl ? 0.213 * ease(1483, 1354, y) : 0.31 * ease(1558, 1461, y) * ease(1364, 1448, y);
      if (!amount) continue;
      const mix = [];
      let extra = 0;
      for (let i = k; i < k + 4; i++)
        if (w[i]) {
          // At the next spline span four joints are active and the head
          // contributes at most 1/6. Close this channel before that knot
          // so that changing the bone budget never leaves a kink.
          const part = j[i] === head ? w[i] * amount * (curl ? 1 : ease(0.17, 0.396, w[i])) : 0;
          extra += part;
          mix.push([j[i], w[i] - part]);
        }
      if (!extra || mix.length === 4) continue;
      mix.push([target, extra]);
      setWeights(j, w, p, row, mix);
    }
  }
}
// Only lengths below the hat rim may respond freely to a turn. Move
// the covered fraction back to the head using fitted height so a tall
// bun, a hat-adjusted tail and a slider edit all use the same boundary.
function beneathHat(rig, frame, pos) {
  const { skinIndex: j, skinWeight: w } = rig;
  const joints = rig.doc.skins[frame.node.skin].joints;
  const row = new Float64Array(joints.length);
  for (let i = 0, k = 0; i < pos.length; i += 3, k += 4) {
    const y = ((pos[i + 1] - frame.delta[1]) * 1000) / frame.scale;
    const hold = ease(1418, 1531, y);
    if (hold <= 0) continue;
    row.fill(0);
    for (let s = k; s < k + 4; s++) row[j[s]] += w[s] * (1 - hold);
    row[frame.joint] += hold;
    keepFour(row, j, w, k);
  }
}
// Rebind the fitted surface to the VRM chains. Both the drag preview and
// the export use the actual joint streams after hats have been seated.
export function bindLocks(doc, frame, guide, data, p) {
  if (data.layout) doc = data.layout;
  const { key } = guide;
  const hat = !!p.hat && p.hat !== "none";
  const meta = { ...guide.meta, covered: hat || p.comms === "headset", hat };
  const rig = { doc, frame, skinIndex: data.skinIndex, skinWeight: data.skinWeight };
  const pos = data.position;
  refine(key, frame, guide, meta, pos, data.normal);
  const springs = doc.extensions.VRMC_springBone?.springs?.filter((s) => s.name?.startsWith("Mazat_Hair_"));
  // A closed hood or pack already has its own skinning and damping.
  // Never overwrite that garment fit with the free-hanging profile.
  if (frame.layer) return;
  if (!springs?.length) {
    if (meta.hat) beneathHat(rig, frame, pos);
    return;
  }
  if (meta.coils) {
    // A close cut moves as a single mass. The front spring is based at
    // the forehead and reaches the opposite edge of the dome. Limit its
    // leverage at the back, keeping the fade and the added curls together.
    const head = rig.frame.joint;
    const { skinIndex: joints, skinWeight: weights } = rig;
    const skin = doc.skins[rig.frame.node.skin];
    const id = skin.joints.findIndex((b) => doc.nodes[b].name === "Mazat_Hair_Front_0");
    if (id < 0) throw Error("Missing coil spring " + key);
    for (let j = 0; j < joints.length; j += 4) {
      let amount = 0;
      for (let k = j; k < j + 4; k++) if (joints[k] === id) amount += weights[k];
      amount *= key === "hightop" ? 0.147 : 0.192;
      weights.fill(0, j, j + 4);
      joints[j] = head;
      weights[j] = 1 - amount;
      joints[j + 1] = id;
      weights[j + 1] = amount;
    }
    // The last entry only anchors the tip and has no spring parameters.
    for (const s of springs)
      for (const link of s.joints.slice(0, -1)) {
        link.stiffness *= 1.56;
        link.dragForce = Math.max(0.57, link.dragForce);
      }
  } else {
    if (["hime", "wolf", "curtain", "side"].includes(key)) dress(key, rig, guide.parts, pos);
    else bindLengths(key, rig, guide, meta, pos);
    followThrough(key, rig, guide, pos);
    if (meta.hat) beneathHat(rig, frame, pos);
  }
  const selected = hairMotionFor(guide.id, p.detailed.hairMotion);
  const nominal = hairMotionFor(guide.id);
  if (selected !== nominal) adjustResponse(data, springs, nominal, selected);
}
function bindLengths(key, rig, guide, meta, pos) {
  const pendant = (p) => p.ink.flank;
  const free = (p) =>
    !pendant(p) &&
    !(meta.shortTail && (p.ink.region === "tail" || p.ink.tailCore)) &&
    (p.ink.region === "tail" ||
      (p.ink.region === "back" && meta.long) ||
      p.name.startsWith("ribbon core") ||
      p.ink.role === "liner" ||
      p.independent);
  const long = (p) => free(p) && (meta.long || key === "tails") && p.ink.role !== "tie";
  rings(rig, guide.parts, (p) => free(p) && !long(p));
  if (guide.parts.some(long))
    hang(rig, guide.parts.filter(long), pos, key === "tails" ? { anchor: 1570, step: 150 } : meta.chain);
  if (guide.parts.some(pendant)) hang(rig, guide.parts.filter(pendant), pos, { anchor: 1646, step: 89 });
  dress(
    key,
    rig,
    guide.parts.filter((p) => !free(p) && !pendant(p)),
    pos,
  );
}

// One template response per cut, including when that same strength is
// picked manually. Move a share to or from the spring's own rigid parent
// only. Every setting retains the same shape in a player without springs.
const gain = { subtle: 0.46, natural: 0.77, expressive: 1, dynamic: 1.26 };
function adjustResponse({ sources, skinIndex, skinWeight }, springs, nominal, selected) {
  if (selected === "off") {
    for (let i = 0; i < skinIndex.length; i += 4) {
      for (let k = i; k < i + 4; k++) {
        const parent = sources[skinIndex[k]] ?? skinIndex[k];
        skinIndex[k] = parent;
        for (let j = i; j < k; j++) {
          if (skinIndex[j] !== parent) continue;
          skinWeight[j] += skinWeight[k];
          skinIndex[k] = skinWeight[k] = 0;
          break;
        }
      }
    }
    return;
  }
  const ratio = gain[selected] / gain[nominal];
  for (const spring of springs) {
    for (const joint of spring.joints.slice(0, -1)) {
      joint.stiffness /= Math.sqrt(ratio);
      joint.dragForce -= 0.085 * Math.log(ratio);
    }
  }
  for (let i = 0; i < skinIndex.length; i += 4) {
    for (let j = i; j < i + 4; j++) {
      const parent = sources[skinIndex[j]];
      if (parent == null || !skinWeight[j]) continue;
      let slot = -1;
      for (let k = i; k < i + 4; k++) {
        if (skinIndex[k] === parent) {
          slot = k;
          break;
        }
        if (!skinWeight[k]) slot = k;
      }
      if (slot < 0) continue;
      const delta = Math.min(skinWeight[slot] * 0.72, skinWeight[j] * (ratio - 1));
      if (!delta) continue;
      skinIndex[slot] = parent;
      skinWeight[slot] -= delta;
      skinWeight[j] += delta;
    }
  }
}
