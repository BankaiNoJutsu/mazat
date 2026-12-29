// All study inputs are kept outside the editor catalog. The stock cuts
// supply physical fit / motion profiles for related lengths of hair.
export const round = process.env.MAZAT_HAIR_STUDY || "01";
if (!["01", "02", "03", "04", "05"].includes(round)) throw Error("Unknown hair study " + round);
export const salonStudy = round !== "01";
export const lockStudy = round === "03";
const library = round === "05" ? await import("./collection/list.mjs") : null;
export const labPath = salonStudy ? "exports/hair-lab-" + round : "exports/hair-lab";
export const wholeStudy = round === "04";
const earlierCatalog = lockStudy
  ? {
      curve: {
        title: "Curved Bob",
        base: "AllHair-240",
        source: "curve",
        pigment: "#2d373b",
        brows: "#432c43",
        muse: "Jane",
        plate: 1,
      },
      shag: {
        title: "Tousled Shag",
        base: "AllHair-254",
        source: "shag",
        pigment: "#173941",
        brows: "#283941",
        muse: "Lighter",
        plate: 1,
        male: true,
      },
      layers: {
        title: "Long Layers",
        base: "AllHair-246",
        source: "layers",
        pigment: "#c3c2ef",
        brows: "#786983",
        muse: "Vivian",
        plate: 1,
      },
      tails: {
        title: "High Pigtails",
        base: "AllHair-227",
        source: "tails",
        pigment: "#f6a5b2",
        brows: "#984464",
        muse: "Aria",
        plate: 1,
      },
    }
  : salonStudy
    ? {
        bob: {
          title: "Parted Bob",
          base: "AllHair-232",
          source: "bob",
          pigment: "#344675",
          brows: "#473f66",
          muse: "Belle",
          plate: 1,
        },
        fringe: {
          title: "Straight Fringe",
          base: "AllHair-222",
          source: "fringe",
          pigment: "#343b43",
          brows: "#41323d",
          muse: "Miyabi",
          plate: 0,
        },
        coronet: {
          title: "Braided Bun",
          base: "AllHair-a5e131cedde06917",
          source: "coronet",
          pigment: "#f7dfa3",
          brows: "#af8162",
          muse: "Evelyn",
          plate: 6,
        },
        sweep: {
          title: "Swept Fade",
          base: "AllHair-79e95dc780163479",
          source: "sweep",
          pigment: "#9599aa",
          brows: "#665970",
          muse: "Wise",
          plate: 1,
          male: true,
        },
      }
    : {
        waves: { title: "Loose Waves", base: "Ella", source: "waves" },
        pony: { title: "Low Pony", base: "AllHair-237", source: "pony" },
        braid: { title: "Braided Ponytail", base: "AllHair-237", source: "plaits" },
        bun: { title: "Coiled Bun", base: "AllHair-d8ef7bb1655122d1", source: "bun" },
        plaits: { title: "Loose Braids", base: "AllHair-238" },
      };
export const catalog = library?.catalog ?? (wholeStudy
  ? {
      hime: {
        title: "Hime Cut",
        base: "AllHair-233",
        source: "hime",
        pigment: "#37364a",
        brows: "#483547",
        muse: "Miyabi",
        plate: 1,
      },
      wolf: {
        title: "Wolf Cut",
        base: "Samira",
        source: "wolf",
        pigment: "#412e41",
        brows: "#4b3140",
        muse: "Ellen",
        plate: 1,
      },
      curtain: {
        title: "Curtain Part",
        base: "AllHair-curtains",
        source: "curtain",
        pigment: "#434365",
        brows: "#3a3244",
        muse: "Ratio",
        plate: 1,
        male: true,
      },
      side: {
        title: "Side Pony",
        base: "AllHair-218",
        source: "side",
        pigment: "#eead69",
        brows: "#9a5350",
        muse: "Yoimiya",
        plate: 1,
      },
    }
  : earlierCatalog);
export const accents = library?.accents ?? {
  hime: "Aqua",
  wolf: "Cool Red",
  curtain: "White",
  side: "Pink",
  curve: "Cool Red",
  shag: "Aqua",
  layers: "White",
  tails: "Aqua",
};
export const looks = {
  ...(salonStudy ? { studio: { name: "Studio", hair: "Cool Gray", saturation: 48 } } : {}),
  ...(lockStudy || wholeStudy || library ? { inlay: { name: "Accent", hair: "Cool Gray", saturation: 48 } } : {}),
  honey: { name: "Honey", hair: "Light Brown" },
  ink: { name: "Ink", hair: "Black" },
  pearl: { name: "Pearl", hair: "White" },
  dusk: { name: "Dusk", hair: "Dark Purple", tips: "Pink", reach: 0.5, saturation: 68 },
};
export const cuts = Object.keys(catalog).filter((key) => catalog[key].source);
export const controls = [
  ...new Set(cuts.flatMap((k) => (salonStudy ? [catalog[k].source] : [catalog[k].source, "pony"]))),
];
export const longCuts = new Set(["waves", "pony", "braid", "fringe", "layers", "tails", "hime", "side"]);
export const stem = (cut, lab, tone = "honey") => (lab ? "study-" : "stock-") + cut + "-" + tone;
