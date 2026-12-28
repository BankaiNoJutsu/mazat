// Run without exported files or a browser. Every zone must pass through
// a fit, including hidden layers, cowlicks and the small fringe returns.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { cast } from "../strands/seat.mjs";
import { draw, build } from "./cut.mjs";
import { groups } from "./views.mjs";
const totals = {
  hime: [48, 12, 13, 4],
  wolf: [48, 15, 10, 4],
  curtain: [48, 12, 14, 7],
  side: [43, 13, 11, 5],
};
const exercise = [
  { bend: 3, push: 1.5, width: 0.96, twist: 8 },
  { bend: -4, push: -1.5, width: 1.04, twist: -9 },
  { trim: 0.05, depth: 0.93, taper: 0.06 },
  { bend: 2.5, push: 2, width: 1.03, twist: 4, taper: -0.06 },
];
for (const [key, target] of Object.entries(totals)) {
  test(key + " covers the full cut and only directs the chosen strokes", () => {
    const source = draw(key),
      a = build(key, "auto"),
      b = build(key),
      again = build(key);
    assert.deepEqual(a.h.faces, b.h.faces);
    assert.deepEqual(a.h.faces, source.h.faces);
    assert.deepEqual(b.h.pos, again.h.pos);
    assert.deepEqual(b.h.nor, again.h.nor);
    assert.deepEqual(b.rows, again.rows);
    const fringe = b.rows.filter((r) => r.zone === "fringe");
    assert.deepEqual(
      [b.rows.length, b.recipe.directed, fringe.length, fringe.filter((r) => r.directed).length],
      target,
    );
    const map = groups(b.rows);
    assert.deepEqual(
      map[0].ids,
      map
        .slice(1)
        .flatMap((s) => s.ids)
        .sort((a, b) => a - b),
    );
    for (const [i, row] of b.rows.entries()) {
      const { name, directed } = row;
      const segment = b.h.strokes.get(name).section.el;
      const part = (h) => h.pos.slice(segment.start, segment.start + segment.stride * segment.length);
      const raw = part(source.h),
        automatic = part(a.h),
        mixed = part(b.h);
      assert.notDeepEqual(raw, automatic);
      assert.notDeepEqual(raw, mixed);
      if (directed) assert.notDeepEqual(automatic, mixed);
      else assert.deepEqual(automatic, mixed);
      assert.equal(a.reports[i].kind, "fit");
      for (const r of [a.reports[i], b.reports[i]]) {
        assert.equal(r.blend, 1);
        assert.ok(r.score.peak < 21 && r.score.variation < r.original.variation);
        assert.ok(r.faces.area > 0 && r.faces.thin > 0);
      }
    }
  });
  test(key + " still fits with edited length, width, twist and taper", () => {
    const { book } = draw(key);
    for (const [i, edit] of exercise.entries()) {
      const edits = Object.fromEntries(book.map(({ name }) => [name, edit]));
      const plan = build(key, i % 2 === 0 ? "auto" : "mixed", { edits });
      assert.equal(plan.reports.length, book.length);
      for (const r of plan.reports) {
        assert.ok(plan.h.strokes.get(r.name).edit);
        assert.ok(r.score.peak <= 32.01 && r.faces.outward > 0 && r.faces.reverse > 0, r.name);
      }
    }
  });
}

test("Curtain Part keeps the return tucked behind the center lock from the rear", () => {
  for (const version of ["auto", "mixed"]) {
    const { h } = build("curtain", version);
    const center = h.strokes.get("rolling 3");
    const tip = h.strokes.get("echo").section.el;
    const cover = h.faces.slice(center.start, center.end);
    // Probe both edges as well as the middle of the last two cross sections.
    // A loose corner can show through even if the centerline stays hidden.
    for (const angle of [-30, -15, 0, 15, 30]) {
      const yaw = (angle * Math.PI) / 180;
      const ray = new Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
      for (const row of [tip.n - 1, tip.n]) {
        for (let col = 0; col <= tip.m; col++) {
          const p = new Vector3().fromArray(h.pos, tip.start + row * tip.stride + 3 * col);
          assert.ok(cast(p, ray, h.pos, cover, 45) > 1, version + " exposed nape at " + angle + " degrees");
        }
      }
    }
  }
});

test("malformed or unknown guides fail before publication", () => {
  assert.throws(() => draw("other"), /Unknown whole cut/);
  assert.throws(() => draw("hime", { edits: { nonexistent: { bend: 2 } } }), /Unknown lock/);
  assert.throws(() => draw("side", { edits: { heart: { twist: 90 } } }), /between/);
  assert.throws(() => draw("wolf", { profiles: { blade: { exit: [0, NaN, 0] } } }));
  assert.throws(() => build("wolf", "silently-skip"), /Unsupported/);
});
