import { bounds, stream, syncBounds } from "../../../../fit.js";
import { fade, mix } from "../curves.js";
import { materialRole } from "../../../../avatar.js";

// The standalone headband occupies a narrow strip through the crown.
// Preserve the volume of the bangs in front of it and the back below it.
// The rounded compression curve leaves depth between adjacent layers.
export function seatBand(model) {
  const d = model.doc;
  const scalp = bounds(model, /_HairBack_/);
  const u = scalp.max[0] / 96.1,
    Y = scalp.max[1] - 72 * u,
    Z = 0.5 * (scalp.max[2] + scalp.min[2]);
  const hair = d.nodes.find((n) => n.name === "Hair" && n.mesh != null);
  if (!hair) return;
  for (const q of d.meshes[hair.mesh].primitives) {
    if (materialRole(d.materials[q.material].name) !== "hair") continue;
    const idx = q.attributes.POSITION,
      p = stream(model, idx);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] / u,
        z = (p[i + 2] - Z) / u,
        y = (p[i + 1] - Y) / u - z * 0.06;
      const h = Math.max(0, y + 28);
      const length = Math.hypot(x / 112, h / 108);
      const strip = fade(60, 21, Math.abs(z + 9)) * fade(-71, -28, y);
      const cupRadius = Math.hypot((y + 84) / 50, (z + 4 - 0.14 * (y + 84)) / 42);
      const ear = fade(1.79, 0.82, cupRadius) * fade(181, 136, Math.abs(x));
      if ((strip <= 0 && ear <= 0) || length < 0.69) continue;
      // Cap at the outside of the padding. Recess the lower side sections
      // into each ear cup without flattening long tails behind the head.
      const limit = mix(0.992, 0.877, ear),
        soft = limit * 0.171;
      const curved = limit - soft + soft * Math.tanh(Math.max(0, length - limit + soft) / soft);
      const k = mix(1, Math.min(1, curved / length), Math.max(strip, ear));
      p[i] = u * x * k;
      p[i + 1] += u * h * (k - 1);
    }
    syncBounds(d.accessors[idx], p);
  }
}
