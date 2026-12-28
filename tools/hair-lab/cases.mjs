// All study inputs are kept outside the editor catalog. The stock cuts
// supply physical fit / motion profiles for related lengths of hair.
export const roundTwo = process.env.MAZAT_HAIR_STUDY === "02";
export const labPath = roundTwo ? "exports/hair-lab-02" : "exports/hair-lab";
export const catalog = roundTwo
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
export const looks = {
  ...(roundTwo ? { studio: { name: "Studio", hair: "Cool Gray", saturation: 48 } } : {}),
  honey: { name: "Honey", hair: "Light Brown" },
  ink: { name: "Ink", hair: "Black" },
  pearl: { name: "Pearl", hair: "White" },
  dusk: { name: "Dusk", hair: "Dark Purple", tips: "Pink", reach: 0.5, saturation: 68 },
};
export const cuts = Object.keys(catalog).filter((key) => catalog[key].source);
export const controls = [
  ...new Set(cuts.flatMap((k) => (roundTwo ? [catalog[k].source] : [catalog[k].source, "pony"]))),
];
export const longCuts = new Set(["waves", "pony", "braid", "fringe"]);
export const stem = (cut, lab, tone = "honey") => (lab ? "study-" : "stock-") + cut + "-" + tone;
