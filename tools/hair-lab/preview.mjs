// A contact sheet for an initial look in a chat or on a phone.
import { chromium } from "playwright-core";
import { folder } from "./render.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { round, lockStudy, salonStudy, catalog, cuts, stem } from "./cases.mjs";
const dest = resolve(folder, "overview.jpg");
const browser = await chromium.launch({ channel: process.env.MAZAT_BROWSER || "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 840, height: 1600 } });
  await p.goto(pathToFileURL(resolve(folder, "gallery", "index.html")).href);
  const angles = lockStudy
    ? [59, 25, 47, 25]
    : salonStudy
      ? cuts.map((k) => (k === "fringe" ? 60 : 59 + catalog[k].plate))
      : [2, 17, 9, 15];
  const pairs = cuts.map((key, i) => {
    const source = catalog[key].source;
    const cell = (k, study) =>
      '<div class="shot"><img src="shots/' +
      stem(k, study, lockStudy ? "inlay" : salonStudy ? "studio" : "honey") +
      "-" +
      angles[i] +
      '.webp" alt=""><span>' +
      catalog[k].title +
      "</span></div>";
    return cell(source, false) + cell(key, true);
  });
  await p.evaluate((html) => {
    document.body.innerHTML =
      '<div id="proof"><div class="brand"><img width="42" height="42" src="fawn.svg" alt=""><b>Mazat</b><span>Hair lab</span></div><div class="grid"><div class="label">Current</div><div class="label new">Experiment</div>' +
      html +
      "</div></div>";
  }, pairs.join(""));
  if (salonStudy)
    await p.locator("#proof .brand span").evaluate((el, r) => (el.textContent = "Hair lab " + r), round);
  await p.addStyleTag({
    content: `
    #proof{width:840px;padding:22px 24px 24px;background:#15151a}
    #proof .brand{gap:14px}#proof .brand b{font-size:35px}#proof .brand span{font-size:29px}
    .grid{margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .shot{height:454px;border-radius:15px;overflow:hidden;background:#24242c}
    .shot img{width:100%;height:407px;display:block;object-fit:cover;object-position:50% 26%}
    .shot span{display:block;padding:9px 16px;color:#f5f4f4;font-size:22px;font-weight:560;letter-spacing:-.6px}.shot:nth-child(even) span{color:var(--gold)}
    .label{font-size:23px;font-weight:580;color:#c5c2cb;border-top:1px solid #44434d;padding-top:14px;letter-spacing:-.5px}
    .new{color:var(--gold);border-color:#c89865}
  `,
  });
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await p.locator("#proof").screenshot({ path: dest, type: "jpeg", quality: 94 });
  console.log("Overview ready at", dest);
} finally {
  await browser.close();
}
