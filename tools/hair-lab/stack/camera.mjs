import { Matrix4, Vector3 } from "three";
import { model, readTakes } from "./travel.mjs";
import { timeline } from "./scenes.mjs";
import assert from "node:assert/strict";

export function shots(key) {
  const base = model(key);
  const poses = readTakes(key, base);
  const skin = base.doc.skins[base.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const head = skin.joints.findIndex((id) => base.doc.nodes[id].name === "J_Bip_C_Head");
  const at = key === "shag" ? [0, 1.664, -0.024] : [0, 1.422, -0.031];
  return timeline(key).flatMap((scene) => {
    const { clip, count, az, pitch, span, drop, back } = scene;
    const poseset = poses.find((q) => q.clip === clip).rows;
    assert.equal(poseset.length, count);
    return poseset.map(({ i, a }) => {
      // Follow translation during jumps, but hold a fixed angle and scale
      // so that the camera doesn't swing with the character's rotation.
      const p = new Vector3(...at).applyMatrix4(new Matrix4().fromArray(a[head]));
      const t = (i / count) * 2 * Math.PI;
      return {
        i,
        clip,
        scene,
        az: clip ? az : az - 26 * Math.sin(t),
        pitch: clip ? pitch : pitch + 3 * (1 - Math.cos(t)),
        centerX: p.x,
        focus: [p.y - drop, p.z - back, span],
        time: i / 30,
        step: i ? 1 / 30 : 0,
        file: "png",
      };
    });
  });
}
