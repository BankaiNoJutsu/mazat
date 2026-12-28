// All study inputs are kept outside the editor catalog. The stock cuts
// supply physical fit / motion profiles for related lengths of hair.
export const catalog = {
  waves: { title: "Loose Waves", base: "Ella", source: "waves" },
  pony: { title: "Low Pony", base: "AllHair-237", source: "pony" },
  braid: { title: "Braided Ponytail", base: "AllHair-237", source: "plaits" },
  bun: { title: "Coiled Bun", base: "AllHair-d8ef7bb1655122d1", source: "bun" },
  plaits: { title: "Loose Braids", base: "AllHair-238" },
};
export const looks = {
  honey: { name: "Honey", hair: "Light Brown" },
  ink: { name: "Ink", hair: "Black" },
  pearl: { name: "Pearl", hair: "White" },
  dusk: { name: "Dusk", hair: "Dark Purple", tips: "Pink", reach: 0.5, saturation: 68 },
};
export const cuts = Object.keys(catalog).filter((key) => catalog[key].source);
export const controls = [...new Set(cuts.flatMap((k) => [catalog[k].source, "pony"]))];
export const stem = (cut, lab, tone = "honey") => (lab ? "study-" : "stock-") + cut + "-" + tone;
