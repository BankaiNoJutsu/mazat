import { smooth } from "./warp.js";
// A garment is supported by the roundest part of the chest. A skin transfer
// alone would drag its lower panel into the fold, making even loose jackets
// look like a mould. Loft the *displacement* between support lines and retain
// the cut's original ease, graphics, seams and relief between the lines.
export function drape(r, part, skin, cage) {
  if (r.sex !== "F") return cage;
  const p = skin.POSITION;
  let apex = 0;
  for (let k = 0; k < p.length; k += 3)
    if (p[k + 1] > 1.07 && p[k + 1] < 1.194 && Math.abs(p[k]) < 0.125) apex = Math.max(apex, p[k + 2]);
  const support = smooth(0.121, 0.157, apex);
  if (!support) return cage;
  const id = part.row.name,
    outer = part.row.group === "Outerwear" && /plate|armor|chest rig|vest/i.test(id);
  const shirt = part.row.slot === "Tops";
  const cropped = shirt && /cropped|crop |baby tee|halter|corset|bolero|solar|sailor crop/i.test(id);
  const loose =
    shirt &&
    /T-shirt|neck tee|relaxed|jacket|hoodie|cardigan|blazer|coat|baseball|band tee|sweater|fleece|pullover|thermal|softshell|tunic|hawaiian|oxford|field shirt/i.test(
      id,
    );
  const vest = outer || /carrier|armor|tactical vest/i.test(id);
  const pad = vest ? 0.006 : loose ? 0.0045 : 0.003;
  const anchor = vest ? 0.865 : loose ? 0.907 : cropped ? 1.013 : 0.966;
  const target = apex - 0.14 + pad;
  const low = [0, 0, 0];
  cage.sample(0.035, 0.973, 0.104, low);
  const waist = low[2];
  return {
    s: cage.s,
    sample(x, y, z, out) {
      cage.sample(x, y, z, out);
      if (z < 0.025 || y < 0.875 || y > 1.25 || Math.abs(x) > 0.2) return;
      const front = smooth(0.024, 0.11, z) * smooth(0.194, 0.079, Math.abs(x));
      const upper = smooth(1.233, 1.136, y);
      const hem = smooth(anchor - 0.022, anchor + 0.056, y);
      const w = front * support * upper * hem;
      if (w < 1e-5) return;
      const t = smooth(anchor, 1.123, y);
      const loft = waist + (target - waist) * t;
      const influence = Math.max(0.35, smooth(1.154, 1.054, y));
      out[2] += w * (0.82 + 0.15 * influence) * Math.max(0, loft - out[2]);
      // Smooth the vertical transition at the front between the two supports.
      out[1] += w * (0.44 + 0.28 * influence) * (-0.007 * support * t - out[1]);
      out[0] *= 1 - 0.22 * w;
    },
  };
}
