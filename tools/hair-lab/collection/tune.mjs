// Try alternative spacings on the exact same sequence of fitted poses.
// Run only as an authoring diagnostic. Never write to the VRM.
import { stage } from "../render.mjs";
import { timeline, skin } from "../whole/action.mjs";
import { posed } from "../flow/measure.mjs";
import { design } from "./build.mjs";
import { hang } from "./bind.mjs";
import { selection } from "./list.mjs";
import { Vector3 } from "three";
await stage(async (run) => {
  for (const key of selection(process.argv.slice(2))) {
    const { rig, pos, j, w } = skin(key, "mixed");
    const { h } = design(key);
    const parts = h.parts.filter((p) => ["back", "tail"].includes(p.ink.region));
    const frames = [];
    for (const { clip, count } of timeline()) {
      await run("load", { id: "mixed-" + key + "-honey", width: 320, height: 360, ss: 1 });
      const batch = await run("motionBasis", { frames: Array.from({ length: count }, (_, i) => i), clip });
      frames.push(...batch.map((v) => v.hair.a));
    }
    const edges = parts.flatMap((p) =>
      [0, 3 * p.m].map((o) => ({
        p,
        ids: Array.from({ length: p.length }, (_, i) => (p.start + i * p.stride + o) / 3),
      })),
    );
    const ids = edges.flatMap((e) => e.ids);
    const q = new Float32Array(pos.length);
    const v = new Vector3(),
      u = new Vector3(),
      a = new Vector3(),
      d = new Vector3();
    const records = [];
    for (const anchor of [1450, 1480, 1495, 1530, 1570, 1610, 1650])
      for (const step of [100, 111, 120, 130, 140, 150, 160, 170, 180]) {
        hang(rig, parts, pos, { anchor, step });
        const peaks = edges.map(() => 0);
        const where = edges.map(() => 0);
        for (let f = 0; f < frames.length; f++) {
          posed(frames[f], pos, j, w, q, ids);
          for (let l = 0; l < edges.length; l++) {
            const { p, ids } = edges[l];
            v.fromArray(q, 3 * ids[0]);
            for (let i = 1; i < ids.length; i++) {
              u.fromArray(q, 3 * ids[i]);
              a.subVectors(u, v).normalize();
              const angle = 1 - a.dot(d);
              if (i > 1 && angle > peaks[l]) {
                peaks[l] = angle;
                where[l] = i - 1;
              }
              d.copy(a);
              v.copy(u);
            }
          }
        }
        const results = peaks
          .map((s, l) => ({
            angle: (Math.acos(Math.max(-1, 1 - s)) * 180) / Math.PI,
            where: edges[l].p.name + "@" + where[l],
          }))
          .sort((a, b) => b.angle - a.angle);
        const score = results.slice(0, 7).reduce((s, a) => s + a.angle / 7, 0) * 0.62 + 0.38 * results[0].angle;
        records.push({
          anchor,
          step,
          score,
          report: results
            .slice(0, 3)
            .map((k) => k.where + " " + k.angle.toFixed(1))
            .join(" "),
        });
      }
    console.log(
      key,
      records.find((x) => x.anchor === 1495 && x.step === 111),
    );
    console.table(records.sort((a, b) => a.score - b.score).slice(0, 7));
  }
});
