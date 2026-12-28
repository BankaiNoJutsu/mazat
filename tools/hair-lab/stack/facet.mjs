// One flat, tapered side-plane at the temple. Replace old line work,
// keeping the geometric silhouette and the uppermost lip independent.
import { paintLock } from "./paint.mjs";
import { ease, mix, lift } from "../salon/comb.mjs";

// At the bob's temple follow a curved edge. The two levels of
// the shag need shorter, tapered returns and a quieter surface behind.
export function facet(args) {
  const old = paintLock(args);
  const name = args.p.name;
  const short = /^short return /.test(name),
    outer = /^outer sweep /.test(name);
  const wing = /^wing -?1$/.test(name),
    low = /^lower wing /.test(name),
    chop = /^chop -?1 3$/.test(name);
  if (!short && !outer && !wing && !low && !chop) return old;
  const flip = name.endsWith("-1") ? -1 : 1;
  return (v, r, under, root, prev, base, tone, crown, light, fold) => {
    const before = old ? old(v, r, under, root, prev, base, tone, crown, light, fold) : tone;
    if (under) return before;
    if (short || outer) {
      const chord =
        0.121 +
        0.319 * lift(v, 0.181, 0.56 + 0.031 * flip, 0.581 + 0.026 * flip, 0.847) +
        0.043 * ease(0.689, 0.907, v);
      const arc = 0.342 + 0.013 * flip - 0.214 * ease(0.41, 0.767, v);
      const edge = short ? chord : arc;
      const turn = ease(edge + 0.018, edge - 0.018, r);
      const d = short
        ? 0.041 + 0.247 * turn + 0.049 * lift(v, 0.51, 0.673, 0.75, 0.909)
        : 0.037 + 0.163 * turn;
      const weight = short ? lift(v, 0.17, 0.362, 0.761, 0.942) : lift(v, 0.331, 0.508, 0.811, 0.969);
      return mix(before, 154 * (1 - base - d), weight);
    }
    const ledge = 0.232 * lift(v, 0.43, 0.631, 0.749, 0.909);
    const stub = 0.13 * lift(v, 0.46, 0.566, 0.699, 0.981);
    const shade = wing
      ? -0.007 + 0.319 * ease(ledge + 0.018, ledge - 0.018, r)
      : low
        ? 0.085 + 0.214 * ease(0.12 + stub + 0.02, 0.12 + stub - 0.02, r)
        : 0.065 + 0.18 * lift(v, 0.322, 0.486, 0.55, 0.702);
    const weight = wing
      ? lift(v, 0.281, 0.448, 0.822, 0.997)
      : low
        ? lift(v, 0.22, 0.471, 0.873, 0.97)
        : lift(v, 0.139, 0.218, 0.541, 0.81);
    return mix(before, 154 * (1 - base - shade), weight);
  };
}

// The hazard is the magnitude of relative travel, not length in itself.
// These local envelopes are fitted to the study's relative-motion sweep.
// Leave independent shoulder and tail chains free, with gentler contact paint.
export function falloff(over, support) {
  if (over.startsWith("ribbon reprise")) return (v) => 0.922 - 0.218 * ease(0.405, 0.642, v);
  if (over.startsWith("inner turn") && support.startsWith("outer fall"))
    return (v) => 0.94 - 0.206 * ease(0.137, 0.336, v);
  if (over.startsWith("outer fall")) return (v) => 0.99 - 0.23 * ease(0.247, 0.417, v);
  if (over.startsWith("mantle")) return (v) => 0.94 - 0.34 * ease(0.299, 0.496, v);
  if (over.startsWith("spill")) return (v) => 0.971 - 0.198 * ease(0.295, 0.619, v);
  if (over.startsWith("silk curl") && support.startsWith("inner turn"))
    return (v) => 1 - 0.29 * ease(0.497, 0.723, v);
  if (over.startsWith("silk curl") && support.startsWith("temple curl"))
    return (v) => 1 - 0.534 * ease(0.397, 0.623, v);
}
