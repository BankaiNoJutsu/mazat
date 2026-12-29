// One atlas and an aligned 8-bit region dye mask per cut. Draw twice,
// switching SVG fills and strokes from colour to region ID for the mask.
// Like bake-carriers, requires the optional @resvg/resvg-js art dependency.
import { createRequire } from "node:module";
import { encode } from "fast-png";
const { Resvg } = createRequire(import.meta.url)("../exports/shirt-tools/node_modules/@resvg/resvg-js");

const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const rect = (x, y, w, h, c, r = 0) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '" fill="@' +
  c +
  '"/>';
const fill = (d, c) => '<path d="' + d + '" fill="@' + c + '"/>';
const line = (d, c, w, dash = "none") =>
  '<path d="' +
  d +
  '" fill="none" stroke="@' +
  c +
  '" stroke-width="' +
  w +
  '" stroke-dasharray="' +
  dash +
  '"/>';
const disc = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="@' + c + '"/>';
const diamond = (x, y, rx, ry, c) =>
  fill(
    "M" + x + " " + (y - ry) + " l" + rx + " " + ry + " -" + rx + " " + ry + " -" + rx + " -" + ry + "Z",
    c,
  );
const band = (base = 4) =>
  rect(0, 0, 1000, 64, base) +
  rect(0, 0, 1000, 3, base + 1) +
  rect(0, 61, 1000, 4, base - 3) +
  repeat(2, (i) => {
    const y = i ? 56 : 8;
    return (
      line("M0 " + y + "H1000", base - 2, 2.5) + line("M0 " + (y - 1) + "H1000", base + 1, 1.75, "6 5")
    );
  });

