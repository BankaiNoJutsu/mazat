// Run after draft.mjs --all. No browser or site needed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { cut } from "../planes/design.mjs";
import { mesh, dyes, viewData } from "../finish/export.mjs";
import { out } from "../export.mjs";
import { lockStudy } from "../cases.mjs";
import { along, ribs, edge, drape, period, ridge, partAt, swept } from "./ridge.mjs";
import { apply } from "./wrap.mjs";
assert.ok(lockStudy, "Select study 03");
const { h } = cut("tails"),
  head = h.parts[0];
for (const [sign, k, a, b, c, e, lo, peak, hi, strength] of along) {
  assert.ok(Math.abs(sign) === 1 && k >= 1 && k < ribs[sign < 0 ? 0 : 1].length);
  assert.ok(0 <= a && a < b && b <= c && c < e && e <= 1 && strength > 0);
  assert.ok(
    [lo, peak, hi].every((f) => f > 0 && f < 1),
    "Split must stay within its own section",
  );
}
for (const name of ["ridge", "crest"]) {
  const deep = name === "crest";
  let minimum = Infinity;
  for (const sign of [-1, 1]) {
    const rows = ribs[sign < 0 ? 0 : 1];
    // The cap is continuous for a full revolution around either elastic.
    for (let i = -100; i <= 1080; i++) {
      const h = sign * i * 0.1,
        lines = rows.map((row) => edge(row, h, sign, deep));
      for (let j = 1; j < lines.length; j++) minimum = Math.min(minimum, lines[j] - lines[j - 1]);
      assert.ok(Math.abs(lines.at(-1) - lines[0] - period) < 1e-7);
      if (i < 0) continue;
      const delta = ridge(1580, -period / 2, h, 0.5, deep) - ridge(1580, period / 2, h, 0.5, deep);
      assert.ok(Math.abs(delta) < 1e-8, "Discontinuity at wrap " + h);
    }
    // Check that a section does not turn back through the central part.
    for (const r of rows.slice(1, -1)) {
      let crossings = 0,
        before = false;
      for (let i = -3210; i <= 3450; i++) {
        const v = i / 10;
        const after = v >= edge(r, partAt(v, deep), sign, deep);
        if (before !== after) crossings++;
        before = after;
      }
      assert.equal(crossings, 1, "Each edge should meet the part once");
    }
  }
  assert.ok(minimum > 18, "Crossed or compressed sections " + minimum);
  const outside = { name: "crown ground", sweep: () => [169, 107, 0.083, 0.665, 0.591] };
  apply({ parts: [outside] }, name);
  for (let j = 0; j < head.length; j++)
    for (let i = 0; i <= head.m; i++) {
      const start = j * head.stride + 3 * i;
      const inputs = [...h.pos.slice(start, start + 3), 0, 0, i / head.m, j / head.n];
      const face = outside.sweep(...inputs, false);
      const back = outside.sweep(...inputs, true);
      assert.ok(face[0] > 0 && face[0] < 255);
      assert.deepEqual(back, [169, 107, 0.083, 0.665, 0.591]);
      assert.deepEqual(face.slice(1), back.slice(1));
    }
  console.log(name, "minimum angle between section lines", ((minimum * 360) / period).toFixed(2), "degrees");
}
// Probe contrasting lower strokes inside every fold. Swapping the
// backing color cannot alter the face of a fully covering piece.
let probes = 0;
for (const [i, [s, start, end, y0, y1, y2, y3, w]] of swept.entries()) {
  for (let j = 1; j < 40; j++) {
    const r = j / 40,
      q = 1 - r;
    const u = start + r * (end - start),
      y = q * q * q * y0 + 3 * q * r * (q * y1 + r * y2) + r * r * r * y3,
      H = w * 4 * q * r;
    for (const t of [0.2, 0.45, 0.62, 0.824]) {
      const trace = {};
      const v = y + H * t;
      const a = drape(0.6, u, v, s, 0.59, trace),
        b = drape(-0.34, u, v, s, 0.59);
      if (H < 2.7 || H * (1 - t) * 0.59 <= 0.92 || H * t * 0.59 <= 0.23) continue;
      assert.equal(trace.fold, i + 1);
      assert.ok(Math.abs(a - b) < 1e-9, "An underlying stroke is visible");
      probes++;
    }
  }
}
assert.ok(probes > 400);
console.log(probes, "opaque fold probes");
const model = (v, t) => readAvatar(readFileSync(resolve(out, "vrm", v + "-tails-" + t + ".vrm")));
for (const tone of dyes) {
  const a = model("ridge", tone),
    b = model("crest", tone),
    old = model("joined", tone);
  const ref = mesh(a.doc),
    attr = ref.attributes;
  const map = a.doc.materials[ref.material].pbrMetallicRoughness.baseColorTexture;
  const atlas = a.doc.images[a.doc.textures[map.index].source].bufferView;
  assert.deepEqual(
    a.doc.bufferViews.flatMap((_, i) => (viewData(a, i).equals(viewData(b, i)) ? [] : [i])),
    [atlas],
  );
  const doc = structuredClone(a.doc);
  doc.asset.extras.mazatHair.recipe.paintStudy = "crest";
  for (const k of Object.keys(doc))
    if (!["buffers", "bufferViews"].includes(k)) assert.deepEqual(doc[k], b.doc[k], k);
  const pole = stream(a, attr.POSITION)
    .slice(0, head.stride)
    .filter((_, i) => i % 3 === 1);
  assert.ok(Math.max(...pole) - Math.min(...pole) < 0.000001, "Crown split at apex");
  const normal = stream(a, attr.NORMAL),
    pos = stream(a, attr.POSITION),
    base = stream(old, attr.POSITION);
  for (let i = 0; i < pos.length; i += 3) {
    assert.ok(Math.abs(Math.hypot(...normal.subarray(i, i + 3)) - 1) < 1e-4, "Unnormalized normal");
    if (Math.hypot(pos[i] - base[i], pos[i + 1] - base[i + 1], pos[i + 2] - base[i + 2]) > 0)
      assert.ok(i < head.length * head.stride);
  }
  console.log(tone, "one distinct atlas, identical fit, springs and skeleton");
}
