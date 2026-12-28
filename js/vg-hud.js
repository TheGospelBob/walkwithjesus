// The village HUD that Bobby picked on 2026-12-10 (mockup "D2" + the faint nudge):
//   - no minimap and no task cards on screen; the counters sit in one small clay pill
//   - a 📜 task button (top right) with a count; tap it (or T, or LB on a pad) to fold out the task drawer,
//     tap a task in the drawer to have the guide follow it
//   - a new task drops in from the top, stays a moment, then shrinks and flies into the 📜 button
//   - a faint pair of cream chevrons on the ground, a step ahead of the player, drifting toward the followed task
// Reads the engine through VG.api and VG.chapter, so vg-core only has to hand its toasts over.
const VGHud = (() => {
  let root = null, btn = null, badge = null, drawer = null, list = null, popEl = null;
  let follow = null;                    // id of the task the guide follows (null = the main story task)
  let open = false, seen = new Set(), popQ = [], popping = false, walkT = 0;
  const $ = (s, el = document) => el.querySelector(s);
  const api = () => VG.api;
  const running = () => typeof VG !== "undefined" && VG.isRunning() && api().player;

  function build() {
    const scr = api().ui && api().ui.screen; if (!scr || root) return !!root;
    root = document.createElement("div"); root.className = "vh";
    root.innerHTML = `<button type="button" class="vh-btn" aria-label="Tasks"><span class="ic">📜</span><b class="vh-badge">0</b></button>
      <div class="vh-drawer" hidden><h4><span class="vh-tabs"><button type="button" class="vh-tab on" data-tab="tasks">Tasks</button><button type="button" class="vh-tab" data-tab="notes">Notes</button></span><span class="vh-hint"></span></h4><div class="vh-list"></div></div>
      <div class="vh-now" hidden><small>Now guiding</small><b></b><span></span></div>
      <div class="vh-pop" hidden><span class="ic"></span><span class="tx"><small></small><b></b><em></em></span><span class="bar"><i></i></span></div>`;
    scr.appendChild(root);
    btn = $(".vh-btn", root); badge = $(".vh-badge", root); drawer = $(".vh-drawer", root); list = $(".vh-list", root); popEl = $(".vh-pop", root);
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); toggle(); });
    for (const t of root.querySelectorAll(".vh-tab")) t.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); setTab(t.dataset.tab); });
    btn.addEventListener("click", (e) => { if (e.detail === 0) toggle(); });      // keyboard Enter on the focused button
    document.addEventListener("pointerdown", (e) => { if (open && !e.target.closest(".vh-drawer, .vh-btn")) setOpen(false); }, true);
    document.addEventListener("keydown", (e) => { if (running() && (e.key === "t" || e.key === "T") && !Input.menuOpen()) { toggle(); e.preventDefault(); } });
    return true;
  }
  const tasks = () => api().quests().filter((q) => !q.done && !q.hideTrack);
  function followed() {
    const ts = tasks();
    return ts.find((q) => q.id === follow) || ts.find((q) => q.main) || ts[0] || null;
  }
  function setOpen(on) {
    open = on; drawer.hidden = !on; document.body.classList.toggle("vh-open", on);
    if (on) { renderList(); Sound.sfx("select"); } else { for (const q of tasks()) seen.add(q.id); }
    walkT = 0;
  }
  function toggle() { if (build()) setOpen(!open); }
  // Notes (Bobby's pick, idea 2, 2026-12-19): every hint that floated over Mary's head, newest first, to read again
  let tab = "tasks", listKey = null;
  function setTab(t) {
    tab = t; for (const b of root.querySelectorAll(".vh-tab")) b.classList.toggle("on", b.dataset.tab === t);
    Sound.sfx("select"); renderList();
  }
  function ago(ms) { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "just now" : m === 1 ? "1 min ago" : m < 60 ? `${m} min ago` : "earlier"; }
  function renderNotes() {
    const ns = (api().notes && api().notes()) || [];
    $(".vh-hint", root).textContent = Input.device() === "pad" ? "RB: tasks" : "";
    if (!ns.length) { list.innerHTML = `<div class="vh-t none">No hints yet. They'll be kept here to read again.</div>`; return; }
    for (const n of ns) {
      const d = document.createElement("div"); d.className = "vh-t note";
      d.innerHTML = `<i>💭</i><span><b></b><small></small></span>`;
      $("b", d).textContent = n.msg; $("small", d).textContent = [n.area, ago(n.at)].filter(Boolean).join(" · ");
      list.appendChild(d);
    }
  }
  function renderList() {
    const f = followed();
    // only when something in it changed: rebuilding it four times a second took the row away under a finger
    const ns = tab === "notes" ? (api().notes && api().notes()) || [] : [];
    const key = JSON.stringify([tab, Input.device(), f && f.id, tab === "notes" ? ns.map((n) => [n.msg, n.area, ago(n.at)]) : api().quests().map((q) => [q.id, q.title, q.done, q.hideTrack, seen.has(q.id), f && q.id === f.id ? [q.step, api().questSteps(q).map((o) => [o.ok, o.name])] : 0])]);
    if (key === listKey) return; listKey = key;
    list.innerHTML = "";
    if (tab === "notes") { renderNotes(); return; }
    $(".vh-hint", root).textContent = Input.device() === "pad" ? "RB: notes" : "tap a task to follow it";
    const ts = tasks().slice().sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
    if (!ts.length) list.innerHTML = `<div class="vh-t none">Nothing to do right now. Explore Nazareth!</div>`;
    for (const q of ts) {
      const d = document.createElement("button"); d.type = "button"; d.className = "vh-t" + (f && q.id === f.id ? " on" : "");
      d.innerHTML = `<i>${f && q.id === f.id ? "◆" : "◇"}</i><span><b></b><small></small></span>${seen.has(q.id) || q.silent ? "" : '<em class="new">NEW</em>'}`;
      $("b", d).textContent = q.title + (f && q.id === f.id ? "  · guiding" : "");
      $("small", d).textContent = f && q.id === f.id ? q.step || "" : "";
      if (f && q.id === f.id) for (const o of api().questSteps(q)) { const s = document.createElement("small"); s.className = "vh-step" + (o.ok ? " ok" : ""); s.textContent = (o.ok ? "✓ " : "○ ") + o.name; $("span", d).appendChild(s); }
      d.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); follow = q.id; Sound.sfx("select"); renderList(); });
      d.addEventListener("click", (e) => { if (e.detail === 0) { follow = q.id; renderList(); } });
      list.appendChild(d);
    }
    // finished tasks stay in sight, ticked and not for following (Bobby, 2026-12-20)
    const ds = api().quests().filter((q) => q.done);
    if (ds.length) { const h = document.createElement("div"); h.className = "vh-doneh"; h.textContent = `Completed (${ds.length})`; list.appendChild(h); }
    for (const q of ds) { const d = document.createElement("div"); d.className = "vh-t done"; d.innerHTML = "<i>✓</i><span><b></b></span>"; $("b", d).textContent = q.title; list.appendChild(d); }
  }

  // ---- the pop-up: drops in, holds, then flies into the 📜 button
  // vg-core hands over its task toasts here; return true to take one
  function toast(icon, small, text) {
    if (!/^(New task|Task complete|Main story complete)$/.test(small)) return false;
    if (!build()) return false;
    const q = api().quests().find((x) => x.title === text);
    popQ.push({ icon, small, text, step: small === "New task" && q ? q.step || "" : "", done: small !== "New task" });
    if (!popping) nextPop();
    return true;
  }
  function nextPop() {
    // an item hold-up has the screen to itself: pop-ups wait for it to end (Bobby's pick A, 2026-12-19)
    if (popQ.length && api().moment) { popping = true; setTimeout(nextPop, 200); return; }
    const p = popQ.shift(); if (!p) { popping = false; return; }
    popping = true;
    $(".ic", popEl).textContent = p.icon; $("small", popEl).textContent = p.small; $("b", popEl).textContent = p.text; $("em", popEl).textContent = p.step;
    popEl.classList.toggle("done", p.done); popEl.hidden = false;
    const bar = $(".bar i", popEl);
    const drop = [{ transform: "translate(-50%, -140px)", opacity: 0 }, { transform: "translate(-50%, 0)", opacity: 1 }];
    const a1 = popEl.animate(drop, { duration: 450, easing: "cubic-bezier(.2,1.3,.4,1)", fill: "forwards" });
    bar.animate([{ width: "0%" }, { width: "100%" }], { duration: 2100, delay: 450, fill: "forwards" });
    setTimeout(() => {
      try {
      // measured now, after the drop has landed (measuring before it, 140 px higher, sent it past the button)
      const r = popEl.getBoundingClientRect(), b = btn.getBoundingClientRect(), stage = document.getElementById("stage").getBoundingClientRect();
      const k = stage.width / document.getElementById("stage").offsetWidth;                                   // screen px per stage px
      const dx = (b.left + b.width / 2 - (r.left + r.width / 2)) / k, dy = (b.top + b.height / 2 - (r.top + r.height / 2)) / k;
      // new and finished tasks both fly into the 📜 task button (Bobby, 2026-12-10)
      const fly = [{ transform: "translate(-50%, 0) scale(1)", opacity: 1 },
          { transform: `translate(calc(-50% + ${dx * 0.5}px), ${dy * 0.5 - 30}px) scale(.55)`, opacity: 0.9, offset: 0.5 },
          { transform: `translate(calc(-50% + ${dx}px), ${dy}px) scale(.1)`, opacity: 0.5 }];
      const a2 = popEl.animate(fly, { duration: 800, easing: "cubic-bezier(.5,0,.4,1)", fill: "forwards" });
      a2.onfinish = () => {
        popEl.hidden = true; a1.cancel(); a2.cancel();
        btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" }); sparkle(); Sound.sfx("chime");
        refresh(); setTimeout(nextPop, 250);
      };
      } catch (e) { console.warn("task card", e); popEl.hidden = true; a1.cancel(); popping = false; }          // the next task card can still come
    }, 2550);
  }
  function sparkle() {
    for (let i = 0; i < 7; i++) {
      const s = document.createElement("i"); s.className = "vh-spark"; btn.appendChild(s);
      const a = (i / 7) * Math.PI * 2;
      s.animate([{ transform: "translate(-50%,-50%) translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(-50%,-50%) translate(${Math.cos(a) * 38}px, ${Math.sin(a) * 38}px) scale(.3)`, opacity: 0 }], { duration: 520, easing: "ease-out" }).onfinish = () => s.remove();
    }
  }
  function refresh() {
    if (!badge) return;
    const n = tasks().length; if (badge.textContent !== String(n)) badge.textContent = n; badge.hidden = n === 0;
    if (open) renderList();
  }

  // ---- the faint nudge on the ground
  let guide = null, gMap = null, phase = 0;
  function makeGuide() {
    const g = new THREE.Group(), kids = [];
    const sh = new THREE.Shape();                         // a rounded chevron, pointing +z, lying flat
    const w = 0.26, t = 0.075, l = 0.2;
    sh.moveTo(-w, -l); sh.lineTo(0, 0); sh.lineTo(w, -l); sh.lineTo(w, -l + t * 1.6); sh.lineTo(0, t * 1.2); sh.lineTo(-w, -l + t * 1.6); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI);    // shape y -> world -z, then flip so it points +z
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff4d8, transparent: true, opacity: 0, depthWrite: false }));
      m.renderOrder = 5; g.add(m); kids.push(m);
    }
    g.userData.kids = kids; return g;
  }
  function targetPoint() {
    const A = api(), q = followed(); if (!q) return null;
    let at = q.at;
    if (q.main && VG.chapter && VG.chapter.mapExtra) { const ex = VG.chapter.mapExtra(); if (ex && ex.goalAt) at = { map: "out", ...ex.goalAt }; }
    if (!at) return null;
    const tm = at.map || "out", cur = A.cur, p = A.player;
    if (tm === p.map) return at;
    if (cur.interior && cur.exits && cur.exits[0]) { const e = cur.exits[0]; return { x: (e.x0 + e.x1) / 2, z: e.z0 }; }       // in a room: to the way out
    const d = (cur.doors || []).find((o) => o.to && o.to.map === tm);                                                          // outside: to that house's door
    return d ? { x: d.x, z: d.z } : null;
  }
  function updateGuide(dt) {
    const A = api(), p = A.player, sc = A.scene && A.scene();
    if (!sc || !p) return;
    if (!guide) guide = makeGuide();
    const grp = A.maps[p.map] && A.maps[p.map].group;
    if (grp && gMap !== grp) { grp.add(guide); gMap = grp; }
    const tp = targetPoint();
    const busy = A.locked() || Input.menuOpen() || (A.ui.map && !A.ui.map.hidden);
    let show = 0;
    if (tp && !busy) {
      const dx = tp.x - p.x, dz = tp.z - p.z, dist = Math.hypot(dx, dz);
      show = dist < 2.2 ? 0 : Math.min(1, (dist - 2.2) / 2);     // fades out as you arrive
      guide.rotation.y = Math.atan2(dx, dz);
    }
    guide.userData.k = (guide.userData.k || 0) + (show - (guide.userData.k || 0)) * Math.min(1, dt * 4);
    phase = (phase + dt * 0.75) % 1;
    guide.position.set(p.x, p.y + 0.04, p.z);
    guide.userData.kids.forEach((m, i) => {
      const ph = (phase + i * 0.5) % 1;
      m.position.set(0, 0, 0.75 + ph * 0.55);
      m.material.opacity = Math.sin(ph * Math.PI) * 0.42 * guide.userData.k;
    });
    guide.visible = guide.userData.k > 0.01;
  }

  // ---- every frame while the village runs
  let last = 0, lastF, lastStep, nowT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (!running()) { if (root) root.hidden = true; if (open) setOpen(false); document.body.classList.remove("vh-on"); return; }
    if (!build()) return;
    root.hidden = false; document.body.classList.add("vh-on");
    const A = api();
    if (!Input.menuOpen() && !(A.ui.map && !A.ui.map.hidden) && Input.pressed("zout")) toggle();        // LB on a pad
    if (open && !Input.menuOpen() && !(A.ui.map && !A.ui.map.hidden) && Input.pressed("zin")) setTab(tab === "tasks" ? "notes" : "tasks");   // RB flips Tasks / Notes
    if (open) {                                                     // walking away folds the drawer
      const a = Input.axis(); walkT = Math.hypot(a.x, a.y) > 0.5 ? walkT + dt : 0;
      if (walkT > 0.6) setOpen(false);
    }
    if ((frame.n = (frame.n || 0) + 1) % 15 === 0) refresh();
    // whenever the guided task changes, a chip under the 📜 button says which one the chevrons now lead to
    { const f = followed(), id = f ? f.id : "", step = f ? f.step || "" : "", now = $(".vh-now", root);
      const show = f && lastF && (id !== lastF || (step !== lastStep && !f.main));      /* not for the day's first task, nor main-story step changes */
      if (id !== lastF || step !== lastStep) { lastF = id; lastStep = step; if (show) { $("b", now).textContent = f.title; $("span", now).textContent = step; now.hidden = false; nowT = 5; } }
      if (nowT > 0 && !popping && !api().moment) { nowT -= dt; if (nowT <= 0) now.hidden = true; } }
    updateGuide(dt);
  }
  requestAnimationFrame(frame);
  return { toast, follow: (id) => { follow = id; }, followedId: () => { const f = followed(); return f ? f.id : null; }, get open() { return open; }, get popping() { return popping || popQ.length > 0; } };
})();
