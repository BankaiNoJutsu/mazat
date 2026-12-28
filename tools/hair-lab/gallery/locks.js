// Review two geometry treatments of one curve. No live meshes, authoring
// controls or reference source files are needed on a phone.
function lockStudy({ data, icon, votes, pause, getContext }) {
  const $ = (id) => document.getElementById(id);
  const button = document.createElement("button");
  button.id = "lock-open";
  button.setAttribute("aria-haspopup", "dialog");
  button.innerHTML =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16c10-1 11-8 12-13-3 4-11 2-12 13Zm0 0 6-6"/></svg>Lock study';
  $("index").replaceWith(button);
  const count = document.createElement("span");
  count.id = "index";
  count.hidden = true;
  button.after(count);
  document.body.insertAdjacentHTML(
    "beforeend",
    `
   <dialog id="locks" aria-labelledby="lock-title">
     <div class="pair">
       <div><span class="lock-kicker" id="lock-cut"></span>
         <h2 id="lock-title"></h2>
       </div>
       <button class="icon" data-close aria-label="Close lock study">${icon("close")}</button>
     </div>
     <p id="lock-why"></p>
     <div class="switch" id="lock-scope" aria-label="Show lock">
        <button data-scope="piece">Lock only</button><button data-scope="context">In the cut</button>
     </div>
     <div id="lock-images" aria-busy="false">
       <button data-type="round"><img id="lock-round" alt="" draggable="false" /><span>Rounded</span></button>
       <button data-type="carved"><img id="lock-carved" alt="" draggable="false" /><span>Sculpted</span></button>
     </div>
     <div class="switch" id="lock-angles" aria-label="Lock angle">
       <button></button><button></button><button></button>
     </div>
     <div class="lock-tip"><span id="lock-hint">Tap an image to enlarge</span>
       <button id="lock-toggle" hidden>Show pair</button></div>
     <div id="lock-error" role="alert" hidden>Couldn’t load this pair. <button id="lock-retry">Try again</button></div>
     <div class="lock-note">
       <div class="pair"><label for="lock-text">Note on this angle</label><span id="lock-saved" role="status"></span></div>
       <textarea id="lock-text" rows="2" maxlength="3000" placeholder="What works or needs a change?"></textarea>
     </div>
     <p class="fine">Both use the same guide, camera and Honey swatch. Sculpted adds an offset ridge, a finer tip and shading along the curve. The surrounding locks also change in the full cut.</p>
   </dialog>`,
  );
  const root = $("locks"),
    pair = $("lock-images"),
    mode = $("lock-scope");
  const fields = ["round", "carved"];
  const text = $("lock-text");
  const angles = [...$("lock-angles").children];
  let ctx,
    record,
    spec,
    scope,
    angle,
    solo,
    serial = 0;
  const names = ["Rounded", "Sculpted"];
  const azimuth = (a) => (a > 180 ? "Left " + (360 - a) : a < 0 ? "Left " + -a : "Right " + a) + "°";
  function magnify(kind) {
    solo = kind;
    for (const el of pair.children) {
      const type = el.dataset.type;
      el.hidden = !!solo && solo !== type;
      el.title = solo ? "Switch version" : "Enlarge";
      el.setAttribute("aria-label", el.querySelector("img").alt + " · " + el.title);
    }
    pair.classList.toggle("solo", !!solo);
    $("lock-toggle").hidden = !solo;
    $("lock-hint").textContent = solo ? "Tap to switch versions" : "Tap either image to enlarge";
  }
  async function render() {
    const nonce = ++serial;
    const turn = azimuth(spec.turns[angle]);
    const title = spec.name + " · " + (scope === "piece" ? "Lock only" : "In the cut") + " · " + turn;
    const section = { scope, angle };
    record = { ...ctx, tone: "honey", time: null, section, id: "lock-" + scope + "-" + angle, label: title };
    const url = (t) => "method/lock-" + ctx.key + "-" + t + "-" + scope + "-" + angle + ".webp";
    angles.forEach((el, i) => {
      el.textContent = azimuth(spec.turns[i]);
      el.setAttribute("aria-pressed", String(i === angle));
    });
    for (const el of mode.children) el.setAttribute("aria-pressed", String(el.dataset.scope === scope));
    text.value = votes.detail(record);
    $("lock-saved").textContent = "";
    pair.setAttribute("aria-busy", "true");
    $("lock-error").hidden = true;
    try {
      const imgs = await Promise.all(
        fields.map(async (type) => {
          const pre = new Image();
          pre.src = url(type);
          await pre.decode();
          return pre;
        }),
      );
      if (nonce !== serial) return;
      fields.forEach((type, i) => {
        const el = $("lock-" + type);
        el.alt = title + " · " + names[i];
        el.src = imgs[i].src;
      });
      magnify(solo);
      pair.setAttribute("aria-busy", "false");
    } catch {
      if (nonce === serial) $("lock-error").hidden = false;
    }
  }
  function open(saved = {}) {
    pause();
    ctx = getContext();
    spec = data.details[ctx.key].lock;
    scope = saved.scope === "context" ? "context" : "piece";
    angle = [0, 1, 2].includes(saved.angle) ? saved.angle : 0;
    const label = data.catalog[ctx.key].title;
    $("lock-cut").textContent = label + "  /  Lock study";
    $("lock-title").textContent = spec.name;
    $("lock-why").textContent = spec.caption;
    magnify(null);
    render();
    root.showModal();
    root.scrollTop = 0;
  }
  button.onclick = () => open();
  $("lock-toggle").onclick = () => magnify(null);
  $("lock-retry").onclick = render;
  for (const el of pair.children)
    el.onclick = () => {
      if (pair.getAttribute("aria-busy") === "true") return;
      magnify(!solo ? el.dataset.type : solo === "carved" ? "round" : "carved");
      if (el.hidden) pair.querySelector("button:not([hidden])").focus({ preventScroll: true });
    };
  for (const el of mode.children)
    el.onclick = () => {
      scope = el.dataset.scope;
      render();
    };
  angles.forEach(
    (el, i) =>
      (el.onclick = () => {
        angle = i;
        render();
      }),
  );
  root.addEventListener("keydown", (e) => {
    if (e.target === text || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    angle = (angle + (e.key === "ArrowRight" ? 1 : 2)) % 3;
    e.preventDefault();
    render();
  });
  text.oninput = () => {
    const ok = votes.detail(record, text.value);
    $("lock-saved").textContent = ok ? "Saved here" : "Unsaved · Copy notes";
  };
  return { open };
}
