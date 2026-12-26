// The Flight to Egypt (Matthew 2:13-15): the run itself. Joseph takes the child and His mother by night; the player
// guides the cart down three lanes, past what stands on the road, to the border of Egypt.
(() => {
  const $ = (s) => document.querySelector(s), GOAL = 1200, HOME = "./", stage = $("#stage"), R = FlightRig, T = FlightTrack, X = FlightFX, A = FlightSound, W = FlightWorld;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem("wwj.flight." + k); localStorage.setItem("wwj.flight." + k, v); } catch (_) { /* storage off */ } return null; };
  const media = (q) => window.matchMedia ? matchMedia(q) : { matches: false };
  let calm = store("calm") ? store("calm") === "1" : media("(prefers-reduced-motion: reduce)").matches;
  const G = { state: "load", mode: "story", dist: 0, speed: 0, lamps: 0, food: 0, shields: 0, extra: 0, crashes: 0, time: 0, heat: 0, danger: 0, shield: false, magnet: 0, dawn: 0, slow: 1, seen: {} }; let renderer, scene, cam, t = 0, last = 0, camX = 0, shakeT = 9, cw = 0, ch = 0, icons = {}, shownLamps = -1, shownScore = -1, shownDist = -1, hintT = 0, overT = 0, dustT = 0, quality = 0, slowMs = 0, frames = 0;

  // ---- the stage: 9:16, or the whole screen of a tall phone; never stretched
  function size() {
    const w = innerWidth, h = innerHeight, a = Math.max(.44, Math.min(9 / 16, w / h)); ch = Math.min(h, Math.round(w / a)); cw = Math.min(w, Math.round(ch * a)); stage.style.width = cw + "px"; stage.style.height = ch + "px"; stage.classList.toggle("boxed", cw < w - 2); document.documentElement.style.setProperty("--u", Math.min(cw / 100, ch / 178 * 1.06) + "px");
    if (renderer) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [2, 2, 1.5, 1.1, .85][quality])); renderer.setSize(cw, ch, false); cam.aspect = cw / ch; cam.fov = 2 * Math.atan(Math.tan(28 * Math.PI / 180) * .5625 / cam.aspect) * 180 / Math.PI; cam.updateProjectionMatrix(); }
    const wrong = media("(pointer: coarse)").matches && w > h * 1.05; if (wrong) { if (G.state === "play") pause(true); $("#turn").hidden = false; } else if (!$("#turn").hidden) $("#turn").hidden = true;
  }
  const lockUp = () => { try { const o = screen.orientation; if (o && o.lock && media("(pointer: coarse)").matches) { const p = o.lock("portrait"); if (p && p.catch) p.catch(() => {}); } } catch (_) { /* not allowed here */ } };

  // ---- small pictures for the score display, taken from the clay models themselves
  function picture(parts, dir, k) {
    const n = 176, rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, .1, 200), g = new THREE.Group(), box = new THREE.Box3(), v = new THREE.Vector3(...dir).normalize(); parts.forEach((p) => g.add(p)); s.add(g, new THREE.HemisphereLight("#fff2dc", "#a07a58", 2.6)); const d = new THREE.DirectionalLight("#fff0d0", 2.6); d.position.set(3, 6, 5); s.add(d);
    g.updateMatrixWorld(true); box.setFromObject(g); const m = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2; c.position.copy(m).addScaledVector(v, r / Math.sin(12 * Math.PI / 180) * (k || .86)); c.lookAt(m); const old = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, c); const px = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(rt, 0, 0, n, n, px); renderer.setRenderTarget(null); renderer.setClearAlpha(old); rt.dispose();
    const e = document.createElement("canvas"); e.width = e.height = n; const q = e.getContext("2d"), im = q.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = ((n - 1 - y) * n + x) * 4, b = (y * n + x) * 4; for (let i = 0; i < 3; i++) im.data[b + i] = Math.pow(px[a + i] / 255, 1 / 2.2) * 255; im.data[b + 3] = px[a + 3]; } q.putImageData(im, 0, 0); return e.toDataURL();
  }
  const mm = (g, m) => new THREE.Mesh(g, m || FlightKit.mats.clay), P = FlightKit.part, GL = () => FlightKit.mats.glow;

  // ---- screens
  const screens = ["#intro", "#card"]; function show(id) { screens.forEach((s) => { $(s).hidden = s !== id; }); if (id) { const b = $(id).querySelector("button"); if (b) setTimeout(() => b.focus({ preventScroll: true }), 30); } }
  function card(title, body, btns) { $("#c-title").textContent = title; $("#c-body").innerHTML = body; const c = $("#c-btns"); c.textContent = ""; btns.forEach(([label, cls, fn]) => { const b = document.createElement("button"); b.className = cls; b.textContent = label; b.onclick = () => { A.wake(); A.tap(); fn(b); }; c.appendChild(b); }); show("#card"); }
  const clock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"), num = (n) => n.toLocaleString("en-US"), score = () => Math.floor(G.dist * 1.55) + G.lamps * 10 + G.extra;
  // the three collectibles, from Bobby's own pictures
  const IC = (k) => `data/flight/icon_${k}.webp?v=1`, legend = (rows) => `<div class="stats finds">${rows.map(([k, b, a]) => `<div><img src="${IC(k)}" alt=""><b>${b}</b>${a}</div>`).join("")}</div>`, finds = () => legend([["lamp", G.lamps, "Lamps"], ["provisions", G.food, "Provisions"], ["shield", G.shields, "Shields"]]);
  const stats = (rows) => `<div class="stats">${rows.map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join("")}</div>`;
  function best() { const d = +store("best.dist") || 0, s = +store("best.score") || 0; $("#best").textContent = d ? `Best ${num(d)}m, score ${num(s)}` : "How far can you go?"; }
  function fade(fn) { const f = $("#fade"); f.classList.add("on"); setTimeout(() => { fn(); setTimeout(() => f.classList.remove("on"), 60); }, 250); }
  function menu() { G.state = "menu"; A.song(false); G.dist = 6; G.speed = 3.4; G.heat = G.danger = G.dawn = 0; W.setDawn(0); R.reset(); T.reset(5, 1); $("#hud").hidden = true; best(); show("#intro"); }
  function start(mode) {
    lockUp(); fade(() => { A.song(true); Object.assign(G, { state: "play", mode, dist: 0, speed: 9, lamps: 0, food: 0, shields: 0, extra: 0, crashes: 0, time: 0, heat: 0, danger: 0, shield: false, magnet: 0, dawn: 0, slow: 1, ended: false }); camX = 0; overT = 0; W.setDawn(0); R.reset(); T.reset(Date.now() % 99991, mode === "story" ? GOAL : 0); stage.classList.toggle("endless", mode === "endless"); $("#hud").hidden = false; $("#power").hidden = true; shownLamps = shownScore = shownDist = -1; show(null); if (!store("taught")) hint(touch() ? "Swipe left or right to steer" : "Left and right arrows to steer", 3.4); });
  }
  const touch = () => media("(pointer: coarse)").matches;
  function hint(s, secs) { const h = $("#hint"); h.textContent = s; h.classList.add("on"); hintT = secs; }
  function pause(quiet) {
    if (G.state !== "play") return; G.state = "pause"; A.hush(true); const calmT = () => "Reduce motion: " + (calm ? "On" : "Off"), snd = () => "Sound: " + (A.muted ? "Off" : "On"), mus = () => "Music: " + (A.music ? "On" : "Off");
    card("Paused", legend([["lamp", "+10", "Oil lamp"], ["provisions", "+50", "Provisions, and the patrol falls back"], ["shield", "+1", "Shield, takes one crash for you"]]), [["Resume", "clay", resume], ["Start over", "clay sand", () => { A.hush(false); start(G.mode); }], [snd(), "link", (b) => { mute(!A.muted); b.textContent = snd(); }], [mus(), "link", (b) => { A.setMusic(!A.music); b.textContent = mus(); }], [calmT(), "link", (b) => { calm = !calm; store("calm", calm ? "1" : "0"); b.textContent = calmT(); }], ["Leave", "link", () => { A.hush(false); fade(menu); }]]);
  }
  function resume() { if (G.state !== "pause") return; lockUp(); A.hush(false); show(null); G.state = "play"; last = 0; G.slow = Math.min(G.slow, .55); }
  function mute(m) { A.mute(m); stage.classList.toggle("muted", m); }

  // ---- what happens on the road
  const shake = () => { if (!calm) shakeT = 0; };
  function buzz(ms) { try { if (navigator.vibrate && (typeof Settings === "undefined" || Settings.get("rumble") !== "off")) navigator.vibrate(ms); } catch (_) { /* */ } }
  // Nothing on the road stops the cart: it breaks apart and the cart loses speed. The patrol gains on every crash and
  // falls back while the road is clear; three crashes close together and they have caught up.
  const CAUGHT = 3, FALLBACK = 1 / 6;
  function hit(o) {
    const rs = R.S, z = -(o.s - G.dist); T.strike(o); X.smash(o.kind, o.g.position.x, z, o.g.rotation.y, rs.x, G.speed); A.crash(o.kind);
    if (G.shield) { G.shield = false; rs.ward = 1.2; rs.flash = 1.2; A.shatter(); buzz(30); X.shatter(rs.x, rs.y + 1, -.35); return; }
    if (rs.flash > 0) return;
    G.crashes++; rs.flash = .55; R.stumble(); shake(); buzz(45); G.speed *= .55; G.slow = .5; G.danger = Math.min(CAUGHT, G.danger + 1);
    if (G.danger >= CAUGHT - .25) return caught(); if (G.danger > 1.5) hint("The patrol is right behind you!", 1.8);
  }
  function caught() { G.state = "over"; overT = 0; G.ended = true; G.speed *= .6; G.danger = CAUGHT; buzz(70); A.caught(); A.songTo(.35, .3); }
  function overCard() {
    G.state = "end"; $("#hud").hidden = true; const d = Math.floor(G.dist), s = score(); let rec = ""; if (G.mode === "endless") { const bd = +store("best.dist") || 0; if (d > bd) rec = "<p>A new best distance.</p>"; store("best.dist", Math.max(bd, d)); store("best.score", Math.max(+store("best.score") || 0, s)); }
    card("Spotted by Patrol!", stats([["Distance", num(d) + "m"], ["Score", num(s)], ["Time", clock(G.time)]]) + finds() + rec, [["Try Again", "clay", () => start(G.mode)], [G.mode === "story" ? "Endless Mode" : "Story Mode", "clay sand", () => start(G.mode === "story" ? "endless" : "story")], ["Leave", "link", () => fade(menu)]]);
  }
  function winCard() {
    G.state = "end"; $("#hud").hidden = true; store("done", "1"); card("Chapter Complete", stats([["Score", num(score())], ["Time", clock(G.time)]]) + finds() + `<p>“And was there until the death of Herod: that it might be fulfilled which was spoken of the Lord by the prophet, saying, Out of Egypt have I called my son.” <cite>Matthew 2:15</cite></p><p class="note">Scripture tells of the journey by night. The cart, the patrol and the archway are imagined.</p>`, [["Play Endless Mode", "clay", () => start("endless")], ["Replay", "clay sand", () => start("story")], ["Chapters", "link", home]].slice(0, window.WWJ_SOLO ? 2 : 3));
  }
  function home() { try { sessionStorage.setItem("wwj.chapter", "flight"); } catch (_) { /* */ } location.href = HOME; }
  const hooks = {
    hit, lamp(x, y, z) { G.lamps++; A.lamp(); X.sparkle(x, y + .3, z, 5, 1.6); pop("lamp"); },
    provisions(x, y, z) { G.food++; G.extra += 50; A.water(); buzz(15); X.sparkle(x, y, z, 14, 2.4); G.danger = 0; pop("food"); },
    power(k, x, y, z) { A.power(); X.sparkle(x, y, z, 18, 3); buzz(20); if (k === "shield") { G.shield = true; G.shields++; R.S.ward = 0; R.bubble.visible = true; pop("shield"); } else G.magnet = 8; },
  };
  // the small "+10" over the cart. A line of lamps shares one label that counts up, so the road stays clear to see
  const pops = {}, pv = new THREE.Vector3(); function pop(k) {
    const p = pops[k] || (pops[k] = { e: document.createElement("div"), a: 9, n: 0 }); if (!p.e.parentNode) { p.e.className = "gain"; $("#hud").appendChild(p.e); }
    if (k === "lamp") { p.n = p.a < .6 ? p.n + 10 : 10; p.e.textContent = "+" + p.n; } else p.e.innerHTML = k === "food" ? `<img src="${IC("provisions")}" alt="">+50` : `<img src="${IC("shield")}" alt="">+1 SHIELD`; p.a = 0;
  }
  for (const k of ["provisions", "shield"]) new Image().src = IC(k);
  function floatPops(dt) { let row = 0; for (const k of ["lamp", "food", "shield"]) { const p = pops[k]; if (!p) continue; p.a += dt; const life = k === "lamp" ? .8 : 1.3; if (p.a > life) { p.e.style.opacity = 0; continue; } pv.set(R.S.x, 2.75 + R.S.y * .8, -.6).project(cam); p.e.style.opacity = Math.min(1, (life - p.a) / .3); p.e.style.transform = `translate(${(pv.x * .5 + .5) * cw}px, ${(.5 - pv.y * .5) * ch - (calm || k === "lamp" ? 0 : Math.min(1, p.a / .5) * ch * .02) - row++ * ch * .05}px) translate(-50%, -100%)`; } }
  R.on.jump = () => { A.jump(); X.puff(R.S.x, 0, .5, 5, .9, 4); }; R.on.duck = () => A.duck(); R.on.move = () => A.move(); R.on.slam = () => A.jump(); R.on.land = (hard) => { A.land(hard); X.puff(R.S.x - .7, 0, .3, hard ? 9 : 4, hard ? 1.5 : 1, 5); X.puff(R.S.x + .7, 0, .3, hard ? 9 : 4, hard ? 1.5 : 1, 5); };

  function step(dt) {
    t += dt; const S = R.S, playing = G.state === "play", moving = playing || G.state === "win" || G.state === "over" || G.state === "menu"; if (!moving && G.state !== "end") return;
    if (playing) {
      G.time += dt; const k = Math.min(1, G.dist / (G.mode === "story" ? GOAL : 1700)), aim = 15 + (G.mode === "story" ? 12 : 17) * Math.pow(k, .6), hard = G.mode === "story" ? .02 + .74 * k : Math.min(1, .05 + G.dist / 1300); G.slow = Math.min(1, G.slow + dt * .38); G.speed += (aim * G.slow - G.speed) * Math.min(1, dt * 3.4); T.lay(G.dist, aim, hard, G.shield); A.pace(aim, G.slow); G.danger = Math.max(0, G.danger - dt * FALLBACK); G.magnet = Math.max(0, G.magnet - dt);
      if (!store("taught")) teach(); if (G.mode === "story" && G.dist >= GOAL - 2) { G.state = "win"; overT = 0; G.danger = 0; A.win(); A.songTo(.45, .5); store("taught", "1"); }
    } else if (G.state === "over") { G.speed += (0 - G.speed) * Math.min(1, dt * 7); if ((overT += dt) > 1.25) overCard(); }
    else if (G.state === "win") { overT += dt; G.dawn = Math.min(1, overT / 2.6); W.setDawn(G.dawn); G.speed += (7 - G.speed) * Math.min(1, dt * 1.2); if (overT > 3.6) winCard(); }
    else if (G.state === "end") { if (G.dawn > 0) G.speed += (5 - G.speed) * Math.min(1, dt); else G.speed = 0; }
    G.dist += G.speed * dt; G.heat += ((G.state === "over" || (G.state === "end" && !G.dawn) ? 1.9 : G.danger > 0 ? Math.min(1.5, .4 + .5 * G.danger) : 0) - G.heat) * Math.min(1, dt * 2.2);
    R.update(dt, G.speed, t, calm); T.update(dt, G.dist, t, S, G.magnet > 0, playing, hooks); W.update(G.dist, t, G.mode === "story" && G.state !== "menu" ? GOAL : null);
    if (S.air < 0 && G.speed > 4 && (dustT -= dt * G.speed) < 0) { dustT = 1.7; X.puff(S.x - .74, 0, .62, 2, 1, G.speed * .22); X.puff(S.x + .74, 0, .62, 2, 1, G.speed * .22); }
    // the camera: behind the cart, following most of each lane change, never bouncing with a jump
    if (G.state === "menu") { cam.position.set(-4.6, 2.5, -10.2); cam.lookAt(.1, .55, -.9); } else { camX += (S.x * .62 - camX) * (1 - Math.exp(-dt * (calm ? 5 : 8))); shakeT += dt; const q = shakeT < .28 ? (1 - shakeT / .28) * .055 : 0; cam.position.set(camX + q * Math.sin(shakeT * 80), 4.6 + q * Math.sin(shakeT * 67 + 1), 6.8); cam.lookAt(camX, 1.4, -12); }
    X.update(dt, t, G.heat, cam, G.speed); $("#dusk").style.opacity = (Math.min(1, G.heat) * (.62 + .1 * Math.sin(t * 9))).toFixed(2); A.ride(dt, G.speed, S.air < 0); hud(dt);
  }
  function teach() {
    if (G.seen.up && G.seen.down) { if (G.dist > 400) store("taught", "1"); return; } let near = null; for (const o of T.list) if (o.on && !o.hit && o.s > G.dist && (!near || o.s < near.s)) near = o; if (!near || near.s - G.dist > 24) return;
    if (near.code === "L" && !G.seen.up) { G.seen.up = 1; hint(touch() ? "Swipe up to jump" : "Up arrow to jump", 2.4); } if (near.code === "H" && !G.seen.down) { G.seen.down = 1; hint(touch() ? "Swipe down to duck" : "Down arrow to duck", 2.4); }
  }
  function hud(dt) {
    floatPops(dt);
    if (hintT > 0 && (hintT -= dt) <= 0) $("#hint").classList.remove("on"); if ($("#hud").hidden) return; if (G.lamps !== shownLamps) { if (shownLamps >= 0) { const e = $(".h-lamps"); e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); } shownLamps = G.lamps; $("#n-lamps").textContent = G.lamps; }
    const s = score(), sh = Math.floor(s / 5) * 5; if (sh !== shownScore) { shownScore = sh; $("#n-score").textContent = String(sh).padStart(5, "0").replace(/(\d+)(\d{3})$/, "$1,$2"); }
    const d = Math.floor(G.mode === "story" ? Math.min(G.dist, GOAL) : G.dist); if (d !== shownDist) { shownDist = d; $("#n-dist").textContent = G.mode === "story" ? `${num(d)}m / 1,200m` : num(d) + "m"; if (G.mode === "story") { const k = d / GOAL; $("#fill").style.transform = `scaleX(${k})`; $("#i-cart").style.transform = `translateX(${k * $("#bar").clientWidth}px)`; } }
    $("#i-shield").hidden = !G.shield; const on = G.magnet > 0; $("#power").hidden = !on; if (on) $("#ring").style.strokeDashoffset = 100 - G.magnet / 8 * 100;
  }
  function loop(now) {
    requestAnimationFrame(loop); const raw = last ? (now - last) / 1000 : 1 / 60; last = now; if (G.state === "pause" || !$("#turn").hidden) return; step(Math.min(.045, raw)); renderer.render(scene, cam);
    // if frames run slow for two seconds, ease the load: first the shadows, then the sharpness
    if (raw < .2 && G.state === "play") { slowMs += raw; frames++; if (slowMs > 2) { const fps = frames / slowMs; slowMs = frames = 0; if (fps < 52 && quality < 4) { quality++; W.dir.castShadow = false; if (quality > 2) W.shorten(); size(); } } }
  }

  // ---- hands
  function act(a) { if (G.state === "play") { A.wake(); R.act(a); } }
  let sx = 0, sy = 0, live = false; addEventListener("pointerdown", (e) => { A.wake(); document.body.classList.remove("keys"); if (e.target.closest("button")) return; sx = e.clientX; sy = e.clientY; live = true; }, { passive: true });
  addEventListener("pointermove", (e) => { if (!live) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down"); live = false; sx = e.clientX; sy = e.clientY; }, { passive: true });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { live = false; }, { passive: true }); addEventListener("touchmove", (e) => { if (!e.target.closest(".slab")) e.preventDefault(); }, { passive: false }); addEventListener("contextmenu", (e) => e.preventDefault());
  const KEYS = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", " ": "up", ArrowDown: "down", s: "down", S: "down" };
  function menuKey(a) { const c = screens.map($).find((s) => !s.hidden); if (!c) return; document.body.classList.add("keys"); const b = [...c.querySelectorAll("button")], i = b.indexOf(document.activeElement); const n = a === "up" || a === "left" ? i - 1 : i + 1; b[(n + b.length) % b.length].focus(); }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key; A.wake(); if (k === "p" || k === "P" || k === "Escape" || k === "GoBack" || k === "MediaPlayPause") { e.preventDefault(); if (e.repeat) return; if (G.state === "play") pause(); else if (G.state === "pause") resume(); return; } if (k === "m" || k === "M") { mute(!A.muted); return; }
    if (G.state === "play") { if (KEYS[k]) { e.preventDefault(); if (!e.repeat) act(KEYS[k]); } return; } if (k === " " || k === "Enter") { document.body.classList.add("keys"); if (document.activeElement.tagName !== "BUTTON") { e.preventDefault(); const c = screens.map($).find((s) => !s.hidden); if (c) c.querySelector("button").click(); } } else if (KEYS[k] && k.length > 1) { e.preventDefault(); menuKey(KEYS[k]); }
  });
  let padWas = {}; function pad() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return; const b = (i) => g.buttons[i] && g.buttons[i].pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, n = { left: b(14) || x < -.55, right: b(15) || x > .55, up: b(12) || y < -.55, down: b(13) || y > .55, a: b(0), b: b(1), start: b(9) }; for (const k in n) { if (n[k] && !padWas[k]) { A.wake(); if (k === "start") { G.state === "play" ? pause() : resume(); } else if (G.state === "play") act(k === "a" ? "up" : k === "b" ? "down" : k); else if (k === "a") { const f = document.activeElement; if (f && f.tagName === "BUTTON") f.click(); } else if (k !== "b") menuKey(k); } } padWas = n; }
  setInterval(pad, 16);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); A.sleep(document.hidden); }); addEventListener("resize", size); addEventListener("orientationchange", () => setTimeout(size, 120));
  $("#b-pause").onclick = () => pause(); $("#b-mute").onclick = () => { A.wake(); mute(!A.muted); }; $("#intro").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (!b) return; A.wake(); A.tap(); b.dataset.go === "home" ? home() : start(b.dataset.go); });

  async function boot() {
    size(); stage.classList.toggle("muted", A.muted); if (window.WWJ_SOLO) $("[data-go=home]").hidden = true;   // a copy played on its own has no chapter list
    try {
      renderer = new THREE.WebGLRenderer({ canvas: $("#gl"), antialias: true, powerPreference: "high-performance" }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor("#2C3A47");
      scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(56, 9 / 16, .3, 260); scene.add(cam); await FlightKit.load((k) => { $("#lfill").style.transform = `scaleX(${Math.max(.03, k * .9)})`; });
      const S1 = P("pickup_guiding_light", null).glow; icons.magnet = picture([mm(S1, GL())], [0, 0, 1], .8); const A1 = P("env_egypt_border_arch", "arch").clay; icons.arch = picture([mm(A1)], [-.25, .12, 1], .82);
      W.init(scene); R.init(scene); T.init(scene); X.init(scene); { const r = R.root, par = r.parent; R.update(.016, 0, 0, true); const bl = r.children[0]; icons.cart = picture([r], [1, .22, .3], .5); par.add(r); }
      $("#i-power").src = icons.magnet; $("#i-arch").src = icons.arch; $("#i-cart").src = icons.cart; size(); menu(); step(.016); renderer.compile(scene, cam); renderer.render(scene, cam); $("#lfill").style.transform = "scaleX(1)"; setTimeout(() => $("#loading").classList.add("off"), 250); A.load(); requestAnimationFrame(loop);
    } catch (e) { $("#lmsg").hidden = false; $("#lmsg").textContent = "The road could not be loaded. Check your connection and open the chapter again."; console.error(e); }
  }
  window.FlightGame = { G, step, act, start, pause, resume, menu, draw: () => renderer.render(scene, cam), info: () => renderer.info.render, get cam() { return cam; }, setCalm(v) { calm = v; }, get quality() { return quality; } };
  boot();
})();
