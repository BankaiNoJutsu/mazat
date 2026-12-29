// A paired raster check, specific to this studio light and Honey. Only
// count dark pixels surrounded by hair on all sides. A few grazing
// contours can pass this test. Inspect the worst frame, too.
import { stage, folder } from "../render.mjs";
import { cut } from "../planes/design.mjs";
import { lockStudy } from "../cases.mjs";
import { decode } from "fast-png";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
assert.ok(lockStudy);
const h = cut("tails").h,
  indices = h.faces.length,
  end = h.faces.findIndex((i) => i >= h.parts[1].start / 3);
assert.ok(end > 0 && !(end % 3));
const dir = folder + "/plait/inspect";
mkdirSync(dir, { recursive: true });
const dim = 428;
function find(data) {
  const { channels: c, data: rgba } = decode(Buffer.from(data, "base64"));
  const px = (x, y) => (x + y * dim) * c;
  const hair = (x, y) => rgba[px(x, y)] > 119 && rgba[px(x, y)] - rgba[px(x, y) + 2] > 9;
  let dark = 0,
    deep = 0,
    n = 0;
  for (let y = 4; y < dim * 0.53; y++)
    for (let x = 4; x < dim - 4; x++) {
      const q = px(x, y);
      if (hair(x, y)) {
        n++;
        continue;
      }
      if (rgba[q] > 108 || rgba[q] - rgba[q + 2] < -22) continue;
      if (
        [
          [3, 0],
          [0, 3],
          [2, 2],
          [2, -2],
        ].some(([u, v]) => !hair(x + u, y + v) || !hair(x - u, y - v))
      )
        continue;
      if (rgba[q] < 84) deep++;
      dark++;
    }
  return { dark, deep, n };
}
const totalsById = {};
await stage(async (r) => {
  for (const k of ["joined", "ridge", "crest"]) {
    const id = k + "-tails-honey";
    const totals = [];
    let worst = -1;
    await r("load", { id, width: dim, height: dim, ss: 2 });
    await r("peel", { indices, parts: [[0, end]] });
    for (const pitch of [8, 24, 40, 56, 72, 84])
      for (let az = 0; az < 360; az += 20) {
        const src = await r("frame", { az, pitch, file: "png", focus: [1.45, -0.027, 0.245] });
        const res = find(src);
        assert.ok(res.n > 35000, "Too few hair pixels");
        if (res.dark > worst) {
          worst = res.dark;
          writeFileSync(dir + "/" + k + "-worst.png", Buffer.from(src, "base64"));
        }
        totals.push({ az, pitch, ...res });
      }
    writeFileSync(dir + "/" + k + ".json", JSON.stringify(totals));
    totalsById[k] = totals.reduce((sum, o) => sum + o.dark, 0);
    console.log(
      k,
      totals.length,
      "views,",
      totalsById[k],
      "possible interior outline pixels, peak",
      worst,
      "at",
      totals.find((o) => o.dark === worst),
    );
  }
});
for (const name of ["ridge", "crest"])
  assert.ok(totalsById[name] < 0.25 * totalsById.joined, "Inspect " + name + "-worst.png");
