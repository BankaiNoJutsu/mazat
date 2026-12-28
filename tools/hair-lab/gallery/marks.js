// A pin stores a location on the full, uncropped experimental still.
// The offline authoring tool resolves it against the corresponding VRM.
// No model or tracking information is loaded by this review page.
function markedViews({ data, votes, getContext, pause, icon }) {
  const $ = (id) => document.getElementById(id);
  const launcher = document.createElement("button");
  launcher.id = "mark-open";
  launcher.setAttribute("aria-haspopup", "dialog");
  launcher.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.2"/><path d="M12 1.5V7m0 10v5.5M1.5 12H7m10 0h5.5"/><circle cx="12" cy="12" r=".75"/></svg>Mark a spot';
  $("vote").after(launcher);
  document.body.insertAdjacentHTML(
    "beforeend",
    `
   <dialog id="mark" aria-labelledby="mark-title">
     <div class="pair"><div><span id="mark-view"></span>
       <h2 id="mark-title">Mark a spot</h2></div>
       <button class="icon" data-close aria-label="Close marker">${icon("close")}</button>
     </div>
     <div id="mark-pad">
       <button id="mark-target" aria-label="Place a marker on the new haircut. Use arrow keys to move it." aria-describedby="mark-help">
         <img id="mark-picture" alt="" draggable="false" />
         <span id="mark-cross" hidden></span>
       </button>
     </div>
     <p id="mark-help">Tap the haircut where you want a change.</p>
     <div class="pair"><label for="mark-text">Note on this spot</label><span id="mark-saved" role="status"></span></div>
     <textarea id="mark-text" disabled maxlength="3000" rows="2" placeholder="What should change here?"></textarea>
     <div class="pair" id="mark-actions">
       <button id="mark-delete" disabled>Remove mark</button>
       <button class="cream" id="mark-done" data-close>Done</button>
     </div>
   </dialog>`,
  );
  const root = $("mark"),
    target = $("mark-target"),
    img = $("mark-picture"),
    pin = $("mark-cross"),
    help = $("mark-help");
  const text = $("mark-text"),
    remove = $("mark-delete"),
    status = $("mark-saved");
  const fallback = "Marked for review";
  let ctx, id, spot;
  const percent = (n) => (100 * n).toFixed(1) + "%";
  const scaled = (n) => Math.round(Math.max(0, Math.min(n, 1)) * 10000) / 10000;
  function draw() {
    pin.hidden = !spot;
    text.disabled = remove.disabled = !spot;
    if (spot) {
      pin.style.left = percent(spot.x);
      pin.style.top = percent(spot.y);
    }
    help.textContent = spot ? "Tap again to move the mark." : "Tap the haircut where you want a change.";
  }
  function save() {
    if (!spot) return;
    const title = "Mark · " + ctx.label + " · " + percent(spot.x) + ", " + percent(spot.y);
    const ok = votes.detail({ ...ctx, id, label: title, spot }, text.value.trim() ? text.value : fallback);
    status.textContent = ok ? "Saved here" : "Unsaved · Copy notes";
  }
  function at(x, y) {
    if (!img.complete || !img.naturalWidth) return;
    spot = { x: scaled(x), y: scaled(y) };
    draw();
    save();
  }
  function open(saved) {
    pause();
    ctx = getContext();
    if (ctx.time != null) return;
    spot = saved?.spot;
    let next = 0;
    do {
      id = "spot-" + ctx.id + "-" + ++next;
    } while (votes.detail({ ...ctx, id }));
    if (spot) id = saved.id;
    $("mark-view").textContent = data.catalog[ctx.key].title + " · New";
    $("mark-title").textContent = ctx.label;
    const src = "shots/study-" + ctx.key + "-" + ctx.tone + "-" + ctx.view + ".webp";
    img.alt = data.catalog[ctx.key].title + ", " + ctx.label;
    img.onerror = () => {
      help.textContent = "Couldn’t load this view. Close and try again.";
    };
    img.src = src;
    status.textContent = "";
    text.value = !spot || saved.text === fallback ? "" : saved.text;
    draw();
    root.showModal();
    root.scrollTop = 0;
  }
  target.addEventListener("click", (e) => {
    const b = img.getBoundingClientRect();
    if (!e.detail && !e.clientX && !e.clientY) at(spot?.x ?? 0.5, spot?.y ?? 0.5);
    else at((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  });
  target.onkeydown = (e) => {
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!delta) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.02 : 0.003;
    at((spot?.x ?? 0.5) + delta[0] * step, (spot?.y ?? 0.5) + delta[1] * step);
  };
  text.oninput = save;
  remove.onclick = () => {
    votes.detail({ ...ctx, id }, "");
    root.close();
  };
  launcher.onclick = () => open();
  return {
    open,
    render: (visible) => {
      launcher.hidden = visible === "stock" || getContext().time != null;
    },
  };
}
