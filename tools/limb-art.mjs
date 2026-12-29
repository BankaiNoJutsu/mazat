// Optional authoring dependency shared with tools/bake-field-kit.mjs:
// npm install --prefix exports/shirt-tools --no-save --package-lock=false @resvg/resvg-js@2.6.2
import { createRequire } from "node:module";
import { encode } from "fast-png";

const { Resvg } = createRequire(new URL("../exports/shirt-tools/bake.cjs", import.meta.url))("@resvg/resvg-js");
const tones = [0.29, 0.46, 0.62, 0.82, 1, 1.13, 1.36, 1.86];
const width = 1024;

const stamp = (score) => {
  const k = Math.floor(score / 8), value = Math.round(128 * tones[score % 8]);
  return "rgb(" + [0, 1, 2].map((c) => c === k ? value : 0).join(",") + ")";
};
// The right strip has 8 steps of a colour for each of the 3 dye zones.
// Hardware can sample swatches alongside the illustrated fabric islands.
export function paint(value) {
  if (Array.isArray(value)) return value.map((x) => x / 320);
  if (value == null || value < 0 || value >= 24) throw Error("Missing accessory colour " + value);
  return [308 / 320, (value + 0.5) / 24];
}
export function atlas(kind, palette) {
  const size = kind === "regent" ? 256 : width;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
    '" viewBox="0 0 320 320" stroke-linejoin="round" stroke-linecap="round">';
  const rect = (x, y, w, h, c, r = 0) => {
    svg += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + stamp(c) + '"/>';
  };
  const dot = (x, y, r, c) => {
    svg += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + stamp(c) + '"/>';
  };
  const fill = (d, c) => { svg += '<path d="' + d + '" fill="' + stamp(c) + '"/>'; };
  const line = (d, c, w = 1, dash) => {
    svg += '<path d="' + d + '" stroke="' + stamp(c) + '" stroke-width="' + w +
      '" fill="none"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  };
  const seam = (d, c = 0) => {
    line(d, c + 1, 1.55);
    line(d, c + 5, 0.65, "2.7 1.75");
  };
  const star = (x, y, r, c) => {
    const s = r * 0.28;
    fill("M" + x + " " + (y - r) + " q" + s + " " + (r - s) + " " + r + " " + r +
      " q" + (s - r) + " " + s + " -" + r + " " + r +
      " q-" + s + " " + (s - r) + " -" + r + " -" + r +
      " q" + (r - s) + " -" + s + " " + r + " -" + r, c);
  };
  const group = (transform, fn) => {
    svg += '<g transform="' + transform + '">';
    fn();
    svg += "</g>";
  };
  rect(0, 0, 320, 320, 4);
  const tools = { rect, dot, fill, line, seam, star, group };
  const art = { velocity, tempo, orbit, kite, beacon, regent, relay, drop, aster, pulse, aegis };
  art[kind](tools);
  for (let i = 0; i < 24; i++) rect(296, i * 320 / 24, 24, 320 / 24 + 0.1, i);
  const image = new Resvg(svg + "</svg>").render().pixels;
  const rgb = new Uint8Array(size * size * 3);
  const id = new Uint8Array(size * size);
  const colors = palette.map((s) => s.slice(1).match(/../g).map((x) => parseInt(x, 16)));
  for (let i = 0; i < id.length; i++) {
    const j = 4 * i, p = i * 3;
    let k = image[j] >= image[j + 1] ? 0 : 1;
    if (image[j + 2] > image[j + k]) k = 2;
    id[i] = k + 1;
    const factor = (image[j] + image[j + 1] + image[j + 2]) / 128;
    for (let n = 0; n < 3; n++)
      rgb[p + n] = Math.min(255, Math.round(colors[k][n] * factor));
  }
  const dims = { width: size, height: size };
  return {
    map: encode({ ...dims, channels: 3, data: rgb }),
    regions: encode({ ...dims, channels: 1, data: id }),
  };
}

// The outside of a sleeve is at x=148. Its back seam is at x=8 / 288.
function velocity({ rect, fill, line, seam, dot, group }) {
  rect(0, 0, 295, 320, 3);
  fill("M53 0H217 Q211 76 233 148 L211 249 195 320H75L100 219 72 95Z", 4);
  fill("M33 0H158 Q154 65 124 120 Q100 162 95 238 L89 320H46L77 184 50 88Z", 12);
  fill("M154 0H224L221 39 174 68 151 81 123 124 Q156 46 154 0Z", 11);
  fill("M60 14 71 17 107 90 122 102 105 114 88 112 64 78Z", 4);
  fill("M96 317 Q111 194 132 153 T198 96 L175 129 Q119 156 122 259L107 317Z", 12);
  fill("M111 294 Q137 210 163 180 L144 214 137 280 120 294Z", 12);
  fill("M170 298 185 247 220 192 198 293Z", 3);
  line("M86 321 Q93 130 146 104 L228 48", 0, 6);
  line("M86 321 Q93 130 146 104 L228 48", 20, 3.2);
  line("M91 315 Q99 137 147 109 L227 53", 2, 0.9);
  seam("M52 0 69 93 100 176 76 260 68 320");
  seam("M237 0 216 98 232 157 204 234 193 320");
  for (const y of [15, 286]) {
    rect(0, y - 9, 296, 27, 3);
    rect(0, y + 3, 296, 3.3, 12);
    rect(0, y + 7.5, 296, 1.3, 20);
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) dot(235 + i * 5.4 + (j % 2) * 2.7, 123 + j * 4.5, 0.95, 1);
  group("translate(164 60) rotate(-11)", () => {
    // A broken wing, repeated in the shin shield and the thigh strap.
    fill("M-25 -9H22L0 2H-15Z", 4);
    fill("M-9 6H12L-3 14Z", 4);
    fill("M-17 -7H21L-2 1H-11Z", 20);
    fill("M-6 4H11L0 11Z", 20);
  });
  for (let k = 0; k < 3; k++)
    group("translate(" + (151 + 13 * k) + " 250)", () => fill("M0 0H7L18 -18H11Z", k === 2 ? 12 : 20));
}

function tempo({ rect, line, fill, seam }) {
  // Each illustrated line follows the edge of a turn of tape. A small
  // band of contrast at the edge replaces repeating crosshatch.
  for (const y of [9, 79, 130, 181, 211]) {
    const d = "M0 " + y + "H296";
    line(d, 3, 5.5);
    line(d, 5, 2.3);
  }
  rect(0, 224, 296, 96, 12);
  rect(0, 241, 296, 6, 20);
  seam("M0 232H296 M0 299H296", 8);
  fill("M116 256H162L156 267H110Z M136 272H179L173 283H130Z", 20);
  fill("M105 258H110L104 267H99Z M183 273H190L183 283H177Z", 4);
}
function orbit({ dot, line, rect, fill, group }) {
  // Graduated chapter ring and recessed subdials, no mirrored text.
  dot(148, 147, 139, 0);
  dot(148, 147, 133, 3);
  dot(148, 147, 117, 2);
  dot(148, 147, 112, 3);
  fill("M36 137 A112 112 0 0 1 248 97 L58 213A108 108 0 0 1 36 137", 4);
  for (let i = 0; i < 60; i++) {
    group("translate(148 147) rotate(" + (6 * i) + ")", () => {
      if (i % 5) rect(-1, -130, 2, 8, 11);
      else {
        rect(-4, -130, 8, 26, i % 15 ? 13 : 20, 1.5);
        rect(-2, -127, 4, 19, i % 15 ? 10 : 22);
      }
    });
  }
  for (const [x, y, a] of [[93, 157, -55], [203, 157, 24], [148, 212, 110]]) {
    dot(x, y, 29, 10);
    dot(x, y, 27, 1);
    dot(x, y, 23, 3);
    for (let k = 0; k < 12; k++)
      group("translate(" + x + " " + y + ") rotate(" + k * 30 + ")", () => rect(-1, -25, 2, 5, 12));
    group("translate(" + x + " " + y + ") rotate(" + a + ")", () => rect(-1.8, -20, 3.6, 24, 20, 1.75));
    dot(x, y, 3, 12);
  }
  fill("M126 75H168L147 88Z M138 92H156L147 98Z", 20);
  line("M148 147L91 105 M148 147L220 96", 0, 13);
  line("M148 147L91 105 M148 147L220 96", 13, 9);
  line("M148 147L110 119 M148 147L207 105", 21, 3);
  line("M133 114L195 254", 20, 3);
  dot(148, 147, 9, 13);
  dot(148, 147, 5, 3);
  dot(148, 147, 2, 20);
}
function kite({ rect, fill, line, group, star, dot }) {
  rect(0, 0, 296, 320, 12);
  fill("M0 0H73L62 135Q78 206 32 259H0Z M296 0H224L230 146Q195 223 273 285H296Z", 11);
  fill("M40 14H262 Q194 67 181 126 L148 215 115 126 Q101 67 40 14Z", 4);
  fill("M63 17H242 Q183 74 172 113 L148 176 124 113 Q115 78 63 17Z", 3);
  line("M51 14 Q107 59 121 126L148 201 175 126Q192 59 245 14", 20, 2.4);
  fill("M0 0H296V27L209 38 148 72 82 38 0 27Z", 4);
  line("M0 23L82 34 148 66 209 34 296 23", 20, 3);
  star(148, 110, 19, 20);
  star(148, 110, 8, 12);
  for (const d of [-1, 1])
    group("translate(148 113) scale(" + d * 0.8 + " 1)", () => {
      fill("M4 34C47 20 51 -6 54 -46Q43 -11 10 8Q29 8 39 -3Q25 20 4 34Z", 20);
      fill("M34 -20Q40 -38 44 -46Q28 -38 24 -24Z", 20);
      line("M1 118Q74 74 80 26Q102 51 109 84", 18, 1.4);
      star(81, 27, 10, 20);
      star(101, 12, 4, 20);
    });
  fill("M0 247 L43 225 79 263 107 236 148 262 189 236 217 263 253 225 296 247V330H0Z", 4);
  for (let i = 0; i < 7; i++) {
    const x = 8 + i * 40;
    group("translate(" + x + " 270)", () => {
      fill("M0 -5 18 9 0 18 -18 9Z", 20);
      fill("M0 1 11 9 0 14 -11 9Z", 4);
      dot(0, 8, 2, 12);
    });
  }
  rect(0, 294, 296, 2, 20);
  rect(0, 299, 296, 6, 20);
}
function regent({ rect, line }) {
  rect(0, 0, 295, 320, 10);
  for (let x = 3; x < 295; x += 14)
    line("M" + x + " 50l10 80 -10 80 -10 -80Z", 12, 1);
}
function beacon({ rect, fill, seam, dot, line }) {
  rect(0, 0, 295, 145, 3);
  rect(0, 15, 295, 10, 12);
  rect(0, 28, 295, 2.5, 20);
  rect(0, 117, 295, 12, 12);
  seam("M0 36H296 M0 110H296");
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 7; i++) dot(221 + i * 4.7 + 2.35 * (j % 2), 59 + j * 10, 1.1, 1);
  rect(0, 152, 296, 168, 2);
  rect(15, 162, 264, 141, 4, 16);
  rect(22, 170, 249, 125, 3, 12);
  fill("M34 232L77 180H105L61 232 105 284H77Z M84 232L127 180H155L111 232 155 284H127Z", 12);
  fill("M130 232L173 180H197L154 232 197 284H173Z", 20);
  line("M206 255H255 M211 264H250", 19, 3);
  for (let j = 0; j < 4; j++) rect(212 + 11 * j, 193, 6, 45, j > 0 ? 12 : 2);
}
function relay({ rect, seam, line, dot }) {
  rect(0, 0, 296, 320, 4);
  seam("M0 22H296 M0 132H296 M0 180H296 M0 287H296");
  rect(0, 29, 296, 11, 12);
  rect(0, 268, 296, 13, 12);
  for (const y of [85, 222])
    for (let i = 0; i < 16; i++) {
      const x = 25 + 16 * i;
      dot(x, y, 3, 1);
      line("M" + x + " " + (y - 7) + "v14", 17, 2);
    }
}
function drop({ rect, fill, line, seam, dot }) {
  rect(0, 0, 296, 320, 4);
  fill("M0 0H295V34H0Z M0 70H295V144H0Z", 11);
  seam("M0 9H296 M0 57H296 M0 90H296 M0 129H296", 8);
  // Folded flap, reinforcement panel and woven pull tab.
  rect(0, 157, 296, 163, 3);
  fill("M2 149H290V294H229L210 307H78L58 294H2Z", 4);
  fill("M2 171H290L263 187H29Z M16 292L55 263V292Z M277 292L238 263V292Z", 3);
  seam("M26 195V273H63L80 288H208L226 273H264V195");
  fill("M33 248L64 202H80L49 248Z M59 248L90 202H104L73 248Z", 20);
  line("M117 236H239", 8, 6);
  line("M117 234H239", 12, 2);
  for (let i = 0; i < 5; i++) rect(192 + 10 * i, 205, 5, 16, i > 2 ? 2 : 20);
  dot(154, 215, 7, 3);
}
function aster({ fill, line, rect, star, group }) {
  rect(0, 0, 295, 320, 4);
  for (let x = 8; x < 290; x += 20) {
    group("translate(" + x + " 0)", () => {
      fill("M-11 35Q0 84 11 35V0H-11Z M-11 260Q0 210 11 260V300H-11Z", 12);
      fill("M-9 142Q-2 130 0 83Q2 130 9 142Q2 153 0 197Q-2 153 -9 142Z", 10);
      line("M-5 156 0 209 5 156", 20, 0.85);
      star(0, 143, 4.5, 21);
    });
  }
  rect(0, 68, 296, 4, 20);
  rect(0, 222, 296, 4, 20);
}
function pulse({ rect, seam, line, fill, group }) {
  rect(0, 0, 296, 320, 12);
  fill("M0 0 108 0 64 127 138 320H0Z M295 0 186 0 221 127 160 320H295Z", 4);
  fill("M31 0H91L47 116 107 221 18 126Z M268 0H205L241 114 188 221 277 126Z", 20);
  line("M115 0 72 128 144 304 M178 0 212 129 152 304", 11, 3.4);
  fill("M101 75H195L148 110Z M124 113H172L148 131Z", 4);
  fill("M122 78H174L148 91Z", 20);
  for (const k of [-1, 1]) group("translate(148 145) scale(" + k + " 1)", () => {
    line("M24 0 12 31M35 0 23 31M46 0 34 31", 4, 5);
  });
  rect(0, 300, 296, 20, 4);
  seam("M5 306H290");
}
function aegis({ line, fill, rect, dot }) {
  rect(0, 0, 296, 320, 4);
  fill("M0 0H82L65 131 150 279 233 131 216 0H296V320H0Z", 3);
  fill("M4 0H36L43 101 94 210 20 143Z M292 0H257L253 101 202 210 276 143Z", 12);
  line("M68 0 64 123 142 257 M228 0 232 123 154 257", 1, 5);
  line("M66 0 62 123 140 257 M230 0 234 123 156 257", 5, 2);
  fill("M82 51L148 82 214 51 148 178Z", 1);
  fill("M96 65L148 91 200 65 148 162Z", 12);
  fill("M106 77L148 101 190 77 148 145Z", 3);
  fill("M127 104L148 115 169 104 148 138Z", 20);
  for (let i = 0; i < 3; i++)
    line("M" + (20 + 5 * i) + " 174l22 26 M" + (276 - 5 * i) + " 174l-22 26", 20, 2);
  for (const x of [72, 224]) dot(x, 32, 4, 1);
}
