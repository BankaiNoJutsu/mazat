// Read the exact same surface labels as the reviewer's pin tool. A narrow
// window through a single sheet and split visible islands on a lock are
// useful inspection targets, not automatic proof of a bad intersection.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { labelSize, sets, filename, decodeGroup, unpack } from "./frames.mjs";
import { selection, all } from "./list.mjs";
import { folder } from "../render.mjs";

export function analyze(ids, w, h, rows) {
  assert.equal(ids.length, w * h);
  const seen = new Uint8Array(ids.length);
  const queue = new Uint32Array(ids.length);
  const groups = Array.from({ length: rows.length + 2 }, () => []);
  const contact = new Uint32Array(groups.length);
  const hit = new Set();
  const findings = [];
  for (let p = 0; p < ids.length; p++) {
    const id = ids[p];
    if (seen[p]) continue;
    let k = 0,
      n = 1;
    queue[0] = p;
    seen[p] = 1;
    let x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0,
      total = 0,
      cx = 0,
      cy = 0;
    while (k < n) {
      const pt = queue[k++],
        x = pt % w,
        y = (pt - x) / w;
      cx += x;
      cy += y;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (let b = pt - w; b <= pt + w; b += w) {
        if (b < 0 || b >= ids.length) continue;
        for (let other = b - (x !== 0 ? 1 : 0); other <= b + (x !== w - 1 ? 1 : 0); other++) {
          const v = ids[other];
          if (v !== id) {
            if (other === b || pt === b) {
              contact[v]++;
              total++;
              hit.add(v);
            }
            continue;
          }
          if (!seen[other]) {
            seen[other] = 1;
            queue[n++] = other;
          }
        }
      }
    }
    let main = -1,
      peak = -1;
    for (const m of hit) {
      if (contact[m] > peak) {
        peak = contact[m];
        main = m;
      }
      contact[m] = 0;
    }
    hit.clear();
    if (n < 12 || x1 - x0 < 2 || y1 - y0 < 2 || x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1) continue;
    groups[id].push({
      n,
      w: x1 - x0 + 1,
      h: y1 - y0 + 1,
      x: Math.round(cx / n),
      y: Math.round(cy / n),
      host: main,
      share: peak / Math.max(1, total),
    });
  }
  const name = (i) => (i < 1 ? "background" : i === 1 ? "foundation" : rows[i - 2].name);
  for (const [id, list] of groups.entries()) {
    list.sort((a, b) => b.n - a.n);
    for (const [index, f] of list.entries()) {
      if (id > 0 && (f.host < 2 || f.share < 0.46)) continue;
      const hole = f.share > 0.91;
      const split = index > 0 && list[0].n > f.n * 1.1;
      if (id > 0 && !hole && !split) continue;
      const size = (f.n / w / w) * 300 * 300;
      if (size < 15 || size > 1780) continue;
      const type = id === 0 ? "window" : hole ? "island" : "interrupted";
      const score = Math.round(
        Math.sqrt(size) *
          100 *
          (id === 0 ? 1 : f.share) *
          (hole ? 2 : 1) *
          (id === 1 ? 0.68 : 1) *
          (split ? 1.3 : 1),
      );
      findings.push({
        type,
        owner: name(id),
        host: name(f.host),
        area: f.n,
        share: +f.share.toFixed(2),
        at: [f.x, f.y],
        span: [f.w, f.h],
        score,
      });
    }
  }
  return findings.sort((a, b) => b.score - a.score);
}
export function measure(key, preview = false) {
  const { rows } = JSON.parse(readFileSync(resolve(folder, key + ".json")));
  const seen = new Set(),
    alerts = [];
  const scan = (data, w, h, name) => {
    for (const a of analyze(data, w, h, rows)) alerts.push({ ...a, view: name });
  };
  if (preview) {
    const data = readFileSync(resolve(folder, "proof", "mixed-" + key + "-honey.png.ids"));
    const frame = 300 * 338;
    assert.equal(data.length, 12 * frame);
    for (let i = 0; i < 12; i++) scan(data.subarray(frame * i, frame * (i + 1)), 300, 338, i);
  } else
    for (const s of sets) {
      for (const [i, b] of decodeGroup(readFileSync(filename(key, "labels", s.id))).entries()) {
        scan(unpack(b), ...labelSize, s.mode + (s.start + i));
      }
    }
  const samples = [];
  for (const a of alerts.sort((a, b) => b.score - a.score)) {
    const id = a.owner + " ⇢ " + a.host;
    if (seen.has(id)) continue;
    seen.add(id);
    samples.push(a);
  }
  return samples;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const keys = args.includes("--all") ? all : selection(args),
    out = {};
  for (const key of keys) {
    const f = (out[key] = measure(key, args.includes("--proof")));
    const shown = args.includes("--gaps") ? f.filter((q) => q.type === "window") : f;
    if (shown.length)
      console.log(
        key,
        shown.length,
        shown
          .slice(0, 3)
          .map((t) => t.view + "@" + t.at + " " + t.owner + " in " + t.host + " [" + t.score + "]")
          .join(" · "),
      );
  }
  writeFileSync(
    resolve(folder, args.includes("--proof") ? "proof-overlaps.json" : "overlaps.json"),
    JSON.stringify(out, null, 2),
  );
}