function art(item, tile) {
  if (typeof item === "function") return item(tile);
  if (["Transit", "Switchback", "Orbit", "Velvet", "Meridian", "Bass"].includes(item))
    tile("stitched", 8, 56, 1000, 64, 4, band());
  if (item === "Transit") {
    tile(
      "bag",
      8,
      140,
      584,
      292,
      4,
      rect(0, 0, 584, 292, 4) +
        fill("M0 0H584V34H430L403 61H0ZM0 249H184L217 217H584V292H0Z", 3) +
        line("M-4 56H397L423 30H590M-4 244H181L215 211H590", 2, 4) +
        line("M-4 59H399L425 33H590M-4 247H183L217 214H590", 5, 2) +
        line("M-4 48H394L421 22H590M-4 255H186L221 221H590", 5, 2.25, "7 6") +
        fill("M0 81H434L457 59H584V219H218L182 254H0Z", 1) +
        fill("M0 77H434L457 55H584V213H215L179 248H0Z", 5) +
        fill("M0 82H434L457 60H584V213H215L179 248H0Z", 4) +
        line("M0 95H440L464 71H580", 2, 2) +
        line("M0 98H440L464 74H580", 5, 2, "8 6") +
        fill("M0 164H41L72 132H141L109 164H147L127 187H0Z", 12) +
        fill("M0 168H52L80 140H123L92 171H0Z", 14) +
        fill("M159 187H135L188 131H213ZM196 187H172L225 131H248Z", 11) +
        rect(382, 127, 141, 66, 1, 8) +
        rect(385, 130, 135, 60, 3, 6) +
        line("M392 138H512V182H392Z", 5, 2, "4 3") +
        fill(
          "M404 174V146H414L423 155L432 146H442V174H432V159L423 168L414 159V174Z M448 146H479V153L463 166H479V174H447V167L464 153H448Z",
          25,
        ) +
        rect(485, 146, 16, 28, 12, 2) +
        line("M249 242H510", 3, 4) +
        repeat(26, (i) => rect(251 + i * 7, 233, ((i * 11) % 4) + 1, 18, 6)),
    );
    tile(
      "zip",
      8,
      460,
      584,
      40,
      1,
      rect(0, 10, 584, 20, 2) +
        rect(0, 18, 584, 5, 0) +
        repeat(73, (i) => rect(i * 8, 12, 5, 7, 18, 1) + rect(4 + i * 8, 21, 5, 6, 19, 1)),
    );
  }
  if (item === "Lanyard") {
    // A woven race-pass strap and an enamel print. Every mark is drawn in
    // paths so the pass looks the same on machines without system fonts.
    tile(
      "lanyard",
      8,
      56,
      1000,
      46,
      4,
      rect(0, 0, 1000, 46, 4) +
        rect(0, 0, 1000, 4, 2) +
        rect(0, 42, 1000, 4, 2) +
        rect(0, 5, 1000, 2, 5) +
        rect(0, 39, 1000, 2, 5) +
        repeat(5, (i) => {
          const x = i * 200;
          return (
            fill(
              "M" + (x + 12) + " 34l10 -23h9l3 11 10 -11h10l-10 23h-8l5 -12 -11 11 -3 -11 -6 12Z",
              12,
            ) +
            line("M" + (x + 60) + " 17h69m-73 8h46", 2, 4) +
            repeat(3, (k) =>
              fill("M" + (x + 137 + 16 * k) + " 11l9 12 -9 12h9l9 -12 -9 -12Z", k === 2 ? 13 : 9),
            )
          );
        }),
    );
    tile(
      "card",
      8,
      132,
      580,
      358,
      25,
      rect(0, 0, 580, 358, 25) +
        fill("M0 0H580V81H322L291 112H0Z M0 299H278L307 330H580V358H0Z", 3) +
        fill("M0 0H235L149 86H0Z M580 112H549L504 157V261H454L390 325H580Z", 12) +
        fill("M0 194L86 110H0ZM435 98H544L514 128H406Z", 21) +
        fill(
          "M34 73L56 20H71L75 46L98 20H114L93 73H76L87 47L68 70L63 46L52 73Z M128 20H184L179 34L140 59H172L166 73H110L115 59L155 34H122Z",
          25,
        ) +
        line("M212 47H360", 6, 4, "8 5") +
        repeat(4, (i) => fill("M" + (404 + i * 32) + " 20h19l-21 42h-19Z", i === 3 ? 25 : 12)) +
        rect(24, 106, 202, 182, 1, 12) +
        rect(31, 113, 188, 168, 4, 8) +
        disc(125, 195, 78, 12) +
        fill("M56 192L52 127L99 160Q124 151 148 160L194 127L189 194Q212 252 125 262Q39 252 56 192Z", 2) +
        fill("M67 179L63 151L92 170Z M160 170L184 151L182 179Z", 13) +
        fill("M70 196Q93 194 109 218Q89 223 70 196ZM178 196Q155 194 139 218Q159 223 178 196Z", 25) +
        diamond(124, 184, 10, 17, 12) +
        diamond(124, 231, 6, 4, 25) +
        line("M258 128H481M258 153H382M258 216H378", 3, 13) +
        line("M258 180H410M258 238H445", 20, 6) +
        rect(253, 251, 241, 68, 25, 6) +
        repeat(42, (i) => rect(261 + 5.3 * i, 261, ((i * 17) % 4) + 1, 46, 2)) +
        repeat(3, (i) => rect(35 + i * 67, 319, 55, 8, 12, 1)) +
        disc(529, 280, 32, 3) +
        disc(529, 280, 25, 12) +
        diamond(529, 280, 20, 20, 25),
    );
  }
  if (item === "Token") {
    // Lettered woven pull. Paths keep the print independent of installed fonts.
    tile(
      "tab",
      8,
      56,
      182,
      804,
      4,
      rect(0, 0, 182, 804, 4) +
        rect(0, 0, 182, 16, 1) +
        rect(0, 787, 182, 18, 1) +
        line("M7 18V786M175 18V786", 1, 6) +
        line("M10 18V786M172 18V786", 6, 3, "12 7") +
        line("M18 18V786M164 18V786", 12, 4) +
        fill(
          "M30 287V153H61L91 183L121 153H152V287H120V206L91 236L62 206V287Z M30 317H152V344L71 418H152V448H30V418L111 346H30Z M30 470H152V499H107V602H75V499H30Z",
          25,
        ) +
        rect(31, 616, 121, 22, 12) +
        repeat(3, (i) => fill("M30 " + (716 - i * 30) + "l61 30 61 -30v22l-61 30 -61 -30Z", 12)),
    );
  }
  if (item === "Meridian") {
    tile(
      "fold",
      8,
      140,
      1000,
      116,
      4,
      rect(0, 0, 1000, 116, 4) +
        fill("M0 10C200 10 313 106 574 63S821 52 1000 10V0H0Z", 3) +
        fill(
          "M0 15C206 15 313 114 578 68S820 57 1000 15V22C821 63 695 60 583 76C324 121 204 22 0 22Z",
          5,
        ) +
        fill("M0 104C200 82 380 102 460 91C591 67 870 114 1000 104V116H0Z", 2) +
        rect(0, 5, 1000, 4, 20) +
        rect(0, 106, 1000, 6, 19),
    );
    tile(
      "flag",
      8,
      280,
      348,
      730,
      4,
      rect(0, 0, 348, 730, 4) +
        fill("M0 0H348V191L319 170L258 251L194 321L132 298L36 198L0 289Z", 3) +
        fill("M0 393L174 278L348 393V730H0Z", 3) +
        fill("M0 571L174 419L348 571V730H0Z", 2) +
        repeat(2, (i) => {
          const x = i ? 330 : 18;
          return rect(x - 11, 0, 22, 730, 1) + rect(x - 5, 0, 10, 730, 20) + rect(x - 4, 0, 3, 730, 22);
        }) +
        line("M24 214L130 331L174 374L324 214M25 680L174 711L322 680V716H25Z", 20, 7) +
        line("M54 0V224L174 334L294 224V0M58 690V568L174 469L288 568V690", 19, 4) +
        repeat(5, (i) => diamond(174, 75 + 44 * i, 8 + i, 14, 21)) +
        diamond(174, 477, 96, 175, 20) +
        diamond(174, 477, 83, 153, 2) +
        diamond(174, 477, 129, 28, 21) +
        diamond(174, 477, 21, 130, 21) +
        diamond(174, 477, 46, 65, 19) +
        diamond(174, 477, 33, 50, 12) +
        diamond(174, 467, 20, 30, 14) +
        line("M80 418L174 504L268 418M80 536L174 450L268 536", 21, 6) +
        diamond(174, 477, 11, 20, 25),
    );
    tile(
      "lining",
      398,
      280,
      220,
      730,
      9,
      rect(0, 0, 220, 730, 10) +
        rect(12, 0, 196, 730, 12) +
        line("M21 0V676L110 706L199 676V0M22 390L110 500L198 390", 21, 8) +
        line("M26 361L110 457L194 361", 9, 5) +
        diamond(110, 580, 54, 92, 20) +
        diamond(110, 580, 42, 73, 10) +
        diamond(110, 580, 22, 52, 21),
    );
  }
  if (item === "Bass") {
    tile(
      "speaker",
      8,
      140,
      320,
      320,
      4,
      disc(160, 160, 159, 2) +
        disc(160, 160, 150, 4) +
        disc(160, 160, 142, 2) +
        disc(160, 160, 135, 4) +
        repeat(3, (i) => rect(147 + 15 * i, 20, 8, 22, 12, 2)) +
        repeat(7, (i) => line("M" + (91 + 22 * i) + " 254v16", 2, 9)) +
        fill("M79 201L121 97H151L163 151L207 97H243L202 201H168L189 149L147 198L134 148L112 201Z", 12) +
        fill("M84 191L121 97H151L154 111H129L95 191Z M168 145L207 97H243L241 108H213Z", 14),
    );
  }
}

