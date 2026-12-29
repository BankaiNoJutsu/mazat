// Keep the contour of high ties under a close cap. The standard radial
// projection fits a skull perfectly but folds every exposed return of a
// ponytail back into the lining. Re-seat each entire bundle below the rim,
// including its elastic and core. The swept hair on the head stays seated.
import { clamp, vec, ease } from "../salon/comb.mjs";
import { mesh } from "../finish/export.mjs";
import { stream } from "../../../src/fit.js";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";

const high = new Set(["side", "sides", "tails", "twintails", "shorttails", "warrior", "braidcrop", "twinbraids"]);
const single = new Set(["warrior", "sides", "braidcrop", "twinbraids"]);
const shells = new Set(["ach", "covered", "flight", "riot", "highcut", "maritime"]);
const hatBand = new Set(["cap", "fieldcap", "beanie", "watch", "patrol", "service"]);
function tail(p) {
  const { region, role } = p.ink;
  return region === "tail" || role === "tie" || role === "band" || role === "liner";
}
export function captureFor(key, p) {
  if (!high.has(key) || !(hatBand.has(p.hat) || shells.has(p.hat))) return;
  let original;
  function capture(data, frame) {
    if (frame.layer) return;
    original = { position: data.position.slice(), normal: data.normal.slice() };
  }
  function fit(rig, guide) {
    if (!original) return;
    const { scale, delta } = scalpFrame(rig);
    const attr = mesh(rig.doc).attributes;
    const pos = stream(rig, attr.POSITION),
      normal = stream(rig, attr.NORMAL);
    const center = single.has(key);
    const helmet = shells.has(p.hat);
    const headset = p.comms === "headset" || ["covered", "flight", "riot", "highcut"].includes(p.hat);
    const headgear = ["flight", "riot"].includes(p.hat)
      ? 1460
      : helmet
        ? 1480
        : p.hat === "cap" || p.hat === "fieldcap"
          ? 1569
          : 1551;
    const pieces = guide.parts.filter(tail);
    const v = vec();
    const point = (i) =>
      v
        .fromArray(original.position, i)
        .sub(offset)
        .multiplyScalar(1000 / scale);
    const offset = vec(...delta);
    let lo = Infinity,
      hi = -Infinity;
    for (const p of pieces)
      for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
        const y = point(i).y;
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    if (hi <= headgear) return;
    const rim = headgear + (helmet ? (center ? 5 : 12) : 0);
    const sy = clamp((rim - lo) / (hi - lo), 0.51, 1);
    const highKnot = key === "warrior";
    const side = helmet || headset;
    for (const p of pieces) {
      for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
        const { x, y, z } = point(i);
        const t = ease(hi - 269, hi - 34, y);
        // A central elastic has to land on the nape. Side ties swing back
        // to clear the ear seals without pinching the free lengths.
        // Keep the top elastic buried inside the swept nape, including
        // on shorter hair and deep ear protection.
        const gain = center ? 0 : side ? 0.291 : 0.127;
        const taper = center ? (helmet ? 0.237 : 0.149) : 0;
        const sx = 1 - gain * t;
        const sz = 1 - taper * t;
        const q = side && !center ? 15 : 0;
        pos[i] = delta[0] + 0.001 * scale * x * sx;
        const py = highKnot ? rim - (helmet ? 24 : 34) + (y - 1629) * sy + (z + 145) * 0.388 : rim + (y - hi) * sy;
        pos[i + 1] = delta[1] + 0.001 * scale * py;
        pos[i + 2] = delta[2] + 0.001 * scale * ((z + 31) * sz - 31 - q * t);
        const grad = clamp((y - hi + 269) / 235);
        const dt = (6 * grad * (1 - grad)) / 235;
        const dx = -x * gain * dt;
        const dz = -((z + 31) * taper + q) * dt;
        const n = v.fromArray(original.normal, i);
        n.x /= sx;
        const yz = highKnot ? 0.388 : 0;
        const det = sy * sz - dz * yz;
        const yNormal = n.y - dx * n.x;
        n.y = (sz * yNormal - n.z * dz) / det;
        n.z = (n.z * sy - yNormal * yz) / det;
        n.normalize().toArray(normal, i);
      }
    }
  }
  return { capture, fit };
}
