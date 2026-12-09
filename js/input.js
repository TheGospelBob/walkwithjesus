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
    if (e.isTrusted) device = "kbd";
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
    return vis("lv-pause") || vis("lv-end") || vis("st-pause");
  }
  function key(k) { document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); }
  function focusables() {
    const scope = [...document.querySelectorAll("#lv-pause:not([hidden]), #lv-end:not([hidden]), #st-pause:not([hidden]), #creator-screen:not([hidden]) .cr-panel:not([hidden]), #options-screen:not([hidden]) .options-panel, #title-screen:not([hidden]) .menu")].pop();
    if (!scope) return [];
    return [...scope.querySelectorAll("button:not([disabled]), input, select:not([disabled]), a[href]")].filter((el) => el.offsetParent !== null && !el.hidden);
  }
  function moveFocus(step) {
    const list = focusables();
    if (!list.length) return;
    const i = list.indexOf(document.activeElement);
    list[(i + step + list.length) % list.length].focus();
  }
  function menuInput(s, edge, now) {
    const titleMenu = !document.getElementById("title-screen").hidden;
    const dirs = ["up", "down", "left", "right"].filter((d) => s[d]);
    const fire = dirs.length && (edge.up || edge.down || edge.left || edge.right || now > repeatAt);
    if (fire) {
      repeatAt = now + (edge.up || edge.down || edge.left || edge.right ? 380 : 150);
      const d = dirs[0], el = document.activeElement;
      if (titleMenu && (d === "up" || d === "down")) key(d === "up" ? "ArrowUp" : "ArrowDown");
      else if ((d === "left" || d === "right") && el && el.tagName === "SELECT") {
        el.selectedIndex = Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + (d === "right" ? 1 : -1)));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else if ((d === "left" || d === "right") && el && el.type === "range") {
        el.value = Number(el.value) + (d === "right" ? 1 : -1);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      } else moveFocus(d === "up" || d === "left" ? -1 : 1);
    }
    if (edge.jump) {
      const el = document.activeElement;
      if (el && (el.tagName === "BUTTON" || el.tagName === "A")) el.click();
      else if (titleMenu) key("Enter");
    }
    if (edge.act || edge.pause) {
      if (titleMenu && edge.pause) key("Enter");
      else key("Escape");
    }
  }
  function poll(now) {
    const s = readPad();
    if (!s) return;
    const edge = {};
    for (const k of Object.keys(s)) { edge[k] = s[k] && !prev[k]; prev[k] = s[k]; }
    if (Object.values(edge).some(Boolean)) device = "pad";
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

  return {
    held: (n) => !!held[n],
    pressed: (n) => { const had = queue.has(n); queue.delete(n); return had; },
    clear: () => { queue.clear(); Object.keys(held).forEach((k) => (held[k] = false)); },
    device: () => device,
    glyph: (n) => (device === "pad" ? { act: "B", jump: "A" }[n] : { act: "E", jump: "Space" }[n]),
    setGameMode: (fn) => (gameMode = fn),
  };
})();
