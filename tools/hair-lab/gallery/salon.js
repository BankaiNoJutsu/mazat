// Optional multi-angle studies. The reference plates are stills. Both Mazat
// images always use the exact same camera. Only the reference snaps.
function salon({ round, details, catalog, hasRefs, plates }, icon, pause) {
  const $ = (id) => document.getElementById(id);
  const desktop = matchMedia("(min-width: 1000px)");
  document.querySelector(".brand span").textContent = "Hair lab " + (round || "02");
  const panel = document.createElement("figure");
  panel.id = "muse";
  panel.className = "panel";
  const insert = (el, html) => el.insertAdjacentHTML("beforeend", html);
  const refNames = ["Front", "Turn", "Right", "Left", "Back", "Crown", "High back"];
  const still = (key, ix, zoom) => "refs/" + details[key].file + "-" + (zoom ? "c" : "") + ix + ".webp";
  const index = (v) => (v - 52) % plates.length;
  const toFrame = (i, close) => 52 + (close ? plates.length : 0) + i;
  const turn = (v) => ((Math.round(plates[index(v)][0] / 15) % 24) + 24) % 24;
  const refIndex = ({ view }) => {
    if (view >= 52) return index(view);
    if (view >= 48) return [5, 5, 6, 4][view - 48];
    const v = view % 24;
    if (v < 2 || v > 21) return 0;
    if (v <= 4) return 1;
    if (v <= 7) return 2;
    if (v <= 10) return 6;
    return v <= 15 ? 4 : 3;
  };
  let state, compare;
  const active = (s) =>
    s.size !== "film" && hasRefs && (s.layout === "refs" || (s.layout === "all" && desktop.matches));
  const title = (s) => details[s.key].muse + " · " + refNames[refIndex(s)];
  function setPressed(el, v) {
    for (const [i, b] of [...el.querySelectorAll("button")].entries())
      b.setAttribute("aria-pressed", String(i === v));
  }
  function choices(el, items, select) {
    el.replaceChildren();
    for (const [i, text] of items.entries()) {
      const button = document.createElement("button");
      button.textContent = text;
      button.onclick = () => {
        setPressed(el, i);
        select(i);
      };
      el.append(button);
    }
    setPressed(el, 0);
  }
  if (hasRefs) {
    document.querySelector('[data-mode="study"]').textContent = "New";
    $("mode").insertAdjacentHTML("afterbegin", '<button data-mode="all">All three</button>');
    document
      .querySelector('[data-mode="both"]')
      .insertAdjacentHTML("afterend", '<button data-mode="refs">Reference</button>');
    insert(
      panel,
      '<img alt="" draggable="false" /><figcaption><button id="plate" aria-haspopup="dialog"><span></span>' +
        icon("expand") +
        "</button></figcaption>",
    );
    $("waiting").before(panel);
    $("variant").insertAdjacentHTML(
      "beforebegin",
      '<button id="see-ref" aria-haspopup="dialog">' + icon("expand") + "<span></span></button>",
    );
    insert(
      document.body,
      `
       <dialog id="references" aria-labelledby="ref-head">
         <div class="pair"><h2 id="ref-head"></h2><button class="icon" data-close aria-label="Close">${icon("close")}</button></div>
         <p id="ref-info"></p>
         <div class="pair" id="plate-tools">
            <b id="ref-angle"></b>
            <div class="switch" id="plate-size" aria-label="Reference framing"></div>
         </div>
         <img id="ref-photo" alt="">
         <div id="plates" aria-label="Reference views"></div>
         <button id="use-plate" class="cream">${icon("compare")}Compare this angle</button>
         <p class="fine">Compare this angle matches the turn and tilt of the camera. Drag to rotate Mazat in 15° steps. Lighting and framing differ in the original stills.</p>
         <section id="second-ref" hidden><h3>Welt Yang · Brow and part</h3><div class="supplement"></div></section>
         <p class="fine" id="credit"></p>
       </dialog>
    `,
    );
    $("plate").onclick = $("see-ref").onclick = () => {
      pause();
      const { key, size } = state;
      const d = details[key];
      let close = size !== "full",
        ix = refIndex(state);
      $("ref-head").textContent = d.name;
      $("ref-info").textContent = d.study;
      $("credit").textContent =
        "Reference stills from " +
        (key === "sweep" ? "Zenless Zone Zero and Honkai: Star Rail" : "Zenless Zone Zero") +
        " © HoYoverse.";
      $("second-ref").hidden = key !== "sweep";
      const other = document.querySelector("#second-ref .supplement");
      if (key === "sweep" && !other.childElementCount)
        insert(
          other,
          '<img src="refs/Welt0.jpg" alt="Welt Yang, three-quarter view"><img src="refs/Welt2.jpg" alt="Welt Yang, front">',
        );
      const show = () => {
        const p = $("ref-photo");
        p.src = still(key, ix, close);
        p.alt = d.name + " · " + refNames[ix];
        $("ref-angle").textContent = refNames[ix];
        setPressed($("plates"), ix);
        setPressed($("plate-size"), Number(close));
      };
      choices($("plate-size"), ["Full", "Detail"], (n) => {
        close = !!n;
        show();
      });
      choices($("plates"), refNames, (n) => {
        ix = n;
        show();
      });
      for (const [n, b] of [...$("plates").children].entries()) {
        b.title = refNames[n];
        b.setAttribute("aria-label", refNames[n]);
        b.innerHTML = '<img alt="" src="' + still(key, n, false) + '">';
      }
      $("use-plate").onclick = () => {
        const v = toFrame(ix, close);
        $("references").close();
        compare({ view: v, size: close ? "close" : "full", layout: desktop.matches ? "all" : "refs" });
        if (!document.body.classList.contains("expanded")) $("work").scrollIntoView({ block: "nearest" });
      };
      $("references").onkeydown = (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          ix = (ix + (e.key === "ArrowRight" ? 1 : 6)) % 7;
          show();
          e.preventDefault();
        }
      };
      show();
      $("references").showModal();
      $("references").scrollTop = 0;
    };
  }

  document.querySelector("#method h2").textContent = "Inside the cuts";
  document.querySelector("#method > p").textContent =
    "Each cut has three adjustments. Compare one at a time with the original experiment in Honey. Both sides are rendered from exported VRMs.";
  $("testname").insertAdjacentHTML(
    "afterend",
    '<div class="switch" id="probe" aria-label="Design adjustment"></div>',
  );
  $("edittext").insertAdjacentHTML(
    "beforebegin",
    '<div class="switch" id="probe-view" aria-label="Adjustment view"></div>',
  );
  $("checks").insertAdjacentHTML(
    "beforebegin",
    '<div class="switch" id="gear-view" aria-label="Outfit angle"></div>',
  );
  function method(key, label) {
    const { probes } = details[key];
    const set = (i) => {
      const [control, , name, description, views, scale] = probes[i];
      $("change").textContent = name;
      $("edittext").textContent = description;
      const frame = (j) => {
        const v = views[j];
        const n = v >= 48 || scale === "full" ? v : v + 24;
        const tag = catalog[key].title + " · " + label(n) + " · ";
        $("recipe").src = "shots/study-" + key + "-honey-" + n + ".webp";
        $("recipe").alt = tag + "Experiment";
        $("edit").src = "method/option-" + key + "-" + control + "-" + n + ".webp";
        $("edit").alt = tag + name;
      };
      choices($("probe-view"), views.map(label), frame);
      frame(0);
    };
    choices(
      $("probe"),
      probes.map((p) => p[2]),
      set,
    );
    set(0);
  }
  function wardrobe() {
    const figures = [...$("checks").querySelectorAll("figure")];
    const views = ["Front", "Side", "Turn", "Back"];
    const original = figures.map((f) => f.querySelector("img").getAttribute("src").slice(0, -5));
    const set = (j) =>
      figures.forEach((f, i) => {
        const img = f.querySelector("img");
        img.src = original[i] + (j ? "-" + j : "") + ".webp";
        img.alt = f.querySelector("figcaption").textContent + " · " + views[j];
      });
    choices($("gear-view"), views, set);
    set(0);
  }
  const layout = (hint) => {
    if (["both", "stock", "study"].includes(hint)) return hint;
    if (hasRefs && hint === "refs") return "refs";
    return hasRefs && desktop.matches ? "all" : "both";
  };
  function update(s) {
    state = s;
    const k = s.key;
    const sw = document.querySelector('[data-color="studio"]');
    sw.style.setProperty("--color", details[k].pigment);
    sw.title = "Studio · " + details[k].pigment;
    const accent = document.querySelector('[data-color="inlay"]');
    if (accent) {
      const second = { shag: "#84d8df", tails: "#88eee9", curve: "#d83f63", layers: "#f9f7ff" }[k];
      accent.style.setProperty(
        "--color",
        "linear-gradient(132deg," + details[k].pigment + " 55%," + second + " 56%)",
      );
      accent.title = "Accent · Second color on selected locks";
    }
    if (hasRefs) {
      const playing = s.size === "film";
      document.querySelector('[data-mode="all"]').hidden = playing || !desktop.matches;
      document.querySelector('[data-mode="refs"]').hidden = playing;
      document.querySelector("#see-ref span").textContent = details[k].name + " reference";
      if (!active(s) && ["refs", "all"].includes(s.layout)) return "both";
    }
    return layout(s.layout);
  }
  function display(s, photo) {
    const img = panel.querySelector("img");
    img.src = photo.src;
    img.alt = "Reference · " + title(s);
    $("plate").querySelector("span").textContent = title(s);
    $("plate").title =
      (s.view >= 52 ? "Matched camera angle" : "Closest reference view") + " · Open all angles";
  }
  return {
    layout,
    update,
    display,
    method,
    wardrobe,
    watch(fn, choose) {
      compare = choose;
      desktop.addEventListener("change", fn);
    },
    context: (s) => (active(s) ? " · " + title(s) : ""),
    angles: Object.fromEntries(Object.entries(details).map(([key, d]) => [key, toFrame(d.plate, true)])),
    turn,
    // Use the source camera for named views when the still is visible.
    // A free drag leaves the exact 15-degree orbit in the review notes.
    align(s) {
      if (!active(s) || s.view >= 52) return s.view;
      const key = s.view >= 48 ? s.view : s.view % 24;
      const i = { 0: 0, 6: 2, 12: 4, 18: 3, 49: 5, 50: 6 }[key];
      return i == null ? s.view : toFrame(i, s.size === "close");
    },
    changeSize: (v, close) => toFrame(index(v), close),
    shortcut: (v) => [0, -1, 6, 6, 12, 49, 50][index(v)],
    label: (v) => {
      const i = index(v);
      const [a] = plates[i];
      return i === 1 ? "Right " + a + "°" : i === 6 ? "Rear " + a + "°" : refNames[i];
    },
    photo: (s) => (active(s) ? still(s.key, refIndex(s), s.size !== "full") : null),
  };
}
