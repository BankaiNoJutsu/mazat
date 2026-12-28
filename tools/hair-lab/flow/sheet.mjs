// Phone proof using the same key frames shown in the player.
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import assert from "node:assert/strict";
assert.ok(lockStudy);
const root = resolve(folder, "flow", "review");
const browser = await chromium.launch({ channel: process.env.MAZAT_BROWSER || "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 830 } });
  await p.goto(pathToFileURL(resolve(root, "index.html")).href);
  await p.evaluate(async () => {
    document.documentElement.innerHTML = `<head><style>
   @font-face{font-family:Inter;src:url(inter.woff2)}
   *{box-sizing:border-box}
   body{background:#141419;color:white;margin:0;padding:21px 20px 20px;font:600 30px Inter, system-ui;letter-spacing:-.02em}
   header,section{display:flex;gap:16px;align-items:center}
   header{padding:6px 0 24px;font-size:42px;letter-spacing:-.045em}
   header img{width:52px}
   header span{font-size:30px;font-weight:500;color:#c1bdcc;margin-left:auto;letter-spacing:-.03em}
   section{font-size:31px;color:#ffce96;margin:0 0 15px}
   section span{width:50%;text-align:center}
   section span:first-of-type{color:#dcd9e4}
   figure{margin:0;border-radius:20px;overflow:hidden;position:relative}
   figure+figure{margin-top:16px}
   figure img{display:block;width:100%}
   figure::after{content:"";position:absolute;top:0;bottom:0;left:calc(50% - 4px);width:8px;background:#141419}
   </style></head>
   <body><header><img src="fawn.svg" alt="">Hair in motion<span>Mazat</span></header>
   <section><span>Lab 05</span><span>Flow</span></section>
   <figure><img src="tails-back.jpg" alt="High Pigtails, rear"></figure>
   <figure><img src="tails-join.jpg" alt="High Pigtails, return strand"></figure>
   <figure><img src="layers-side.jpg" alt="Long Layers, profile"></figure></body>`;
    await Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]);
  });
  await p.screenshot({ path: resolve(folder, "flow.jpg"), quality: 95, fullPage: true });
} finally {
  await browser.close();
}
