import { bobs } from "./bobs.js";
import { plaits } from "./plaits.js";
import { angles } from "./angles.js";
import { bunches } from "./bunches.js";
import { waves } from "./waves.js";
import { last } from "./remainder.js";
export const sets = { ...last, ...bobs, ...plaits, ...angles, ...bunches, ...waves };