export function atlas(item, palette) {
  // Three ramps of eight tones, then independent ink and enamel glints.
  const colors = palette.flatMap((hex, i) => {
    const rgb = hex
      .slice(1)
      .match(/../g)
      .map((c) => parseInt(c, 16));
    return [0.31, 0.53, 0.7, 0.85, 1, 1.18, 1.44, 1.8].map((light, k) => {
      const col = rgb.map((c) => Math.min(255, Math.round(c * light + (k === 7 ? 14 : 0))));
      return ["rgb(" + col.join(",") + ")", i + 1];
    });
  });
  colors.push(["#151320", 0], ["#fff5d6", 0]);
  const cells = new Map();
  let svg = "",
    width = 1024,
    height = 64;
  function tile(name, x, y, w, h, c, fill = "") {
    cells.set(name, [x, y, w, h]);
    height = Math.max(height, 2 ** Math.ceil(Math.log2(y + h + 6)));
    svg +=
      '<g transform="translate(' + x + " " + y + ')">' + rect(-5, -5, w + 10, h + 10, c) + fill + "</g>";
  }
  for (const [i] of colors.entries()) tile(i, 8 + i * 39, 8, 27, 27, i);
  art(item, tile);
  function render(zones) {
    const resolved = svg.replace(/@(\d+)/g, (_, i) =>
      zones ? ["#000", "#f00", "#0f0", "#00f"][colors[i][1]] : colors[i][0],
    );
    const src =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '">' +
      resolved +
      "</svg>";
    const pixels = new Resvg(src, { font: { loadSystemFonts: false } }).render().pixels;
    const channels = zones ? 1 : 3;
    const data = new Uint8Array(width * height * channels);
    for (let i = 0; i < width * height; i++) {
      const r = pixels[4 * i],
        g = pixels[4 * i + 1],
        b = pixels[4 * i + 2];
      if (zones) data[i] = r + g + b < 100 ? 0 : r > g && r > b ? 1 : g > b ? 2 : 3;
      else {
        data[3 * i] = r;
        data[3 * i + 1] = g;
        data[3 * i + 2] = b;
      }
    }
    return encode({ width, height, channels, data });
  }
  return {
    rgb: render(false),
    mask: render(true),
    at(c, u, v) {
      const [x, y, w, h] = cells.get(c);
      if (typeof c === "number") u = v = 0.5;
      return [(x + u * w) / width, (y + (1 - v) * h) / height];
    },
  };
}
