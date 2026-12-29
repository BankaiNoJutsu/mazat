import { nativeSides } from "./sides.js";

// Each side of a paired item is a disconnected island in the bind pose.
// Keep original vertex order so the ranges for rigid details stay contiguous.
// Some older accessories use a single painted island. Reflect the geometry
// together with its skin bindings, keeping the UVs on the painted half.
export function fitSide(mesh, row, part, names) {
  const native = nativeSides[row.id];
  if (!row.side || (!native && row.side === "both")) return mesh;
  const { pos, index } = mesh;
  const left = (native ?? row.side) === "left";
  const used = new Uint32Array(pos.length / 3 + 1);
  const faces = [];
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i+1], c = index[i+2];
    if ((pos[3*a] + pos[3*b] + pos[3*c] >= 0) !== left) continue;
    faces.push(a, b, c);
    used[a] = used[b] = used[c] = 1;
  }
  if (!faces.length) throw Error("Missing side mesh for " + row.id);
  const vertices = [];
  for (let i = 0; i < used.length; i++) {
    const keep = used[i];
    used[i] = vertices.length;
    if (keep) vertices.push(i);
  }
  const offsets = row.side === "both" ? [false, true] : [native && native !== row.side];
  const n = vertices.length * offsets.length;
  const out = { index: new (n > 65535 ? Uint32Array : Uint16Array)(faces.length * offsets.length) };
  const channels = { pos: 3, normal: 3, uv: 2, j: 4, w: 4 };
  for (const [key, stride] of Object.entries(channels))
    out[key] = new mesh[key].constructor(n * stride);
  const swaps = names.map((name, i) => {
    const target = names.indexOf(name?.replace(/_([LR])_/, (_, side) => side === "L" ? "_R_" : "_L_"));
    return target < 0 ? i : target;
  });
  const mounts = [];
  for (const [copy, flip] of offsets.entries()) {
    const start = copy * vertices.length;
    for (const [key, stride] of Object.entries(channels)) {
      const src = mesh[key], dest = out[key];
      let offset = start * stride;
      for (const v of vertices) {
        for (let k = 0; k < stride; k++) {
          const value = src[v * stride + k];
          dest[offset++] = flip && key === "j" ? swaps[value] :
            flip && k === 0 && (key === "pos" || key === "normal") ? -value : value;
        }
      }
    }
    let j = faces.length * copy;
    for (let i = 0; i < faces.length; i += 3) {
      out.index[j++] = start + used[faces[i]];
      out.index[j++] = start + used[faces[i + (flip ? 2 : 1)]];
      out.index[j++] = start + used[faces[i + (flip ? 1 : 2)]];
    }
    for (const [lo, hi] of part.mounts ?? [])
      if (used[hi] > used[lo]) mounts.push([start + used[lo], start + used[hi]]);
  }
  if (part.mounts) part.mounts = mounts;
  return out;
}

// The two fitted bodies share left/right limb islands on the skin atlas.
export function sideMask(side) {
  if (side === "left") return u => u >= 0.5;
  if (side === "right") return u => u < 0.5;
}
