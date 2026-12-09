// Keyboard and gamepad input.
//
// In a level, the engine reads Input.held("left") and Input.pressed("jump").
// In menus (title, Options, pause, level end), the gamepad drives the page:
// d-pad or stick moves between buttons, A presses, B goes back, Start opens.
//
//   Keyboard: arrows or A/D move, Space / W / Up / Z jump, E / Enter / X talk, Esc pause
//   Gamepad:  stick or d-pad move, A jump, B or X talk, Start pause
const Input = (() => {
  const held = { left: false, right: false, up: false, down: false, jump: false, act: false };
  const queue = new Set();
  let device = "kbd";
  let gameMode = () => false;     // set by the engine: true while a level is being played

  const KEYS = {
    ArrowLeft: ["left"], a: ["left"], A: ["left"],
    ArrowRight: ["right"], d: ["right"], D: ["right"],
    ArrowDown: ["down"], s: ["down"], S: ["down"],
    ArrowUp: ["up", "jump"], w: ["up", "jump"], W: ["up", "jump"],
    " ": ["jump"], z: ["jump"], Z: ["jump"], k: ["jump"], K: ["jump"],
    e: ["act"], E: ["act"], Enter: ["act"], x: ["act"], X: ["act"], j: ["act"], J: ["act"],
    Escape: ["pause"], p: ["pause"], P: ["pause"],
  };
  function onKey(e) {
    if (e.isTrusted) setDevice("kbd");
    if (!gameMode()) return;
    const names = KEYS[e.key];
    if (!names) return;
    e.preventDefault();
    const down = e.type === "keydown";
    for (const n of names) {
      if (down && !held[n] && !e.repeat) queue.add(n);
      if (n in held) held[n] = down;
    }
  }
  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", onKey);
  window.addEventListener("blur", () => Object.keys(held).forEach((k) => (held[k] = false)));

  // ---- gamepad
  const prev = {};
  let padHeld = { left: false, right: false, up: false, down: false, jump: false, act: false };
  let repeatAt = 0;
  function readPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      return {
        left: b(14) || ax < -0.4, right: b(15) || ax > 0.4, up: b(12) || ay < -0.5, down: b(13) || ay > 0.5,
        jump: b(0), act: b(1) || b(2) || b(3), pause: b(9) || b(8),
      };
    }
    return null;
  }
  function overlayOpen() {
    const vis = (id) => { const el = document.getElementById(id); return el && !el.hidden; };
    return vis("lv-pause") || vis("lv-end") || vis("st-pause") || vis("st-reader") || vis("st-confirm") || vis("options-screen");
  }
  function key(k) { document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); }
  // The menu that has the controller right now (the topmost visible one).
  // A confirm dialog always wins; otherwise the last open menu in page order.
  const SCOPES = "#lv-pause:not([hidden]), #lv-end:not([hidden]), #st-pause:not([hidden]), #st-reader:not([hidden]), " +
    "#creator-screen:not([hidden]) .cr-panel:not([hidden]), #options-screen:not([hidden]) .options-panel, #title-screen:not([hidden]) .menu";
  function scopeEl() {
    const c = document.querySelector("#st-confirm:not([hidden])");
    if (c) return c;
    const o = document.querySelector("#options-screen:not([hidden]) .options-panel");
    if (o) return o;
    return [...document.querySelectorAll(SCOPES)].pop() || null;
  }
  function focusables() {
    const scope = scopeEl();
    if (!scope) return [];
    return [...scope.querySelectorAll("button:not([disabled]), input, select, a[href]")]
      .filter((el) => el.offsetParent !== null && !el.hidden && el.tabIndex >= 0);
  }
  // Spatial navigation: move to the nearest control in the pressed direction.
  function moveFocus(d) {
    const list = focusables();
    if (!list.length) return;
    const cur = document.activeElement;
    if (!list.includes(cur)) { list[0].focus(); return; }
    const scope = scopeEl();
    if (scope && scope.hasAttribute("data-linear") && (d === "left" || d === "right")) {   // a simple row of choices
      const i = list.indexOf(cur); list[(i + (d === "right" ? 1 : -1) + list.length) % list.length].focus(); return;
    }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    // Up and down go to the nearest row, then the closest control in it.
    // Left and right stay in the same row when they can.
    const gap = (p0, p1, q0, q1) => Math.max(0, q0 - p1, p0 - q1);
    const cands = [];
    for (const el of list) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const dx = bx - ax, dy = by - ay;
      const main = d === "left" ? -dx : d === "right" ? dx : d === "up" ? -dy : dy;
      if (main <= 4) continue;
      const vert = d === "up" || d === "down";
      const side = vert ? gap(a.left, a.right, b.left, b.right) : gap(a.top, a.bottom, b.top, b.bottom);
      cands.push({ el, main, side, off: vert ? Math.abs(dx) : Math.abs(dy) });
    }
    let best = null;
    if (cands.length) {
      if (d === "up" || d === "down") {
        const rows = cur.closest && cur.closest("[data-nav=rows]");   // forms laid out in rows skip the column rule
        const col = rows ? [] : cands.filter((c) => c.side === 0);    // same column first
        const pool = col.length ? col : cands;
        const near = Math.min(...pool.map((c) => c.main));
        const row = pool.filter((c) => c.main <= near + 14);
        row.sort((p, q) => p.side - q.side || p.off - q.off);
        best = row[0].el;
      } else {
        const same = cands.filter((c) => c.side === 0);
        const pool = same.length ? same : cands;
        pool.sort((p, q) => (p.main + p.side * 3) - (q.main + q.side * 3));
        best = pool[0].el;
      }
    }
    if (!best && (d === "up" || d === "down")) {       // wrap around at the top and bottom
      const i = list.indexOf(cur);
      best = list[(i + (d === "down" ? 1 : -1) + list.length) % list.length];
    }
    if (best) { best.focus(); if (best.scrollIntoView) best.scrollIntoView({ block: "nearest" }); }
  }
  // Left and right change the value of sliders, dropdowns and option cyclers.
  function adjust(el, step) {
    if (!el) return false;
    if (el.type === "range") {
      el.value = Number(el.value) + step * (Number(el.step) || 1);
      el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    if (el.tagName === "SELECT") {
      const n = el.options.length; if (!n) return true;
      el.selectedIndex = (el.selectedIndex + step + n) % n;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    if (el.dataset && el.dataset.adjust) { el.dispatchEvent(new CustomEvent("adjust", { detail: step })); return true; }
    return false;
  }
  function navigate(d) {
    const el = document.activeElement;
    // up and down scroll a long text (the chapter page) before moving between buttons
    const sc = (d === "up" || d === "down") && scopeEl() && scopeEl().querySelector("[data-scroll]");
    if (sc) { sc.scrollTop += d === "down" ? 70 : -70; return; }   // left and right move between its buttons
    if ((d === "left" || d === "right") && adjust(el, d === "right" ? 1 : -1)) return;
    moveFocus(d);
  }
  function menuInput(s, edge, now) {
    const titleMenu = !document.getElementById("title-screen").hidden;
    const dirs = ["up", "down", "left", "right"].filter((d) => s[d]);
    const fire = dirs.length && (edge.up || edge.down || edge.left || edge.right || now > repeatAt);
    if (fire) {
      repeatAt = now + (edge.up || edge.down || edge.left || edge.right ? 380 : 140);
      const d = dirs[0];
      if (titleMenu && (d === "up" || d === "down")) key(d === "up" ? "ArrowUp" : "ArrowDown");
      else navigate(d);
    }
    if (edge.jump) {
      const el = document.activeElement;
      if (el && (el.tagName === "BUTTON" || el.tagName === "A")) el.click();
      else if (el && el.tagName === "SELECT") adjust(el, 1);
      else if (el && el.tagName === "INPUT" && el.type === "text") el.dispatchEvent(new CustomEvent("padconfirm", { bubbles: true }));
      else if (titleMenu) key("Enter");
      else moveFocus("down");
    }
    if (edge.act || edge.pause) {
      if (titleMenu && edge.pause) key("Enter");
      else key("Escape");
    }
  }
  // Keyboard arrows get the same navigation in menus (not in the title list or text boxes).
  document.addEventListener("keydown", (e) => {
    if (!e.isTrusted || gameMode() && !overlayOpen()) return;
    const d = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key];
    if (!d || !document.getElementById("title-screen").hidden) return;
    const el = document.activeElement;
    if (el && el.tagName === "INPUT" && el.type === "text") return;
    if (!focusables().length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    navigate(d);
  }, true);
  // Show a strong focus ring while a controller or the keyboard is in use.
  function setDevice(dv) {
    device = dv;
    document.body && document.body.classList.toggle("nav-pad", dv !== "mouse");
  }
  window.addEventListener("pointermove", (e) => { if (e.movementX || e.movementY) setDevice("mouse"); });
  function poll(now) {
    const s = readPad();
    if (!s) return;
    const edge = {};
    for (const k of Object.keys(s)) { edge[k] = s[k] && !prev[k]; prev[k] = s[k]; }
    if (Object.values(edge).some(Boolean)) setDevice("pad");
    if (gameMode() && !overlayOpen()) {
      for (const k of ["left", "right", "up", "down", "jump", "act"]) {
        if (edge[k]) queue.add(k);
        if (padHeld[k] && !s[k]) held[k] = false;
        if (s[k]) held[k] = true;
        padHeld[k] = s[k];
      }
      if (s.up && edge.up) queue.add("jump");
      if (edge.pause) queue.add("pause");
    } else {
      menuInput(s, edge, now);
    }
  }
  (function loop(t) { poll(t); requestAnimationFrame(loop); })(0);
  setDevice("kbd");

  return {
    held: (n) => !!held[n],
    pressed: (n) => { const had = queue.has(n); queue.delete(n); return had; },
    clear: () => { queue.clear(); Object.keys(held).forEach((k) => (held[k] = false)); },
    device: () => device,
    glyph: (n) => (device === "pad" ? { act: "B", jump: "A" }[n] : { act: "E", jump: "Space" }[n]),
    setGameMode: (fn) => (gameMode = fn),
  };
})();
