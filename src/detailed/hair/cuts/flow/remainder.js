import { shags } from "./shag.js";
import { wolves } from "./wolf.js";
import { coils } from "./coils.js";
import { fades } from "./barber.js";
import { crests } from "./crest.js";
import { press } from "./press.js";
import { pixies } from "./pixies.js";
import { roundCuts } from "./rounds.js";
import { ribbons } from "./ribbons.js";
import { loops } from "./loops.js";
export const last = {
  ...loops,
  ...ribbons,
  ...roundCuts,
  ...pixies,
  ...press,
  ...crests,
  ...fades,
  ...coils,
  ...wolves,
  ...shags,
};
