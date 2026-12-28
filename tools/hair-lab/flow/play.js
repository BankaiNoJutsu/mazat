// Hold-out clips from the editor library, on the same normalized
// humanoid tracks as playback.js. The binaries never enter the site.
import { Quaternion } from "three";
export async function exercise({ vrm, rest }, id) {
  vrm.humanoid.resetNormalizedPose();
  vrm.expressionManager?.resetValues();
  const path = "/public/library/motion/";
  const rows = await (await fetch(path + "index.json")).json();
  const entry = rows.find((r) => r.id === id);
  if (!entry?.duration) throw Error("Unknown moving clip " + id);
  const { duration, offset, frames, bones } = entry;
  const binary = await fetch(path + entry.id + ".bin");
  if (!binary.ok) throw new Error("Missing motion " + id);
  const data = new Float32Array(await binary.arrayBuffer());
  const track = bones.map((k) => vrm.humanoid.getNormalizedBoneNode(k));
  const stride = (track.length + Number(offset)) * 4;
  if (stride * frames !== data.length || bones[0] !== "hips") throw Error("Unexpected motion channels " + id);
  const q = new Quaternion();
  const sample = (t, dt) => {
    const f = ((t % duration) / duration) * (frames - 1),
      u = f % 1;
    const a = Math.floor(f) * stride,
      b = Math.min(data.length - stride, a + stride);
    for (const [j, node] of track.entries())
      if (node) node.quaternion.fromArray(data, a + j * 4).slerp(q.fromArray(data, b + j * 4), u);
    if (offset) {
      const k = track.length * 4 + 1;
      track[0].position.y = rest.y + data[a + k] * (1 - u) + data[b + k] * u;
    }
    if (!dt) {
      vrm.humanoid.update();
      vrm.scene.updateMatrixWorld(true);
      vrm.springBoneManager.reset();
    }
    vrm.update(dt);
  };
  return (i) => {
    if (!i) sample(0, 0);
    else {
      sample((i - 0.5) / 30, 1 / 60);
      sample(i / 30, 1 / 60);
    }
  };
}
