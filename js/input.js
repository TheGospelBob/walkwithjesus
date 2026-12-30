// Keyboard and gamepad input.
//
// In a level, the engine reads Input.held("left") and Input.pressed("jump").
// In menus (title, Options, pause, level end), the gamepad drives the page:
// d-pad or stick moves between buttons, A presses, B goes back, Start opens.
//
//   Keyboard: arrows or A/D move, Space / W / Up / Z jump, Shift run, E / Enter / X talk, Esc pause
//   Gamepad:  stick or d-pad move, A jump, B or RT run, X or Y talk, Start pause
const Input = (() => {
  const held = { left: false, right: false, up: false, down: false, jump: false, act: false, hop: false, run: false };
  const queue = new Set();
  const keyHeld = { left: false, right: false, up: false, down: false };   // arrow / WASD keys only (the pad has its own state)
  let device = "kbd";
  let gameMode = () => false;     // set by the engine: true while a level is being played

  const KEYS = {
    ArrowLeft: ["left"], a: ["left"], A: ["left"],
    ArrowRight: ["right"], d: ["right"], D: ["right"],
    ArrowDown: ["down"], s: ["down"], S: ["down"],
    ArrowUp: ["up", "jump"], w: ["up", "jump"], W: ["up", "jump"],
    " ": ["jump", "hop"], z: ["jump", "hop"], Z: ["jump", "hop"], k: ["jump", "hop"], K: ["jump", "hop"],
    e: ["act"], E: ["act"], Enter: ["act"], x: ["act"], X: ["act"], j: ["act"], J: ["act"],
    Shift: ["run"], l: ["run"], L: ["run"],
    Escape: ["pause"], p: ["pause"], P: ["pause"],
    m: ["map"], M: ["map"], Tab: ["map"],
    q: ["back"], Q: ["back"], Backspace: ["back"],
    "+": ["zin"], "=": ["zin"], "-": ["zout"], "_": ["zout"], c: ["padx"], C: ["padx"], g: ["pady"], G: ["pady"],
  };
  function onKey(e) {
    if (e.isTrusted) setDevice("kbd");
    if (gameMode() && overlayOpen()) {          // menus get their keys untouched (Enter clicks the focused button); releases still count
      if (e.type === "keyup") for (const n of KEYS[e.key] || []) { if (n in held) held[n] = false; if (n in keyHeld) keyHeld[n] = false; }
      return;
    }
    if (!gameMode()) { if (e.type === "keyup") for (const n of KEYS[e.key] || []) { if (n in held) held[n] = false; if (n in keyHeld) keyHeld[n] = false; } return; }          // a key let go between chapters must not stay down
    const names = KEYS[e.key];
    if (!names) return;
    e.preventDefault();
    const down = e.type === "keydown";
    for (const n of names) {
      if (down && !held[n] && !e.repeat) queue.add(n);
      if (n in held) held[n] = down;
      if (n in keyHeld) keyHeld[n] = down;
    }
  }
  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", onKey);
  window.addEventListener("blur", () => { Object.keys(held).forEach((k) => (held[k] = false)); Object.keys(keyHeld).forEach((k) => (keyHeld[k] = false)); });

  // ---- gamepad
  const prev = {};
  let padHeld = { left: false, right: false, up: false, down: false, jump: false, act: false, hop: false, run: false };
  let repeatAt = 0, menuDir = null;
  // Tuned for an Xbox controller (the browser's "standard" layout). Other pads that use the
  // standard layout (PlayStation, Switch Pro, 8BitDo...) work the same way by button position.
  //   A (bottom) jump / select   B (right) back in menus, run in a level (so does RT)   X (left) talk   Y (top) talk
  //   LB / RB page through long text   Start or View pause   D-pad, left stick or right stick move
  const DEAD = 0.28;                       // stick deadzone (radial), so a resting stick never drifts
  let padType = "xbox", activePad = null;
  function kind(id) {
    id = (id || "").toLowerCase();
    if (/054c|playstation|dualshock|dualsense|ps[345]/.test(id)) return "ps";
    if (/057e|nintendo|switch|joy-con|pro controller/.test(id)) return "switch";
    return "xbox";                          // Xbox, XInput and unknown pads get Xbox labels
  }
  function stick(x, y) {
    const m = Math.hypot(x, y);
    if (m < DEAD) return [0, 0];
    const k = (Math.min(1, m) - DEAD) / (1 - DEAD) / m;
    return [x * k, y * k];
  }
  // Which pad to listen to. Several "gamepads" can be listed at once (a Steam virtual pad, a wheel or
  // pedals, a headset, a second driver entry). A noisy device updates its timestamp all the time, so
  // picking "the most recently changed one" let a drifting device steal control. Now a pad only takes
  // over when the player deliberately uses it: a button press or a stick pushed past half way.
  let activeIdx = -1;
  function axisOk(gp, i) {
    // Each axis's resting value is learned when the pad appears. An axis that rests far off centre
    // (a trigger or pedal reported as an axis) is ignored. If it later sits near the centre for a
    // second, it was a real stick that happened to be pushed when the pad woke up, so it comes back.
    const r = rest[gp.index]; if (!r) return true;
    const v = gp.axes[i] || 0, now = performance.now();
    if (r.off[i]) {
      if (Math.abs(v) < 0.15) { r.calm[i] = r.calm[i] || now; if (now - r.calm[i] > 1000) r.off[i] = false; } else r.calm[i] = 0;
      return !r.off[i];
    }
    return true;
  }
  function intent(gp) {
    if (gp.buttons.some((b, i) => i !== 16 && b && b.pressed)) return true;
    const n = gp.mapping === "standard" ? 4 : Math.min(2, gp.axes.length);
    for (let i = 0; i < n; i++) if (axisOk(gp, i) && Math.abs(gp.axes[i] || 0) > 0.6) return true;
    return false;
  }
  // ---- Button layouts. Browsers give most pads the "standard" layout (Xbox positions: 0 bottom, 1 right,
  // 2 left, 3 top, 4/5 bumpers, 6/7 triggers, 8 View/Share/-, 9 Start/Options/+, 12-15 d-pad, 16 home).
  // When the browser doesn't know a pad (often over Bluetooth on Windows, or in Firefox) it reports the raw
  // layout instead. These tables turn the common raw layouts back into standard positions.
  //   btn[standard index] = raw button index
  const RAW = {
    // PlayStation DualShock 4 / DualSense (Square, Cross, Circle, Triangle, L1, R1, L2, R2, Share, Options, L3, R3, PS, pad)
    ps: { btn: [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, null, null, null, null, 12], lx: 0, ly: 1, rx: 2, ry: 5 },
    // Switch Pro and Joy-Con pair (B, A, Y, X, L, R, ZL, ZR, -, +, LS, RS, Home, Capture): already by position
    switch: { btn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, null, null, null, null, 12], lx: 0, ly: 1, rx: 2, ry: 3 },
    // Xbox One S / Series over Bluetooth HID (A, B, -, X, Y, -, LB, RB, -, -, View, Menu, Xbox, LS, RS)
    xbox: { btn: [0, 1, 3, 4, 6, 7, null, null, 10, 11, 13, 14, null, null, null, null, 12], lx: 0, ly: 1 },
    // anything else: the common DirectInput order (four face buttons, bumpers, triggers, Select, Start, sticks)
    generic: { btn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, null, null, null, null, 12], lx: 0, ly: 1 },
  };
  const STD = { btn: [...Array(17).keys()], lx: 0, ly: 1, rx: 2, ry: 3, hat: null };
  const layouts = {};
  function layoutOf(gp) {
    if (gp.mapping === "standard") return STD;
    const key = gp.index + "|" + gp.id;
    if (layouts[key]) return layouts[key];
    const id = gp.id.toLowerCase();
    // Xbox pads in raw mode: the Bluetooth HID layout has 15+ buttons; an XInput-style raw pad (some
    // Firefox builds) has the standard order already
    const base = /054c|playstation|dualshock|dualsense|wireless controller \(/.test(id) && !/045e|xbox/.test(id) ? RAW.ps
      : /057e|nintendo|switch|joy-con|pro controller/.test(id) ? RAW.switch
      : /045e|xbox|xinput/.test(id) ? (gp.buttons.length >= 15 && !/xinput/.test(id) ? RAW.xbox : RAW.generic)
      : RAW.generic;
    const L = { btn: base.btn.slice(), lx: base.lx, ly: base.ly, rx: base.rx, ry: base.ry, hat: null, dx: null, dy: null };
    // the hat: an axis that rests above 1 (centred hats read about 1.29), usually axis 9
    const rest0 = gp.axes.map((v) => v || 0);
    for (let i = 0; i < rest0.length; i++) if (Math.abs(rest0[i]) > 1.05) { L.hat = i; break; }
    if (L.hat == null && gp.axes.length > 9) L.hat = 9;
    // the right stick, when the table doesn't name it: the next two axes after the left stick that rest
    // near the centre (triggers rest at -1 and are skipped), and are not the hat
    if (L.rx == null) {
      const free = [];
      for (let i = 2; i < gp.axes.length && free.length < 2; i++) if (i !== L.hat && Math.abs(rest0[i]) < 0.5) free.push(i);
      if (free.length === 2) { L.rx = free[0]; L.ry = free[1]; }
    }
    // a pad with no hat and no d-pad buttons often sends the d-pad as the last two axes
    if (L.hat == null && gp.buttons.length < 13 && gp.axes.length >= 6) {
      const n = gp.axes.length; if (L.rx !== n - 2 && L.ry !== n - 1 && L.rx !== n - 1 && L.ry !== n - 2) { L.dx = n - 2; L.dy = n - 1; }
    }
    // d-pad buttons only exist in raw layouts that list 16+ buttons with no hat (rare): leave 12-15 empty otherwise
    layouts[key] = L;
    return L;
  }
  function readPad() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
    const list = pads.filter((p) => p && p.connected);
    for (const gp of list) if (!rest[gp.index] || rest[gp.index].id !== gp.id) rest[gp.index] = { id: gp.id, off: gp.axes.map((v) => Math.abs(v) > 0.5), calm: [] };
    let gp = list.find((p) => p.index === activeIdx) || null;
    if (!gp || !intent(gp)) {                   // someone else is being used on purpose: switch to it
      const other = list.find((p) => p !== gp && intent(p));
      if (other) gp = other;
    }
    if (!gp) gp = list.find((p) => p.mapping === "standard") || list[0] || null;
    if (!gp) { activeIdx = -1; pad = null; analog.x = analog.y = 0; analog2.x = analog2.y = 0; dpad.x = dpad.y = 0; return null; }   // pad gone (asleep, unplugged): never keep walking
    activeIdx = gp.index;
    {
      const L = layoutOf(gp);
      const b = (i) => { const j = L.btn[i]; const x = j == null ? null : gp.buttons[j]; return !!(x && (x.pressed || x.value > 0.5)); };
      const ax = (i) => (i != null && axisOk(gp, i) ? gp.axes[i] || 0 : 0);
      const [lx, ly] = stick(ax(L.lx), ax(L.ly));
      const [rx, ry] = L.rx != null ? stick(ax(L.rx), ax(L.ry)) : [0, 0];
      // menus move with the left stick and d-pad; the right stick is kept for scrolling long text (Bobby, 2026-12-11)
      const x = lx, y = ly;
      // a d-pad reported as a hat axis (one axis that steps through 8 directions, about 1.29 when centred)
      const hat = L.hat != null ? gp.axes[L.hat] : 2;
      const hatDir = hat == null || hat > 1.1 || hat < -1.1 ? {} : { up: hat < -0.6 || hat > 0.9, right: hat > -0.6 && hat < -0.1, down: hat > -0.1 && hat < 0.4, left: hat > 0.4 && hat < 0.9 };
      // or as two plain axes (some generic pads)
      if (L.dx != null) { const dx = gp.axes[L.dx] || 0, dy = gp.axes[L.dy] || 0; if (dx < -0.5) hatDir.left = true; if (dx > 0.5) hatDir.right = true; if (dy < -0.5) hatDir.up = true; if (dy > 0.5) hatDir.down = true; }
      if (activePad !== gp.id) { activePad = gp.id; padType = kind(gp.id); }
      pad = gp;
      analog.x = lx; analog.y = ly; analog.t = performance.now(); analog2.x = rx; analog2.y = ry;
      const dl = b(14) || !!hatDir.left, dr = b(15) || !!hatDir.right, du = b(12) || !!hatDir.up, dd = b(13) || !!hatDir.down;
      dpad.x = (dr ? 1 : 0) - (dl ? 1 : 0); dpad.y = (dd ? 1 : 0) - (du ? 1 : 0);
      // Stick directions switch on at about half tilt and only off again near the centre
      // (hysteresis), so a stick held near the edge can't flicker and fire a burst of menu moves.
      // (x and y are already past the deadzone and rescaled to 0..1.)
      const sd = stickDir, ON = 0.35, OFF = 0.12;
      sd.left = x < (sd.left ? -OFF : -ON); sd.right = x > (sd.right ? OFF : ON);
      sd.up = y < (sd.up ? -OFF : -ON); sd.down = y > (sd.down ? OFF : ON);
      return {
        left: dl || sd.left, right: dr || sd.right, up: du || sd.up, down: dd || sd.down,
        jump: b(0), hop: b(0), run: b(1) || b(7), act: b(2) || b(3), back: b(1), bx: b(2), by: b(3), pause: b(9) || (b(8) && !mapButton), map: b(8) && mapButton, lb: b(4) || b(6), rb: b(5) || b(7),
      };
    }
  }
  let pad = null, mapButton = false;
  const analog = { x: 0, y: 0, t: 0 }, dpad = { x: 0, y: 0 }, analog2 = { x: 0, y: 0 };
  const rest = {}, stickDir = { left: false, right: false, up: false, down: false };
  // Rumble, where the browser supports it (Chrome, Edge and Safari 16.4+ for Xbox, PlayStation and
  // Switch Pro pads; Firefox only through its older hapticActuators). Values: [ms, strong, weak].
  // 2026-12-19 (Bobby): rumble was too faint to feel on everyday actions, so the light ones are firmer
  // and "interact" is its own effect for pressing A on anything in the world.
  const RUMBLE = {
    tick: [45, 0.1, 0.4], tap: [80, 0.25, 0.55], select: [60, 0.2, 0.5], interact: [95, 0.35, 0.65],
    land: [80, 0.35, 0.3], page: [150, 0.3, 0.7], pickup: [110, 0.4, 0.6], coin: [140, 0.25, 0.75],
    big: [380, 0.8, 0.5], heal: [520, 0.35, 0.7], call: [200, 0.3, 0.5], deny: [120, 0.55, 0.15],
  };
  let padUsedAt = 0, lastRumble = "none";
  function liveActuator() {
    // the pad as it is now (a stored snapshot can lose its actuator in some browsers)
    let gp = null;
    try { gp = (navigator.getGamepads ? navigator.getGamepads() : [])[activeIdx] || pad; } catch (e) { gp = pad; }
    return gp;
  }
  // turning Vibration on in Settings gives a short buzz, so the player can check their pad
  window.addEventListener("wwj:setting", (e) => { if (e.detail && e.detail.k === "rumble" && e.detail.v === "on") setTimeout(() => rumble("page"), 0); });
  function rumble(name) {
    const r = RUMBLE[name] || RUMBLE.tap;
    if (!pad || device === "touch" || performance.now() - padUsedAt > 120000) return;   // only while the pad is in use
    if (typeof Settings !== "undefined" && Settings.get("rumble") === "off") return;
    const gp = liveActuator(); if (!gp) return;
    try {
      const v = gp.vibrationActuator;
      if (v && v.playEffect) {
        lastRumble = name + " …";
        v.playEffect("dual-rumble", { startDelay: 0, duration: r[0], strongMagnitude: r[1], weakMagnitude: r[2] })
          .then((res) => { lastRumble = name + " " + res; }, (e) => { lastRumble = name + " failed: " + ((e && e.message) || e); });
        return;
      }
      const h = gp.hapticActuators && gp.hapticActuators[0];
      if (h && h.pulse) { h.pulse(Math.max(r[1], r[2]), r[0]); lastRumble = name + " pulse"; return; }
      lastRumble = "no rumble in this browser";
    } catch (e) { lastRumble = name + " error: " + ((e && e.message) || e); }
  }
  // Button names to show the player, for the last thing they used.
  const LABELS = {
    xbox: { jump: "A", run: "RT", act: "X", back: "B", select: "A", pause: "Start", lb: "LB", rb: "RB", move: "Left stick or D-pad" },
    ps: { jump: "✕", run: "R2", act: "□", back: "○", select: "✕", pause: "Options", lb: "L1", rb: "R1", move: "Left stick or D-pad" },
    switch: { jump: "B", run: "ZR", act: "Y", back: "A", select: "B", pause: "+", lb: "L", rb: "R", move: "Left stick or D-pad" },
    kbd: { jump: "Space", run: "Shift", act: "E", back: "Esc", select: "Enter", pause: "Esc", lb: "PgUp", rb: "PgDn", move: "Arrow keys" },
    // on-screen touch buttons (js/touch.js draws the same symbols on its buttons)
    touch: { jump: "⤒", hop: "⤒", act: "✋", back: "✕", select: "Tap", pause: "Ⅱ", lb: "", rb: "", move: "Thumbstick" },
  };
  const labels = () => LABELS[device === "pad" ? padType : device === "touch" ? "touch" : "kbd"];
  function refreshHints() {
    const L = labels(), pad = device === "pad";
    document.body.dataset.dev = pad ? padType : device === "touch" ? "touch" : "kbd";
    document.body.classList.toggle("touch", device === "touch");
    const help = pad
      ? `${L.move}: move · ${L.jump}: jump (hold for higher) · ${L.act}: talk · ${L.pause}: pause`
      : device === "touch" ? "Thumbstick: move · ⤒ jump · ✋ talk · Ⅱ pause"
      : "Arrow keys or A/D: move · Space: jump (hold for higher) · E: talk · Esc: pause";
    document.querySelectorAll(".lv-help").forEach((el) => (el.textContent = help));
    document.querySelectorAll("[data-glyph]").forEach((el) => (el.textContent = L[el.dataset.glyph] || ""));
    const ph = document.getElementById("pad-hint");
    if (ph) ph.hidden = !pad;
    document.dispatchEvent(new CustomEvent("inputdevice", { detail: { device, pad: padType } }));
  }
  function overlayOpen() {
    const vis = (id) => { const el = document.getElementById(id); return el && !el.hidden; };
    return vis("cl-card") || vis("wwj-report") || vis("vg-close") || vis("vg-credits") || vis("vg-pause") || vis("vg-shop") || vis("vg-end") || vis("vg-chooser") || vis("vg-confirm") || vis("lv-pause") || vis("lv-end") || vis("st-pause") || vis("st-reader") || vis("st-confirm") || vis("options-screen");
  }
  // the save journals' screens sit on the title (js/journal-ui.js); while one is open the title list is not in charge
  const jrOpen = () => !!document.querySelector("#jr-layer:not([hidden])");
  function key(k, code) { document.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: code || "", bubbles: true })); }
  // The menu that has the controller right now (the topmost visible one).
  // A confirm dialog always wins; otherwise the last open menu in page order.
  const SCOPES = "#wwj-chapters:not([hidden]), #vg-chooser:not([hidden]), #vg-close:not([hidden]), #vg-credits:not([hidden]), #vg-end:not([hidden]), #vg-shop:not([hidden]), #vg-pause:not([hidden]), #lv-pause:not([hidden]), #lv-end:not([hidden]), #st-pause:not([hidden]), #st-reader:not([hidden]), " +
    "#creator-screen:not([hidden]) .cr-panel:not([hidden]), #options-screen:not([hidden]) .options-panel, #title-screen:not([hidden]) .menu, #jr-layer:not([hidden]) .jr-screen:not([hidden])";
  function scopeEl() {
    const c = document.querySelector("#cl-card:not([hidden]), #wwj-report:not([hidden]), #st-confirm:not([hidden]), #vg-confirm:not([hidden]), #jr-confirm:not([hidden])");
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
    // a control can name where a direction goes: data-nav-up="sel1 || sel2" (first visible match wins), "none" stays put
    const hook = cur.dataset && cur.dataset["nav" + d[0].toUpperCase() + d.slice(1)];
    if (hook) {
      if (hook === "none") return;
      for (const sel of hook.split("||")) { const t = document.querySelector(sel.trim()); if (t && t.offsetParent !== null) { t.focus(); if (t.scrollIntoView) t.scrollIntoView({ block: "nearest" }); return; } }
    }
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
    // only a text that is showing and can still move that way; the button rail of a screen (data-rail) always moves focus
    const sc = (d === "up" || d === "down") && !(el && el.closest && el.closest("[data-rail]")) &&
      [...(scopeEl() ? scopeEl().querySelectorAll("[data-scroll]") : [])].find((s) => s.offsetParent !== null && s.scrollHeight > s.clientHeight + 4);
    if (sc) { const y0 = sc.scrollTop; sc.scrollTop += d === "down" ? 70 : -70; if (sc.scrollTop !== y0) return; }   // at the end, move between buttons
    if ((d === "left" || d === "right") && adjust(el, d === "right" ? 1 : -1)) return;
    moveFocus(d);
  }
  let holdEl = null;
  function menuInput(s, edge, now) {
    // the logo loading screen is up: buttons skip what's left of the logo intro and never reach the menu under it
    if (window.LogoLoader && LogoLoader.busy()) { if (edge.jump || edge.back || edge.pause) LogoLoader.skip(); return; }
    const titleMenu = !document.getElementById("title-screen").hidden && !jrOpen();
    // hold-to-confirm buttons (erase a journal): A held down fills them, letting go stops
    if (holdEl && !s.jump) { holdEl.dispatchEvent(new CustomEvent("holdend")); holdEl = null; }
    if (edge.jump && document.activeElement && document.activeElement.dataset && document.activeElement.dataset.hold != null) {
      holdEl = document.activeElement; holdEl.dispatchEvent(new CustomEvent("holdstart")); edge.jump = false;
    }
    if (jrOpen() && (edge.bx || edge.by || edge.pause)) {          // name keyboard: X deletes, Y picks a name, Menu is done
      document.dispatchEvent(new CustomEvent("padbtn", { detail: edge.bx ? "x" : edge.by ? "y" : "menu" }));
      edge.pause = false;
    }
    const dirs = ["up", "down", "left", "right"].filter((d) => s[d]);
    const dir = dirs[0] || null;
    const newPress = dir && dir !== menuDir;          // a new direction, not a wobble while holding one
    menuDir = dir;
    const fire = dir && (newPress || now > repeatAt);
    if (fire) {
      // one step per press; holding repeats only after a pause, and not too fast
      repeatAt = now + (newPress ? 500 : 230);
      const d = dir;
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
    if (edge.back || edge.pause) {          // B goes back; X and Y do nothing in menus
      if (titleMenu && edge.pause) key("Enter");
      else key("Escape", edge.pause && !edge.back ? "PadStart" : "");     // Start is told apart, so the village pause can always resume on it
    }
    if (edge.lb || edge.rb) page(edge.rb ? 1 : -1);
  }
  // LB / RB (and PgUp / PgDn) page through a long text like the chapter page.
  function page(dir) {
    const sc0 = scopeEl();   // menus with tabs (Options, the village pause menu): LB / RB switch tabs
    if (sc0 && sc0.closest("[data-tabs]")) { sc0.closest("[data-tabs]").dispatchEvent(new CustomEvent("tabpage", { detail: dir })); return; }
    const sc = scopeEl() && scopeEl().querySelector("[data-scroll]");
    if (sc) sc.scrollTop += dir * (sc.clientHeight - 40);
  }
  // Keyboard arrows get the same navigation in menus (not in the title list or text boxes).
  document.addEventListener("keydown", (e) => {
    if (!e.isTrusted || gameMode() && !overlayOpen()) return;
    if (e.key === "PageDown" || e.key === "PageUp") { page(e.key === "PageDown" ? 1 : -1); e.preventDefault(); return; }
    const d = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key];
    if (!d || (!document.getElementById("title-screen").hidden && !jrOpen())) return;
    const el = document.activeElement;
    if (el && el.tagName === "INPUT" && el.type === "text") return;
    if (!focusables().length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    navigate(d);
  }, true);
  // Show a strong focus ring while a controller or the keyboard is in use.
  let lastDev = "";
  function setDevice(dv) {
    if (dv !== "mouse") device = dv;          // nudging the mouse doesn't switch the button prompts away from the pad
    document.body.classList.toggle("nav-pad", dv !== "mouse");
    const tag = device + padType;
    if (tag !== lastDev) { lastDev = tag; refreshHints(); }
  }
  window.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && (e.movementX || e.movementY)) { if (device === "touch") device = "kbd"; setDevice("mouse"); } });
  function poll(now) {
    const s = readPad();
    if (!s) { for (const k in padHeld) { if (padHeld[k]) held[k] = false; padHeld[k] = false; } return; }
    const edge = {};
    for (const k of Object.keys(s)) { edge[k] = s[k] && !prev[k]; prev[k] = s[k]; }
    if (Object.values(edge).some(Boolean) || (device !== "pad" && Math.hypot(analog.x, analog.y) > 0.75)) setDevice("pad");
    if (Object.values(s).some(Boolean) || Math.hypot(analog.x, analog.y) > 0.3) padUsedAt = now || performance.now();
    if (window.Privacy && Privacy.isOpen()) { Privacy.pad(s, edge, now); return; }     // the privacy policy card is over everything
    if (gameMode() && !overlayOpen()) {
      for (const k of ["left", "right", "up", "down", "jump", "act", "hop", "run"]) {
        if (edge[k]) queue.add(k);
        if (padHeld[k] && !s[k]) held[k] = false;
        if (s[k]) held[k] = true;
        padHeld[k] = s[k];
      }
      if (s.up && edge.up) queue.add("jump");
      if (edge.pause) queue.add("pause");
      if (edge.map) queue.add("map");
      if (edge.rb) queue.add("zin");            // bumpers zoom the village map
      if (edge.lb) queue.add("zout");
      if (edge.back) queue.add("back");         // B alone, and X and Y alone (village map: close, find Mary, find the goal)
      if (edge.bx) queue.add("padx");
      if (edge.by) queue.add("pady");
    } else {
      menuInput(s, edge, now);
    }
  }
  // One bad frame must never stop the controller for good: before, any error inside poll() ended this loop
  // and the pad went dead until a reload. Now the error is reported once and the next frame polls again.
  let pollErr = 0;
  (function loop(t) {
    requestAnimationFrame(loop);
    try { poll(t); } catch (e) { if (!pollErr++) { console.error("gamepad poll", e); try { if (window.Sentry) Sentry.captureException(e); } catch (_) {} } }
  })(0);
  // Some browsers only list a pad after this event has a listener, and a pad that wakes up should be picked up at once.
  window.addEventListener("gamepadconnected", (e) => { const g = e.gamepad; if (g) { delete rest[g.index]; if (activeIdx < 0) activeIdx = g.index; } });
  window.addEventListener("gamepaddisconnected", (e) => { const g = e.gamepad; if (g && g.index === activeIdx) activeIdx = -1; });
  // Controller readout anywhere (title, menus): F3 or ` shows what each pad reports, so a pad that "does nothing" can be checked.
  // (In the village the FPS panel already shows the same text.)
  let dbgEl = null, dbgT = 0;
  document.addEventListener("keydown", (e) => {
    if (e.key !== "F3" && e.key !== "`") return;
    if (typeof VG !== "undefined" && VG.isRunning && VG.isRunning()) return;
    e.preventDefault();
    if (!dbgEl) { dbgEl = document.createElement("pre"); dbgEl.id = "pad-debug"; dbgEl.style.cssText = "position:fixed;left:8px;top:8px;z-index:99999;margin:0;padding:8px 10px;background:rgba(0,0,0,.78);color:#ffe9a8;font:12px/1.35 monospace;border-radius:8px;pointer-events:none;white-space:pre"; dbgEl.hidden = true; document.body.appendChild(dbgEl); }
    dbgEl.hidden = !dbgEl.hidden;
    clearInterval(dbgT);
    if (!dbgEl.hidden) { const upd = () => { const t = Input.debug(); dbgEl.textContent = "Controllers (F3 hides)\n" + (t.trim().startsWith("stick") ? "no controller seen yet: press a button on it\n" : "") + t; }; upd(); dbgT = setInterval(upd, 150); }
  });

  // ---- touch (the on-screen thumbstick and buttons in js/touch.js feed these)
  const tAxis = { x: 0, y: 0 }, tDir = { left: false, right: false, up: false, down: false };
  const playing = () => gameMode() && !overlayOpen();
  function touchAxis(x, y) {
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    tAxis.x = x; tAxis.y = y;
    // directions with hysteresis, like the pad's stick, so levels (held left/right) and the
    // rhythm game (direction presses) work too
    const ON = 0.45, OFF = 0.2, d = tDir;
    const nd = { left: x < (d.left ? -OFF : -ON), right: x > (d.right ? OFF : ON), up: y < (d.up ? -OFF : -ON), down: y > (d.down ? OFF : ON) };
    for (const k in nd) {
      if (nd[k] && !d[k] && playing()) queue.add(k);
      if (d[k] && !nd[k]) held[k] = false;
      if (nd[k] && playing()) held[k] = true;
      d[k] = nd[k];
    }
  }
  function touchButton(name, down) {
    if (down) setDevice("touch");
    const names = name === "hop" ? ["jump", "hop"] : [name];
    for (const n of names) {
      if (down) queue.add(n);                // every touch-down counts, even if a lift was missed
      if (n in held) held[n] = !!down && playing();
    }
  }
  window.addEventListener("touchstart", () => setDevice("touch"), { capture: true, passive: true });
  setDevice("kbd");

  return {
    held: (n) => !!held[n],
    pressed: (n) => { const had = queue.has(n); queue.delete(n); return had; },
    clear: () => { queue.clear(); Object.keys(held).forEach((k) => (held[k] = false)); Object.keys(keyHeld).forEach((k) => (keyHeld[k] = false)); },
    device: () => device,
    // a pad has been used this session (prompts can show pad buttons even if the mouse was nudged)
    padConnected: () => !!activePad && [...(navigator.getGamepads ? navigator.getGamepads() : [])].some((g) => g && g.connected),
    padGlyph: (n) => (LABELS[padType] || LABELS.xbox)[n] || "",
    glyph: (n) => labels()[n] || "",          // "A", "X", "Space", "E"... for the last device used
    padType: () => padType,                     // "xbox", "ps" or "switch"
    rumble,
    refreshHints,
    setGameMode: (fn) => (gameMode = fn),
    // Free movement for the village: the analog stick when a pad is in use, else the arrow keys.
    // Free movement for the village, read fresh every frame (no latched flags):
    // keys if any are held, otherwise the pad's left stick, otherwise its d-pad.
    // the right stick (village map zoom), with its own deadzone
    axis2: () => { if (!pad) return { x: 0, y: 0 }; const m = Math.hypot(analog2.x, analog2.y); return m > 0.25 ? { x: analog2.x, y: analog2.y } : { x: 0, y: 0 }; },
    touchAxis, touchButton, playing, setTouchGlyph: (n, g) => { LABELS.touch[n] = g; }, inGame: () => gameMode(), menuOpen: () => overlayOpen(),
    axis: () => {
      let x = (keyHeld.right ? 1 : 0) - (keyHeld.left ? 1 : 0), y = (keyHeld.down ? 1 : 0) - (keyHeld.up ? 1 : 0);
      if (!x && !y && (tAxis.x || tAxis.y)) return { x: tAxis.x, y: tAxis.y };
      if (!x && !y && pad) {
        // a second deadzone on top of the stick's own, so a worn stick never walks on its own
        const am = Math.hypot(analog.x, analog.y), DZ = 0.2;
        if (am > DZ) { const k = Math.min(1, (am - DZ) / (1 - DZ)) / am; return { x: analog.x * k, y: analog.y * k }; }
        x = dpad.x; y = dpad.y;
      }
      const m = Math.hypot(x, y); return m > 1 ? { x: x / m, y: y / m } : { x, y };
    },
    // what the pad reports right now, for the F3 readout
    debug: () => {
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
      return pads.map((p) => `${p.index === activeIdx ? "▶" : " "} #${p.index} ${p.mapping || "non-std"} ${p.id.slice(0, 34)}\n   axes ${p.axes.map((v, i) => (rest[p.index] && rest[p.index].off[i] ? "x" : "") + v.toFixed(2)).join(" ")}\n   btn ${p.buttons.map((b, i) => (b.pressed ? i : null)).filter((v) => v != null).join(",") || "-"}`).join("\n")
        + `\n stick ${analog.x.toFixed(2)},${analog.y.toFixed(2)} dpad ${dpad.x},${dpad.y} keys ${Object.keys(keyHeld).filter((k) => keyHeld[k]).join("") || "-"} dev ${device}`
        + `\n rumble ${(() => { const g = liveActuator(); return g && g.vibrationActuator ? (g.vibrationActuator.type || "yes") : g && g.hapticActuators && g.hapticActuators.length ? "pulse" : "none"; })()} · last ${lastRumble}`;
    },
    // While the village runs, View/Back opens the map instead of pausing.
    setMapButton: (on) => { mapButton = !!on; },
  };
})();
