// Enrol a closed panel (including sheets and the narrow underlayers) in
// the same curve solver used by the studio brush. Coordinates in millimetres.
import assert from "node:assert/strict";
import { vec, clamp } from "../salon/comb.mjs";
import { refine } from "../fair/locks.mjs";
import { validate } from "../fair/guard.mjs";

export function register(h, p, start, end) {
  assert.ok(p.back >= 2 && p.m >= 2 && p.stride === 3 * (p.m + p.back + 1), p.name);
  const section = h.data[p.name];
  const v = (j, i) => vec().fromArray(h.pos, p.start + j * p.stride + i * 3);
  // A sampled sheet already carries its transported width axis. Reconstruct
  // the expected outward direction per row for the face orientation checks.
  const axes = Array.from({ length: p.n }, (_, j) => {
    const left = v(j, 0),
      right = v(j, p.m),
      l = v(j + 1, 0),
      r = v(j + 1, p.m);
    return right.clone().sub(left).add(r).sub(l).cross(l.clone().sub(left).add(r).sub(right)).normalize();
  });
  const guide = { at: (t) => ({ n: axes[clamp(Math.floor(t * p.n), 0, p.n - 1)] }) };
  return { section, start, end, guide, opt: { mirror: 1 } };
}
export function enroll(h, assign) {
  const book = [];
  let index = 0;
  h.strokes ??= new Map();
  for (const p of h.parts) {
    const start = index;
    const max = (p.start + p.stride * p.length) / 3;
    while (index < h.faces.length && h.faces[index] < max) index += 3;
    const end = index;
    assert.ok(end > start && h.faces[start] >= p.start / 3, p.name);
    const zone = assign(p);
    if (!zone) {
      assert.ok(!h.strokes.has(p.name), p.name);
      continue;
    }
    if (!h.strokes.has(p.name)) h.strokes.set(p.name, register(h, p, start, end));
    const stroke = h.strokes.get(p.name);
    assert.ok(stroke.start === start && stroke.end === end, p.name);
    const a = p.ink;
    a.region = zone;
    a.ridge ??= Math.max(1, Math.round(p.m * 0.43)) / p.m;
    a.side = a.side < 0 ? -1 : 1;
    a.thin ??= a.role === "slip";
    a.shade ??= 1;
    book.push({ name: p.name, zone, start, end });
  }
  assert.equal(index, h.faces.length);
  assert.equal(h.strokes.size, book.length);
  return book;
}

export function finish(plan, key, profiles, version = "mixed") {
  const { book, h, meta } = plan;
  for (const [name, spec] of Object.entries(profiles)) {
    assert.ok(h.strokes.has(name), "Unknown guide " + name);
    assert.ok(["sweep", "echo", "wave"].includes(validate(spec)), name);
  }
  const reports = refine(h, (n) => (version === "mixed" && profiles[n]) || { fit: "auto" });
  const byName = new Map(reports.map((r) => [r.name, r]));
  const rows = book.map((row) => {
    const r = byName.get(row.name);
    assert.ok(r && r.blend > 0 && r.displacement > 0, "No fit " + key + " " + row.name + " " + r?.recovered);
    return { ...row, directed: r.kind !== "fit", blend: r.blend, shift: r.displacement };
  });
  const directed = rows.filter((r) => r.directed).length;
  const recipe = {
    base: "collection",
    finish: key,
    variant: version,
    ...(meta.crop ? { crop: true } : {}),
    floor: meta.floor,
    locks: rows.length,
    directed,
  };
  return { ...plan, recipe, rows, reports };
}
