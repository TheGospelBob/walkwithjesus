// Title menu "Dock" zoom (Bobby, 2026-12-19): like the macOS Dock. The plank under the pointer (or the one picked with keys /
// controller) grows from its bottom edge, its neighbours swell a little, and the row spreads apart so nothing overlaps.
// No wobble: every size comes from the planks' resting layout (offsetLeft/offsetWidth ignore transforms) and the pointer,
// never from the moving boxes. Sizes ease toward their targets with exponential smoothing: fast, settled, no overshoot or bounce.
(function () {
  const menu = document.querySelector("#title-screen .menu");
  if (!menu) return;
  const BIG = 0.28;       // extra size of the plank right under the pointer
  const REACH = 1.7;      // how far the swell reaches, in plank widths from the pointer
  const TAU_MOUSE = 0.045, TAU_KEYS = 0.07;   // smoothing time (s): tight under the mouse, a touch softer for keys
  const all = [...menu.querySelectorAll(".menu-item")];
  let items = [], base = [], cur = [], pointerX = null, raf = 0, last = 0;

  const visible = () => all.filter((b) => !b.hidden && b.offsetParent !== null);
  function measure() {   // resting centres in menu coordinates; transforms don't affect offsetLeft/offsetWidth
    items = visible().sort((a, b) => a.offsetLeft - b.offsetLeft);
    base = items.map((b) => ({ c: b.offsetLeft + b.offsetWidth / 2, w: b.offsetWidth }));
    if (cur.length !== items.length) cur = items.map(() => 1);
  }
  const swell = (d, w) => { const r = w * REACH; return d >= r ? 0 : (Math.cos(Math.PI * d / r) + 1) / 2; };
  function targets() {
    if (pointerX != null) return base.map((b) => 1 + BIG * swell(Math.abs(pointerX - b.c), b.w));
    const i = items.findIndex((b) => b.classList.contains("selected"));
    if (i < 0) return base.map(() => 1);
    return base.map((b) => 1 + BIG * swell(Math.abs(base[i].c - b.c), b.w));
  }
  function apply() {
    const extra = base.map((b, i) => b.w * (cur[i] - 1));
    const total = extra.reduce((a, e) => a + e, 0);
    let run = 0;
    items.forEach((b, i) => {
      const shift = run + extra[i] / 2 - total / 2; run += extra[i];
      b.style.transform = Math.abs(cur[i] - 1) < 1e-4 && Math.abs(shift) < 0.01 ? "" : `translate3d(${shift.toFixed(2)}px,0,0) scale(${cur[i].toFixed(4)})`;
      b.style.zIndex = cur[i] > 1.001 ? String(Math.round(cur[i] * 100)) : "";
    });
  }
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now;
    const t = targets(), k = 1 - Math.exp(-dt / (pointerX != null ? TAU_MOUSE : TAU_KEYS));
    let moving = false;
    cur = cur.map((c, i) => { const n = c + (t[i] - c) * k; if (Math.abs(t[i] - n) > 0.0005) moving = true; return Math.abs(t[i] - n) > 0.0005 ? n : t[i]; });
    apply();
    if (moving) raf = requestAnimationFrame(tick); else last = 0;
  }
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

  function toLocal(e) {   // the stage is scaled to the window, so map client px to menu px
    const r = menu.getBoundingClientRect(), s = r.width / (menu.offsetWidth || 1);
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s, h: r.height / s };
  }
  function onMove(e) {
    if (e.pointerType === "touch") return;
    if (!items.length) measure();
    const p = toLocal(e);
    const inside = p.y > -p.h * 0.6 && p.y < p.h * 1.2 && p.x > -base[0].w * 0.5 && p.x < menu.offsetWidth + base[0].w * 0.5;
    const nx = inside ? p.x : null;
    if (nx !== pointerX) { pointerX = nx; kick(); }
  }
  addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", () => { pointerX = null; kick(); });
  addEventListener("blur", () => { pointerX = null; kick(); });
  // keys / controller: title.js moves .selected; buttons appearing (Continue) or resizing re-measure
  new MutationObserver(() => { measure(); kick(); }).observe(menu, { subtree: true, attributes: true, attributeFilter: ["class", "hidden", "disabled"] });
  addEventListener("resize", () => { measure(); kick(); });
  addEventListener("keydown", () => { if (pointerX != null) { pointerX = null; kick(); } });
  measure(); kick();
  window.TitleDock = { measure, kick };
})();
