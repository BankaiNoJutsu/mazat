import { bridge } from "./crown.js";
import { mantle } from "./mantle.js";
import { fall } from "./falls.js";
import { sides } from "./sides.js";
import { framing } from "./framing.js";
import { curtains } from "./curtains.js";
import { wisps } from "./wisps.js";
import { wings } from "./lift.js";
import { undercurl } from "./undercurl.js";
import { sidelocks } from "./sidelocks.js";
import { filaments } from "./filaments.js";
export function waves(h) {
  mantle(h);
  fall(h);
  sides(h);
  bridge(h);
  wings(h);
  undercurl(h);
  framing(h);
  curtains(h);
  wisps(h);
  sidelocks(h);
  filaments(h);
}
