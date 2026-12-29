// Run the same paint path as the exporter without an editor or reference assets.
import assert from "node:assert/strict";
import { cel } from "../fold/export.mjs";
import { cover, stamp, compile } from "./cover.mjs";
import { position } from "./project.mjs";
import { layered, recipe, takeover } from "./paint.mjs";
import { contours } from "./contours.mjs";
import { measure } from "./measure.mjs";

const fields = ["pos", "index", "normal", "uv"];
assert.equal(takeover(0.6), 0);
assert.equal(takeover(0.9), 1);
// One plane above the left edge of another, in millimeters.
function cards(gap, duplicate = false) {
  const pos = [],
    index = [],
    parts = [];
  function plane(name, a, b, z) {
    const start = pos.length,
      k = start / 3;
    for (const h of [1520, 1480]) for (const w of [a, b]) pos.push(w / 1000, h / 1000, z / 1000);
    index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    parts.push({
      start,
      name,
      m: 1,
      n: 1,
      stride: 6,
      width: b - a,
      ink: { side: 1 },
      sweep: () => [141, 201, 1, 0.8, 0.9],
    });
  }
  plane("bottom", -20, 20, 0);
  plane("top", -27, -3, gap);
  if (duplicate) plane("extra", -27, -3, gap + 1);
  const guide = { pos, index, parts };
  const paths = parts.slice(1).map((p) => [p.name, "bottom", 0, 0, 6, 0.34, 0.1, 0.24, 0.76, 0.9, 24, -1]);
  cover(guide, paths);
  return (u, v = 0.5, inside = false) =>
    parts[0].sweep(...position(guide, parts[0], u, v), 154, 0, u, v, inside);
}
const blank = [141, 201, 1, 0.8, 0.9],
  clear = cards(6);
for (const gap of [-4, 0, 0.8, 26])
  assert.deepEqual(cards(gap)(0.46), blank, "Behind, almost flush, or too far");
assert.deepEqual(clear(0.46, 0.02), blank);
assert.deepEqual(clear(0.46, 0.5, true), blank);
assert.deepEqual(clear(0.86), blank);
assert.ok(clear(0.46)[0] < 101);
assert.deepEqual(clear(0.46).slice(1), blank.slice(1));
assert.deepEqual(clear(0.46), cards(6, true)(0.46), "A third lock must not double the shadow");
const custom = { lock: "low keel", over: "nape diagonal", lip: 6.25, shade: 0.205 };
const find = (arr) => arr.find((a) => a[0] === custom.over && a[1] === custom.lock);
assert.equal(find(recipe("shag", custom))[4], 6.25);
assert.equal(find(recipe("shag"))[4], 5.65);
assert.throws(() => recipe("shag", { ...custom, lock: "unknown" }));

for (const overrides of [
  { lip: 0 },
  { lip: Infinity },
  { lip: 11 },
  { shade: NaN },
  { shade: -0.1 },
  { shade: 0.7 },
])
  assert.throws(() => recipe("shag", { ...custom, ...overrides }));

let inspected = 0,
  hits = 0;
for (const key of Object.keys(contours)) {
  const { guide: a } = cel(key),
    { guide: b } = layered(key);
  for (const f of fields) assert.deepEqual(a[f], b[f], key + " changed " + f);
  assert.equal(a.recipe.paintStudy, "cel");
  assert.equal(b.recipe.paintStudy, "layer");
  const seen = new Set();
  for (const row of measure(key, b)) {
    assert.ok(row.visible > 0, key + " missed " + row.id);
    assert.ok(!seen.has(row.id), "Duplicate overlap " + row.id);
    seen.add(row.id);
    hits++;
  }
  for (const [i, p] of b.parts.entries()) {
    assert.equal(p.name, a.parts[i].name);
    for (let j = 0; j <= p.n; j++)
      for (let n = 0; n <= p.m + p.back; n++) {
        const u = n <= p.m ? n / p.m : 1 - (n - p.m) / p.back,
          v = j / p.n;
        const start = p.start + j * p.stride + n * 3;
        const sample = (l) =>
          l.sweep(...b.pos.slice(start, start + 3).map((x) => x * 1000), 154, 0, u, v, n > p.m);
        const lab5 = sample(a.parts[i]),
          ink = sample(p);
        assert.ok(ink.every(Number.isFinite) && ink[0] >= 0 && ink[0] <= 255, p.name + " invalid paint");
        assert.equal(ink[1], lab5[1], p.name + " outline");
        assert.equal(ink[4], lab5[4], p.name + " color accent");
        inspected++;
      }
  }
  for (const path of recipe(key)) {
    const [over, lock, az, pitch, width, tint, from, hold, turn, to, reach, side] = path;
    const p = b.parts.find((p) => p.name === lock);
    const sample = stamp(
      b,
      b.parts.findIndex((p) => p.name === over),
      az,
      pitch,
    );
    const pen = compile(b, p, sample, { width, tint, from, hold, turn, to, reach }, side);
    const hit = {};
    for (let j = 0; j <= 30; j++)
      for (let i = 0; i <= 15; i++) {
        const u = i / 15,
          v = j / 30;
        if (pen(...position(b, p, u, v), u, v, hit)) {
          assert.ok(hit.gap > 1.02 && hit.gap < reach);
          assert.ok(hit.mask > 0 && hit.mask <= 1 && hit.shade >= 0 && hit.shade <= 1.052 * tint);
        }
      }
  }
  console.log(key, seen.size, "painted crossings");
}
const h = layered("shag", {}, undefined, {}, custom);
assert.deepEqual(h.guide.recipe.overlap, custom);
const tuned = layered(
  "layers",
  {},
  { "silk curl 1": { twist: 15, width: 0.9 } },
  { "silk curl 1": { at: 0.45, across: 0.31, span: 0.15 } },
);
assert.equal(tuned.guide.recipe.handles["silk curl 1"].at, 0.45);
console.log(
  inspected,
  "surface samples across",
  hits,
  "painted overlaps, original geometry, accents and outlines",
);
