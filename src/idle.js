import { Quaternion } from "three";

export const breathing = "kawaii-idle-01";
export const relaxedIdle = "relaxed-idle";

const rest = new Quaternion();

// Keep the upper body, root sway and timing of Breathing. Relax the whole
// leg chain once, after interpolation, so the shoes follow the new stance.
export function relaxLeg(bone, rotation) {
  if (/(?:Leg|Foot|Toes)$/.test(bone)) rotation.slerp(rest, 0.67);
  return rotation;
}
