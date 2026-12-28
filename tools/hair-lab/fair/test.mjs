// Geometry tests run offline. No cached takes, exports or reference assets.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 as V } from "three";
import { fair, quality } from "./solve.mjs";
import { project, preserveLayers } from "./project.mjs";
import { refine, revise } from "./locks.mjs";
import { validate, inspector, selfCross } from "./guard.mjs";
import { draw, examples, fitted } from "./examples.mjs";
import { area } from "./files.mjs";
import { cut } from "../planes/design.mjs";
import { checkFaces } from "../strands/check-faces.mjs";
import { fitEdit } from "./sketch.mjs";

const grid = (n) =>
  Array.from({ length: n + 1 }, (_, j) =>
    [0, 1].map(
      (i) =>
        new V(
          i * 3 + Math.sin(j * 0.47) + (0.28 * i - 0.19) * (-1) ** j,
          2 - j + Math.cos(j * 0.71) * 0.1,
          i + 0.02 * j * j,
        ),
    ),
  );
const match = (a, b, eps = 1e-7) => {
  assert.equal(a.length, b.length);
  for (const [j, row] of a.entries())
    for (const [i, p] of row.entries()) assert.ok(p.distanceTo(b[j][i]) < eps, "mismatch at " + j + "/" + i);
};
const map = (a, f) => a.map((row) => row.map(f));
test("Banded solution satisfies the two fixed endpoints and the interior objective", () => {
  const radius = 0.079,
    tension = 0.31;
  for (const n of [3, 4, 5, 7, 23, 41]) {
    const raw = grid(n),
      q = fair(raw, { radius, tension });
    assert.deepEqual(q[0], raw[0]);
    assert.deepEqual(q[n], raw[n]);
    match(raw, grid(n));
    match(fair(raw, { radius: 0 }), raw);
    // dE/dx evaluated independently of the band representation.
    const grad = q.map((row, j) => row.map((p, i) => p.clone().sub(raw[j][i])));
    for (const [d, w] of [
      [[1, -2, 1], tension * (radius * n) ** 4],
      [[-1, 3, -3, 1], (radius * n) ** 6],
    ]) {
      for (let j = 0; j <= q.length - d.length; j++)
        for (const i of [0, 1]) {
          const diff = d.reduce((v, c, l) => v.addScaledVector(q[j + l][i], c), new V());
          d.forEach((c, l) => grad[j + l][i].addScaledVector(diff, w * c));
        }
    }
    for (const v of grad.slice(1, n).flat()) assert.ok(v.length() < 1e-7, "residual " + v.length());
  }
});
test("Mirror, reversal, scale and translation preserve the result", () => {
  const raw = grid(32),
    flip = (p) => new V(-p.x * 2, p.y * 2 + 100, p.z * 2 - 0.1);
  for (const fn of [(a) => fair(a), (a) => project(a, "arc", 40).grid, (a) => project(a, "wave", 40).grid]) {
    match(fn(map(raw, flip)), map(fn(raw), flip));
    match(fn(raw.slice().reverse()).reverse(), fn(raw));
  }
  const cubic = Array.from({ length: 27 }, (_, j) => {
    const t = j / 26;
    return [0, 1].map((i) => new V(i * (1 - t) + t ** 2, 1 - t, -2 * t ** 3 + t));
  });
  for (const kind of ["arc", "wave", "auto"]) match(project(cubic, kind, 3).grid, cubic);
});
test("Reject invalid controls and stalled rails", () => {
  for (const spec of [
    null,
    5,
    [],
    { twist: 0.3 },
    { axis: [3, 2] },
    { fit: "wavy" },
    { fit: "arc", exit: [1, 0, 0] },
    { radius: Infinity },
    { exit: [0, 0, 0] },
    { exit: [0, 1, 0], start: 1 },
    {
      start: 0.5,
      knots: [
        [0.3, 0, 0, 1, 0],
        [0.1, 0, 0, 1, 0],
      ],
    },
    { from: 0.2, to: 0.1, lane: 1, nib: 0 },
  ]) {
    assert.throws(() => validate(spec));
  }
  assert.throws(() => fair(grid(2)));
  assert.throws(() => fair(grid(4), { radius: Infinity }));
  const source = grid(6);
  source[1] = source[0];
  assert.throws(() => quality(source, 1), /no length/);
  source[0][1].z = NaN;
  assert.throws(() => fair(source), /finite grid/);
  const { h } = cut("shag"),
    pos = h.pos.slice(),
    nor = h.nor.slice(),
    last = [...h.strokes.keys()].at(-1);
  assert.throws(() => refine(h, (k) => (k === last ? { exit: [0, 0, 0] } : {})), /Invalid sweep/);
  assert.deepEqual(h.pos, pos);
  assert.deepEqual(h.nor, nor);
});
test("Anonymous gestures are deterministic on mirrored inputs without any named profile", () => {
  for (const e of examples) {
    const a = fitted(e),
      b = fitted(e);
    assert.deepEqual(a, b);
    const { original, score, blend } = a.report;
    assert.equal(blend, 1);
    assert.ok(
      score.peak < 0.4 * original.peak &&
        score.variation < original.variation &&
        score.gesture >= 0.925 * original.gesture,
    );
    for (const mirror of [1, -1]) {
      const h = draw(e, mirror),
        st = h.strokes.get("unknown");
      const [r] = refine(h, () => ({ fit: "auto" }));
      assert.ok(r.faces.outward > 0 && r.faces.reverse > 0);
      assert.ok(checkFaces(h) > 0);
      assert.ok(!selfCross(h, st, st.section.grid));
    }
  }
});
test("Reversals, repeated edges and nonlocal crossings fail the actual surface checks", () => {
  const h = draw(examples[1]),
    stroke = h.strokes.get("unknown");
  refine(h, () => ({ fit: "auto" }));
  const grid = map(stroke.section.grid, (p) => p.clone());
  const inspect = inspector(h, stroke);
  grid[4] = grid[3];
  assert.equal(inspect(grid).area, 0);
  const crossed = map(stroke.section.grid, (p) => p.clone());
  // Put two distant sections either side of a remote triangle.
  const tip = crossed.at(-1),
    prev = crossed.at(-2);
  const ids = h.faces.slice(stroke.start, stroke.start + 3).map((i) => new V().fromArray(h.pos, 3 * i));
  const [a, b, c] = ids;
  const center = a
    .clone()
    .add(b)
    .add(c)
    .multiplyScalar(1 / 3);
  const v = new V().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
  for (const col of [0, 1]) {
    tip[col] = center.clone().add(v);
    prev[col] = center.clone().sub(v);
  }
  assert.ok(selfCross(h, stroke, crossed));
});
test("Both whole-cut passes preserve every anchor, index, loop seam and normal", () => {
  let count = 0,
    total = 0;
  for (const key of Object.keys(area)) {
    for (const spec of [{}, { fit: "auto" }]) {
      const { h } = cut(key),
        pos = h.pos.slice(),
        ix = h.faces.slice();
      const report = refine(h, () => spec);
      assert.equal(report.length, h.strokes.size);
      if (!spec.fit) count += report.length;
      assert.deepEqual(h.faces, ix);
      assert.ok(checkFaces(h) > 0);
      for (const r of report) {
        const {
          section: { el: p },
        } = h.strokes.get(r.name);
        assert.ok(r.faces.checked === 2 * p.n * (p.m + p.back) && r.faces.outward > 0 && r.faces.reverse > 0);
        assert.ok(
          r.score.peak <= r.original.peak + 0.001 && r.score.variation <= r.original.variation + 0.001,
        );
        for (const j of [0, p.n]) {
          const at = p.start + j * p.stride;
          assert.deepEqual(h.pos.slice(at, at + p.stride), pos.slice(at, at + p.stride));
        }
        for (let j = 0; j <= p.n; j++) {
          const at = p.start + j * p.stride;
          assert.ok(
            new V().fromArray(h.pos, at).distanceTo(new V().fromArray(h.pos, at + p.stride - 3)) < 1e-6,
          );
          for (let q = at; q < at + p.stride; q += 3)
            assert.ok(Math.abs(new V().fromArray(h.nor, q).length() - 1) < 1e-6);
        }
      }
    }
    const { h } = cut(key);
    const chosen = revise(h, key, "shape");
    total += chosen.length;
    for (const item of chosen) if (item.kind !== "smooth") assert.equal(item.blend, 1);
    assert.ok(checkFaces(h));
  }
  assert.equal(count, 127);
  assert.equal(total, 52);
});
test("A neighbouring layer constrains the whole attachment without pulling the free tip", () => {
  const h = draw(examples[1]);
  const { el, grid } = h.strokes.get("unknown").section;
  const fit = project(grid, "auto", 166);
  assert.equal(preserveLayers(h, el, grid, fit), fit);
  const j = Math.floor(el.n * 0.22);
  const beside = grid[j][el.m].clone().add(new V(0.2, 0.8, -0.5));
  const run = (v) => preserveLayers({ parts: [el, {}], pos: [...h.pos, ...v.toArray()] }, el, grid, fit);
  const bound = run(beside);
  assert.ok(bound.held > 0);
  for (const [i, p] of grid[j].entries()) {
    const change = fit.grid[j][i].distanceTo(p);
    assert.ok(change > 0.001);
    assert.ok(bound.grid[j][i].distanceTo(p) < change * 0.1);
  }
  assert.deepEqual(bound.grid.slice(-4), fit.grid.slice(-4));
  assert.deepEqual(run(new V(250, 270, 230)).grid, fit.grid);
});
test("Only an unsafe setting is reduced. Invalid requests remain errors", () => {
  const name = "turned lining 1";
  const values = { width: 1.39, twist: 58, depth: 1.36, taper: -0.43, trim: 0.22, bend: 18, push: 16 };
  const input = { target: name, mode: "shape", fit: "auto", edits: { [name]: values } };
  const limited = fitEdit("curve", input);
  assert.deepEqual(limited.limited, ["bend"]);
  assert.ok(limited.edits[name].bend < 18 && values.bend === 18);
  for (const [k, v] of Object.entries(values)) if (k !== "bend") assert.equal(limited.edits[name][k], v);
  assert.throws(() => fitEdit("curve", { ...input, edits: { [name]: { width: 42 } } }), /width/);
  assert.throws(() => fitEdit("curve", { ...input, fit: "other" }), /Invalid/);
});
