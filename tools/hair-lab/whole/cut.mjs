// Every strand, including the small returns, is a closed ribbon. The only
// surface without a longitudinal fit is the foundation or an accessory.
import assert from "node:assert/strict";
import { brush } from "../strands/lock.mjs";
import { refine } from "../fair/locks.mjs";
import { validate } from "../fair/guard.mjs";
import { outer, ribbon } from "../strands/pigment.mjs";

import { hime } from "./hime.mjs";
import { wolf } from "./wolf.mjs";
import { curtain } from "./curtain.mjs";
import { side } from "./side.mjs";

const styles = { hime, wolf, curtain, side };
export const variants = ["auto", "mixed"];
export const areas = {
  fringe: "Forehead",
  cheek: "Face frame",
  crest: "Crown",
  back: "Back",
  nape: "Nape",
  tail: "Ponytails",
};
export function draw(key, { edits = {}, profiles = {} } = {}) {
  if (!Object.hasOwn(styles, key)) throw Error("Unknown whole cut " + key);
  const h = brush(key, { edits });
  const book = [],
    shadows = [],
    crown = [];
  const lock = (zone, name, keys, opts = {}) => {
    if (!Object.hasOwn(areas, zone)) throw Error("Bad zone " + zone);
    const { lead, accent = false, low = false, shade = 1, ink = {}, ...opts2 } = opts;
    const profile = Object.hasOwn(profiles, name) ? profiles[name] : lead;
    if (profile) assert.ok(["wave", "sweep", "echo"].includes(validate(profile)), name);
    const place = zone === "back" || zone === "tail" ? "back" : "head";
    const stroke = h.cutLock(name, keys, {
      n: opts.fine ? 15 : 23,
      zone: place,
      fixed: zone === "crest",
      balance: 0.19,
      ...opts2,
      ink: {
        dye: accent ? ribbon(1, ...(Array.isArray(accent) ? accent : [0.24, 0.63])) : outer,
        low,
        shade,
        region: zone,
        rate: low ? 0.72 : opts.fine ? 0.95 : 1.21,
        ...ink,
      },
    });
    const { start, end } = stroke;
    book.push({ zone, name, start, end, profile });
    return stroke;
  };
  const meta = styles[key]({ h, lock, shadows, crown });
  for (const k of [...Object.keys(edits), ...Object.keys(profiles)])
    assert.ok(h.strokes.has(k), "Unknown lock " + k);
  // Also check non-stroke surfaces. An accidental h.lock, h.trace or
  // h.shears must never appear in a review as an already fitted lock.
  assert.equal(book.length, h.strokes.size);
  assert.deepEqual(
    h.parts.filter((p) => !p.ink.island && p.name !== "crown ground").map((p) => p.name),
    book.map((s) => s.name),
  );
  assert.equal(h.parts.filter((p) => p.name === "crown ground").length, 1);
  return { h, book, shadows, crown, meta };
}
export function build(key, version = "mixed", options) {
  assert.ok(variants.includes(version), "Unsupported version " + version);
  const plan = draw(key, options);
  const { h, book, meta } = plan;
  const choose = new Map(
    book.map(({ name, profile }) => [name, version === "mixed" && profile ? profile : { fit: "auto" }]),
  );
  const reports = refine(h, (name) => choose.get(name));
  assert.equal(reports.length, h.strokes.size);
  const rows = reports.map((r, i) => {
    const { zone, name, start, end } = book[i];
    assert.equal(name, r.name);
    const directed = r.kind !== "fit";
    assert.equal(directed, !!book[i].profile && version === "mixed");
    return { name, zone, directed, start, end, blend: r.blend, shift: r.displacement };
  });
  const n = rows.filter((s) => s.directed).length;
  if (version === "mixed") {
    assert.ok(n && 2 * n < rows.length);
    assert.ok(rows.some((s) => s.zone === "fringe" && s.directed));
    assert.ok(rows.some((s) => s.zone === "fringe" && !s.directed));
  }
  const recipe = {
    base: "study-04",
    finish: key,
    variant: version,
    floor: meta.floor,
    locks: rows.length,
    directed: n,
  };
  return { ...plan, recipe, rows, reports };
}
