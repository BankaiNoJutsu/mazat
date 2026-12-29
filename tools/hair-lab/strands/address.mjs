// Recover paint coordinates from the UV on the skinned triangle, independent
// of the swatch or export's atlas packing. Cap charts are polar. Their strokes
// use head coordinates rather than the face of a swept lock.
export function address(part, uv, x, y) {
  if (!part || part.ink.disk || !Number.isFinite(x + y)) return null;
  const i = 2 * (part.start / 3);
  const a = uv[i],
    b = uv[i + 2 * part.m],
    end = uv[i + (part.stride / 3) * 2 - 2];
  const t = uv[i + 1],
    last = uv[i + ((2 * part.stride) / 3) * part.n + 1];
  const inside = part.back > 0 && x > b;
  const u = inside ? 1 - (x - b) / (end - b) : (x - a) / (b - a);
  const v = (y - t) / (last - t);
  const r = part.ink.side < 0 ? 1 - u : u;
  if (![r, v].every((q) => q >= -1e-4 && q < 1.0001)) throw Error("UV lies outside " + part.name);
  return { r, v, inside };
}
