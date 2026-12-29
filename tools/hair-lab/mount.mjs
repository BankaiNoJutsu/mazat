import { seatBundle } from "./collection/seat.mjs";
import { seatTips } from "../../src/detailed/hair/shoulders.js";
import { study } from "./session.mjs";
import * as wear from "../../src/detailed/hair/wear.js";
import { dimensions } from "../../src/detailed/hair/sculpt.js";
import { ease, clamp, vec } from "../../src/detailed/hair/shape.js";
export * from "../../src/detailed/hair/wear.js";

// The unposed rest mesh owns UVs and ink. Fit a fresh copy for each rig.
export function instance(guide, values) {
  const { pos, normal, uv } = guide;
  // The crown braid is pinned for simulation but has to expand with the
  // curtain underneath it. Give both the same volume field during sizing,
  // then restore the static rig descriptors before binding.
  const sizeWeave = guide.recipe?.finish === "sidebraid" && values?.hairVolume;
  const parts = sizeWeave
    ? guide.parts.map((p) =>
        /^(cross weave|clasp)/.test(p.name)
          ? { ...p, ink: { ...p.ink, static: false, place: "back", drape: true, stretch: 0 } }
          : p,
      )
    : guide.parts;
  const mesh = dimensions(
    { ...guide, guide, parts, pos: pos.slice(), normal: normal.slice(), uv: uv.slice() },
    values,
  );
  mesh.parts = guide.parts;
  // The fade and coils use one taper. A vertex projects back to a row
  // on the dome, even when the curl crosses several rings diagonally.
  if (mesh.parts[0]?.name === "curl dome" && (values?.hairLength || values?.hairVolume)) {
    const length = clamp(values.hairLength / 100 || 0, -1, 1);
    const vol = clamp(values.hairVolume / 100 || 0, -1, 1);
    const pt = vec();
    for (const p of mesh.parts) {
      const curl = p.ink?.curl;
      if (!curl) continue;
      for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
        const j = curl.j + pt.fromArray(pos, i).multiplyScalar(1000).sub(curl.pivot).dot(curl.axis);
        const amt = vol * ease(12, 35, j),
          x = 1 + amt * (vol > 0 ? 0.139 : 0.067),
          z = 1 + amt * (vol > 0 ? 0.126 : 0.058);
        mesh.pos[i] *= x;
        mesh.pos[i + 2] = (pos[i + 2] + 0.032) * z - 0.032;
        mesh.pos[i + 1] += 0.012 * length * ease(17, 42, j);
        pt.set(normal[i] / x, normal[i + 1], normal[i + 2] / z)
          .normalize()
          .toArray(mesh.normal, i);
      }
    }
  }
  return mesh;
}
// The regular shoulder drape starts above a *low* tie. Without this
// correction the first rows move off the elastic on head turns. Apply it
// before Mazat allocates spring slots. It survives ordinary VRM skinning.
export function fit(mesh, frame, staticHead = false) {
  const data = drape(mesh, frame, staticHead);
  study.getStore()?.capture?.(data, frame);
  return data;
}
function drape(mesh, frame, staticHead) {
  // A chin-length, inward turned section can span from in front of the
  // shoulder to behind it. The sign test for long falls must not split
  // this cap. Seat these hemlines vertically above the actual shoulder.
  // Keep locks that hang over the chest on the front pressure field.
  // A tassel must follow the end of its plait even when it is short.
  const frontal = (p) => p.ink?.flank || p.ink?.overCollar;
  const forward = (p) => (frontal(p) ? { ...p, ink: { ...p.ink, place: "front", static: false } } : p);
  if (!staticHead && (frame.layer === "pack" || frame.layer === "ruck")) {
    // A pack closes the back only. Use the normal shirt drape over the
    // straps instead of squeezing the forward tendrils into the pack.
    const front = mesh.parts.filter((p) => frontal(p) || p.ink?.place === "front");
    if (front.length) {
      const over = wear.fit(
        { ...mesh, pos: mesh.pos.slice(), normal: mesh.normal.slice(), parts: front.map(forward) },
        { ...frame, layer: undefined },
      );
      const back = wear.fit({ ...mesh, parts: mesh.parts.filter((p) => !front.includes(p)) }, frame);
      for (const p of front) {
        for (const name of ["position", "normal", "skinIndex", "skinWeight"]) {
          const k = name.startsWith("skin") ? 4 / 3 : 1;
          const start = p.start * k,
            end = (p.start + p.stride * p.length) * k;
          back[name].set(over[name].subarray(start, end), start);
        }
      }
      return back;
    }
  }
  if (!staticHead && !frame.layer && mesh.parts.some(frontal)) {
    mesh = { ...mesh, parts: mesh.parts.map(forward) };
  }
  if (mesh.recipe?.crop && !staticHead && !frame.layer) {
    const skinned = wear.fit({ ...mesh, parts: mesh.parts.filter(frontal) }, frame);
    const { scale, delta } = frame;
    const { position, skinIndex, skinWeight } = skinned;
    for (let i = 0; i < position.length; i++) position[i] = (position[i] - delta[i % 3]) / scale;
    if (mesh.recipe.finish === "twintails") seatBundle(mesh, frame);
    seatTips({ ...mesh, parts: mesh.parts.filter((p) => !frontal(p)) }, frame, skinIndex, skinWeight);
    for (let i = 0; i < position.length; i++) position[i] = position[i] * scale + delta[i % 3];
    return skinned;
  }
  const data = wear.fit(mesh, frame, staticHead);
  const pin = mesh.recipe?.pin;
  if (!pin || staticHead || frame.layer || mesh.recipe.finish === "wind") return data;
  const { skinIndex, skinWeight, position } = data;
  const head = frame.joint;
  for (const { ink, start, stride, length } of mesh.parts) {
    if (ink?.place !== "back" || ink.static) continue;
    for (let i = start; i < start + stride * length; i += 3) {
      const y = ((position[i + 1] - frame.delta[1]) * 1000) / frame.scale;
      // Spread the bend down the whole fall. A short fade here bends the
      // braid into a sharp S as soon as the character turns their head.
      const pinned = ease(pin - 265, pin - 10, y);
      if (!pinned) continue;
      const offset = (i / 3) * 4;
      let slot = offset;
      for (let j = offset; j < offset + 4; j++) {
        if (skinIndex[j] === head) {
          slot = j;
          break;
        }
        if (skinWeight[j] < skinWeight[slot]) slot = j;
      }
      const old = skinWeight[slot];
      if (skinIndex[slot] === head && old >= pinned) continue;
      // A high fastening can already be within one float step of a
      // rigid head weight. Snap it without dividing by the tiny residual.
      if (old > 0.99999) {
        skinWeight.fill(0, offset, offset + 4);
        skinIndex[offset] = head;
        skinWeight[offset] = 1;
        continue;
      }
      const fraction = (1 - pinned) / (1 - old);
      for (let j = offset; j < offset + 4; j++) skinWeight[j] *= fraction;
      skinWeight[slot] = pinned;
      skinIndex[slot] = head;
    }
  }
  return data;
}

export function crown(locks, values) {
  const s = study.getStore();
  if (!s) return wear.crown(locks, values);
  if (locks.AllHair !== s.base) throw Error("Wrong motion profile for " + s.name);
  s.installed = true;
  return instance(s.guide, values);
}
export function hairline(tone, locks, saturation) {
  // The four looks share one parted hairline including the ears and nape.
  if (study.getStore()?.guide.recipe.base === "study-01") locks = { AllHair: "AllHair-d8ef7bb1655122d1" };
  return wear.hairline(tone, locks, saturation);
}
