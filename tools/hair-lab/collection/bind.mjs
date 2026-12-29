// Work on the exported skeleton, so every adjustment survives a VRM import.
import { stream, syncBounds } from "../../../src/fit.js";
import { mesh } from "../finish/export.mjs";
import { roundCrown } from "../plait/apex.mjs";
import { carry } from "../whole/fall.mjs";
import { dress, rings as centersOf, longBlend, setWeights } from "../whole/weights.mjs";
import { combFall } from "./contact.mjs";
import { catalog } from "./list.mjs";
import { keepFour } from "../flow/anchor.mjs";
import { ease } from "../salon/comb.mjs";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";

// Blend the existing shoulder and spring field along each free length.
// A complete row shares one set of influences so the two lips don't shear.
function rings(rig, parts, select) {
  const { doc } = rig;
  const a = mesh(doc).attributes;
  const joints = stream(rig, a.JOINTS_0),
    weights = stream(rig, a.WEIGHTS_0);
  const skin = doc.skins[doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const frame = scalpFrame(rig);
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
export function hang(rig, parts, pos, { step = 111, anchor = 1495, extra = 0 } = {}) {
  const { doc } = rig,
    { scale, delta } = scalpFrame(rig);
  const a = mesh(doc).attributes,
    j = stream(rig, a.JOINTS_0),
    w = stream(rig, a.WEIGHTS_0);
  const skin = doc.skins[doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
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
    { scale, delta } = scalpFrame(rig);
  const skin = doc.skins[doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const names = skin.joints.map((i) => doc.nodes[i].name);
  const head = names.indexOf("J_Bip_C_Head");
  const nape = names.indexOf("Mazat_Hair_Nape_0");
  const attr = mesh(doc).attributes,
    j = stream(rig, attr.JOINTS_0),
    w = stream(rig, attr.WEIGHTS_0);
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
export function refine(key, rig, guide, meta, pos, normal) {
  if (meta.covered || scalpFrame(rig).layer) return;
  if (key === "hime") carry(rig, guide, pos, normal);
  else if (meta.long)
    combFall(
      rig,
      guide,
      pos,
      normal,
      (p) => p.ink.region === "back" || p.ink.region === "tail" || p.ink.role === "liner",
    );
  if (key === "side" || meta.tucked) roundCrown(rig, guide.parts[0], pos, normal);
}
// Only lengths below the hat rim may respond freely to a turn. Move
// the covered fraction back to the head using fitted height so a tall
// bun, a hat-adjusted tail and a slider edit all use the same boundary.
function beneathHat(rig, frame, attr, pos) {
  const j = stream(rig, attr.JOINTS_0),
    w = stream(rig, attr.WEIGHTS_0);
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
export function bind(key, rig, guide, meta) {
  const { doc } = rig;
  const attr = mesh(doc).attributes,
    pos = stream(rig, attr.POSITION),
    normal = stream(rig, attr.NORMAL);
  refine(key, rig, guide, meta, pos, normal);
  const springs = doc.extensions.VRMC_springBone?.springs?.filter((s) => s.name?.startsWith("Mazat_Hair_"));
  // A closed hood or pack already has its own skinning and damping.
  // Never overwrite that garment fit with the free-hanging profile.
  const frame = scalpFrame(rig);
  syncBounds(doc.accessors[attr.POSITION], pos);
  if (frame.layer) return;
  if (!springs?.length) {
    if (meta.hat) beneathHat(rig, frame, attr, pos);
    return;
  }
  const automatic = !meta.motion || meta.motion === "auto";
  if (meta.coils) {
    // A close cut moves as a single mass. The front spring is based at
    // the forehead and reaches the opposite edge of the dome. Limit its
    // leverage at the back, keeping the fade and the added curls together.
    const head = scalpFrame(rig).joint;
    const joints = stream(rig, attr.JOINTS_0),
      weights = stream(rig, attr.WEIGHTS_0);
    const skin = doc.skins[doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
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
    if (automatic)
      for (const s of springs)
        for (const link of s.joints.slice(0, -1)) {
          link.stiffness *= 1.56;
          link.dragForce = Math.max(0.57, link.dragForce);
        }
    return;
  }
  if (catalog[key].batch === 0) dress(key, rig, guide.parts, pos, automatic);
  else bindLengths(key, rig, guide, meta, pos, automatic);
  followThrough(key, rig, guide, pos);
  if (meta.hat) beneathHat(rig, frame, attr, pos);
}
function bindLengths(key, rig, guide, meta, pos, automatic) {
  const pendant = (p) => p.ink.flank;
  const free = (p) =>
    !pendant(p) &&
    !(meta.shortTail && (p.ink.region === "tail" || p.ink.tailCore)) &&
    (p.ink.region === "tail" ||
      (p.ink.region === "back" && meta.long) ||
      p.name.startsWith("ribbon core") ||
      p.ink.role === "liner" ||
      meta.independent?.(p));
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
    automatic,
  );
}
