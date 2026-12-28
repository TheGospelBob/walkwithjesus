// The Flight to Egypt (Matthew 2:13-15): the run itself. Joseph takes the child and His mother by night; the player
// guides the cart down three lanes, past what stands on the road, to the border of Egypt.
(() => {
  const $ = (s) => document.querySelector(s), J = FlightRoad, Q = FlightGoals, GOAL = J.LAP, HOME = "./", stage = $("#stage"), R = FlightRig, T = FlightTrack, X = FlightFX, A = FlightSound, W = FlightWorld, I = FlightTitle;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem("wwj.flight." + k); localStorage.setItem("wwj.flight." + k, v); } catch (_) { /* storage off */ } return null; };
  const media = (q) => window.matchMedia ? matchMedia(q) : { matches: false };
  let calm = store("calm") ? store("calm") === "1" : media("(prefers-reduced-motion: reduce)").matches;
  const G = { state: "load", mode: "story", dist: 0, speed: 0, lamps: 0, food: 0, shields: 0, extra: 0, crashes: 0, time: 0, heat: 0, danger: 0, shield: 0, magnet: 0, dawn: 0, slow: 1, seen: {}, leg: 0, streak: 0, mult: 1, lampPts: 0, clean: 0, close: 0, unbanked: 0, snap: null, stop: 0 }; let renderer, scene, cam, t = 0, last = 0, camX = 0, shakeT = 9, cw = 0, ch = 0, icons = {}, shownLamps = -1, shownScore = -1, shownDist = -1, hintT = 0, overT = 0, dustT = 0, quality = 0;

  // ---- the stage: 9:16, or the whole screen of a tall phone; never stretched
  let sizedW = 0, sizedH = 0;   // the window size last used: an iPhone can report the old one right after a turn
  function size() {
    const w = sizedW = innerWidth, h = sizedH = innerHeight, a = Math.max(.44, Math.min(9 / 16, w / h)); ch = Math.min(h, Math.round(w / a)); cw = Math.min(w, Math.round(ch * a)); stage.style.width = cw + "px"; stage.style.height = ch + "px"; stage.classList.toggle("boxed", cw < w - 2); stage.classList.toggle("short", cw / ch > .5); document.documentElement.style.setProperty("--u", Math.min(cw / 100, ch / 178 * 1.06) + "px");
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
  const screens = ["#intro", "#card", "#rest"]; function show(id) { screens.forEach((s) => { $(s).hidden = s !== id; }); if (id) { const b = $(id).querySelector("button"); if (b) setTimeout(() => b.focus({ preventScroll: true }), 30); } }
  function card(title, body, btns) { $("#c-title").textContent = title; $("#c-body").innerHTML = body; const c = $("#c-btns"); c.textContent = ""; btns.forEach(([label, cls, fn]) => { const b = document.createElement("button"); b.className = cls; b.textContent = label; b.onclick = () => { A.wake(); A.tap(); fn(b); }; c.appendChild(b); }); show("#card"); }
  const clock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"), num = (n) => n.toLocaleString("en-US"), score = () => Math.floor(Math.max(0, G.dist) * 1.55) + G.lampPts + G.extra;
  // the three collectibles, from Bobby's own pictures
  const IC = (k) => `data/flight/icon_${k}.webp?v=1`, legend = (rows) => `<div class="stats finds">${rows.map(([k, b, a]) => `<div><img src="${IC(k)}" alt=""><b>${b}</b>${a}</div>`).join("")}</div>`, finds = () => legend([["lamp", G.lamps, "Lamps"], ["provisions", G.food, "Provisions"], ["shield", G.shields, "Shields"]]);
  const stats = (rows) => `<div class="stats">${rows.map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join("")}</div>`;
  // goals: a star for each one met
  const STAR = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.4l-6.1 3.4 1.4-6.8L2.2 9.3l6.9-.8z"/></svg>';
  const goals = () => `<ul class="goals">${Q.list().map((g) => `<li class="${g.done ? "done" : ""}">${STAR}<span>${g.text}</span>${g.done || g.n === 1 ? "" : `<i>${num(g.v)}/${num(g.n)}</i>`}</li>`).join("")}</ul>`;
  function goal(id, v) { const s = Q.tell(id, v); if (s) { A.star(); buzz(20); const e = $("#star"); e.innerHTML = STAR + `<span>${s}</span>`; e.classList.add("on"); starT = 2.6; } } let starT = 0;
  // lamps go into the store at the end of a run, however it ends
  function settle() { if (G.unbanked) { Q.add(G.unbanked); G.unbanked = 0; } Q.save(); }
  const banked = () => `<p class="bank"><img src="${IC("lamp")}" alt="">${num(Q.bank)} lamps for your cart</p>`;
  function shop() {
    const body = () => `<p class="bank"><img src="${IC("lamp")}" alt="Lamps">${num(Q.bank)}<span>${STAR}${num(Q.stars)}</span></p><div class="shop">${Q.ITEMS.map((it) => { const o = Q.offer(it), b = o.full ? (it.wear ? (o.worn ? "In use" : "Use") : "Full") : o.locked ? `${STAR}${it.stars}` : `<img src="${IC("lamp")}" alt="">${num(o.cost)}`; return `<div><img src="${it.id === "shield" ? IC("shield") : it.id === "light" ? icons.magnet : icons[it.id]}" alt=""${it.id === "light" ? ' class="dim"' : ""}><p><b>${it.name}</b>${o.full && !it.wear ? o.text : o.locked ? `Needs ${it.stars} stars` : o.text}</p><button data-buy="${it.id}" class="${o.can || (o.full && it.wear) ? "" : "no"}${o.worn ? " worn" : ""}">${b}</button></div>`; }).join("")}</div>`;
    card("Your Cart", body(), [["Done", "clay", () => fade(menu)]]); $("#c-body").onclick = (e) => { const b = e.target.closest("[data-buy]"); if (!b) return; A.wake(); const id = b.dataset.buy; if (Q.press(id)) { A.glow(); dress(); $("#c-body").innerHTML = body(); const n = $(`[data-buy=${id}]`); if (n) n.focus({ preventScroll: true }); } else A.tap(); };
  }
  const dress = () => R.wear(Q.wear.blanket, Q.wear.lamp);
  function best() { const d = +store("best.dist") || 0; $("#n-stars").textContent = num(Q.stars); $("#best").textContent = d ? `Best ${num(d)}m` : ""; }
  function fade(fn) { const f = $("#fade"); f.classList.add("on"); setTimeout(() => { fn(); setTimeout(() => f.classList.remove("on"), 60); }, 250); }
  function menu() { settle(); A.hushVerse(); A.wind(0); G.state = "menu"; A.song(false); G.dist = 6; G.speed = I.SPEED; glide = 1; title(false); G.heat = G.danger = G.dawn = 0; J.ends = false; W.setDawn(0); W.weather(6, 0, 0); R.reset(); dress(); T.reset(5, 1); title(true); $("#hud").hidden = true; $("#intro").classList.remove("go"); $("#hint").classList.remove("on"); $("#plan").classList.remove("on"); best(); show("#intro"); }
  // the title's road, or the run's
  function title(on) { W.gateway(on); I.shown = on; road.visible = !on; R.strolling = on; }
  // leg: a Story run that was caught begins again at the last resting place, with what it had when it left there
  function start(mode, leg) {
    lockUp(); settle();
    // from the title there is no cut: its road dissolves into the run's while the camera glides to its place behind the cart
    const flow = G.state === "menu" && !$("#intro").hidden && !calm; if (flow && $("#intro").classList.contains("go")) return; (flow ? (fn) => fn() : fade)(() => {
      title(false);
      const snap = leg && G.snap ? G.snap : null; A.hushVerse(); A.wind(0); A.song(true); Q.fresh(); Object.assign(G, { state: "play", mode, dist: 0, speed: 9, lamps: 0, food: 0, shields: 0, extra: 0, crashes: 0, time: 0, heat: 0, danger: 0, shield: 0, magnet: 0, dawn: 0, slow: 1, ended: false, leg: 0, streak: 0, mult: 1, lampPts: 0, clean: 0, close: 0, unbanked: 0, told: {} }, snap); if (!snap) G.snap = null; if (flow) { G.dist = I.far % 40; if (G.dist > 6) G.dist -= 40; G.speed = I.SPEED; G.slow = .15; glide = 0; } G.from = G.dist;
      camX = 0; overT = 0; restK = 0; J.ends = mode === "story"; W.setDawn(0); W.weather(G.dist, 0, 0); R.reset(); dress(); T.reset(Date.now() % 99991, mode === "story" ? GOAL : 0, G.dist); stage.classList.toggle("endless", mode === "endless"); $("#hud").hidden = flow; $("#power").hidden = true; shownLamps = shownScore = shownDist = shownMult = -1; if (flow) { $("#intro").classList.add("go"); setTimeout(() => { if (G.state !== "menu" && glide >= 0) $("#intro").hidden = true; }, 420); } else show(null); $("#hint").classList.remove("on"); $("#star").classList.remove("on");
      if (!flow) brief();
    });
  }
  function brief() { if (!store("taught")) hint(touch() ? "Swipe left or right to steer" : "Left and right arrows to steer", 3.4); else { $("#plan").innerHTML = goals(); $("#plan").classList.add("on"); planT = 3.4; } }
  const GLIDE = 2.2, MELT = 1.1, titleCam = new THREE.Vector3(), titleAim = new THREE.Vector3(), soft5 = (k) => k * k * k * (k * (k * 6 - 15) + 10); let glide = 1, road, melt = null;
  const aimAt = new THREE.Vector3(), rp = new THREE.Vector3(); let restK = 0, planT = 0, shownMult = -1, shownShield = -1, shownDusk = "";
  const touch = () => media("(pointer: coarse)").matches;
  function hint(s, secs) { const h = $("#hint"); h.textContent = s; h.classList.add("on"); hintT = secs; }
  function pause(quiet) {
    if (G.state !== "play") return; G.state = "pause"; A.hush(true); const calmT = () => "Reduce motion: " + (calm ? "On" : "Off"), snd = () => "Sound: " + (A.muted ? "Off" : "On"), mus = () => "Music: " + (A.music ? "On" : "Off");
    card("Paused", legend([["lamp", "+10", "Oil lamp"], ["provisions", "+50", "Provisions, and the patrol falls back"], ["shield", "+1", "Shield, takes a crash for you"]]) + goals(), [["Resume", "clay", resume], [G.mode === "story" && G.snap ? "Start from Bethlehem" : "Start over", "clay sand", () => { A.hush(false); start(G.mode); }], [snd(), "link", (b) => { mute(!A.muted); b.textContent = snd(); }], [mus(), "link", (b) => { A.setMusic(!A.music); b.textContent = mus(); }], [calmT(), "link", (b) => { calm = !calm; store("calm", calm ? "1" : "0"); b.textContent = calmT(); }], ["Leave", "link", () => { A.hush(false); fade(menu); }]]);
  }
  function resume() { if (G.state !== "pause") return; lockUp(); A.hush(false); show(null); G.state = "play"; last = 0; G.slow = Math.min(G.slow, .55); }
  function mute(m) { A.mute(m); stage.classList.toggle("muted", m); }

  // ---- what happens on the road
  const shake = () => { if (!calm) shakeT = 0; };
  function buzz(ms) { try { if (navigator.vibrate && (typeof Settings === "undefined" || Settings.get("rumble") !== "off")) navigator.vibrate(ms); } catch (_) { /* */ } }
  // Nothing on the road stops the cart: it breaks apart and the cart loses speed. The patrol gains on every crash and
  // falls back while the road is clear; three crashes close together and they have caught up.
  // In the canyon it falls back more slowly.
  const CAUGHT = 3, FALLBACK = [1 / 6, 1 / 9, 1 / 6];
  // Keep the light burning: lamps gathered without a crash make each one worth more, up to five times
  const LIT = [0, 15, 40, 75, 120];
  function light(n) { G.streak = n; let m = 1; while (m < 5 && n >= LIT[m]) m++; if (m === G.mult) return; if (m > G.mult) { A.glow(); X.sparkle(R.S.x - .8, 1.2 + R.S.y, 1, 10, 1.8); goal("light", m); } G.mult = m; R.warm(m); }
  function hit(o) {
    const rs = R.S, z = -(o.s - G.dist); T.strike(o); if (o.kind === "nose") R.turn(rs.x < -.1 ? 0 : rs.x > .1 ? 2 : Math.random() < .5 ? 0 : 2); if (o.kind === "jars") goal("jars", 1); X.smash(o.kind, o.g.position.x, z, o.g.rotation.y, rs.x, G.speed); A.crash(o.kind === "gap" ? "crates" : o.kind === "nose" ? "boulder" : o.kind);
    if (rs.flash > 0 && !G.shield) return; if (G.shield) { if (rs.flash > 0) return; G.shield--; if (!G.shield) rs.ward = 1.2; rs.flash = 1.2; A.shatter(); buzz(30); X.shatter(rs.x, rs.y + 1, -.35); return; }
    G.crashes++; G.clean = G.dist; light(0); rs.flash = .55; R.stumble(); shake(); buzz(45); G.speed *= .55; G.slow = .5; G.danger = Math.min(CAUGHT, G.danger + 1);
    if (G.danger >= CAUGHT - .25) return caught(); if (G.danger > 1.5) hint("The patrol is right behind you!", 1.8);
  }
  function caught() { G.state = "over"; overT = 0; G.ended = true; G.speed *= .6; G.danger = CAUGHT; buzz(70); A.caught(); A.wind(0); A.songTo(.35, .3); }
  function overCard() {
    G.state = "end"; settle(); $("#hud").hidden = true; const d = Math.floor(G.dist), s = score(); let rec = ""; if (G.mode === "endless") { const bd = +store("best.dist") || 0; if (d > bd) rec = "<p>A new best distance.</p>"; store("best.dist", Math.max(bd, d)); store("best.score", Math.max(+store("best.score") || 0, s)); }
    card("Spotted by Patrol!", stats([["Distance", num(d) + "m"], ["Score", num(s)], ["Time", clock(G.time)]]) + goals() + banked() + rec, [["Try Again", "clay", () => start(G.mode, G.mode === "story" ? G.leg : 0)], ...(G.mode === "story" && G.leg ? [["Start from Bethlehem", "clay sand", () => start("story")]] : []), [G.mode === "story" ? "Endless Mode" : "Story Mode", G.mode === "story" && G.leg ? "link" : "clay sand", () => start(G.mode === "story" ? "endless" : "story")], ["Your Cart", "link", () => { settle(); shop(); }], ["Leave", "link", () => fade(menu)]]);
  }
  function winCard() {
    G.state = "end"; settle(); $("#hud").hidden = true; store("done", "1"); card("Chapter Complete", stats([["Score", num(score())], ["Time", clock(G.time)]]) + goals() + `<p>“And was there until the death of Herod: that it might be fulfilled which was spoken of the Lord by the prophet, saying, Out of Egypt have I called my son.” <cite>Matthew 2:15</cite></p><p class="note">Scripture tells of the journey by night. The cart, the road, the patrol and the archway are imagined.</p>`, [["Choose a chapter", "clay", () => home("fisher")], ["Play Endless Mode", "clay sand", () => start("endless")], ["Replay", "clay sand", () => start("story")], ["Your Cart", "link", shop]].slice(window.WWJ_SOLO ? 1 : 0));
  }
  function home(next) { try { sessionStorage.setItem("wwj.chapter", next || "flight"); if (next) localStorage.setItem("wwj.lastChapter", next); } catch (_) { /* */ } location.href = HOME; }
  const hooks = {
    hit, lamp(x, y, z) { G.lamps++; G.unbanked++; G.lampPts += 10 * G.mult; A.lamp(); X.sparkle(x, y + .3, z, 5, 1.6); pop("lamp", 10 * G.mult); light(G.streak + 1); goal("lamps", G.lamps); },
    close() { G.close++; const n = 25 * G.mult; G.extra += n; A.near(); buzz(12); pop("close", n); goal("close", 1); },
    provisions(x, y, z) { G.food++; G.extra += 50; A.water(); buzz(15); X.sparkle(x, y, z, 14, 2.4); G.danger = 0; pop("food"); goal("food", 1); },
    power(k, x, y, z) { A.power(); X.sparkle(x, y, z, 18, 3); buzz(20); if (k === "shield") { G.shield = 1 + Q.level("shield"); G.shields++; R.S.ward = 0; R.bubble.visible = true; pop("shield"); } else G.magnet = G.magnetFor = 8 + 3 * Q.level("light"); },
  };
  // the small "+10" over the cart. A line of lamps shares one label that counts up, so the road stays clear to see
  const pops = {}, pv = new THREE.Vector3(); function pop(k, n) {
    const p = pops[k] || (pops[k] = { e: document.createElement("div"), a: 9, n: 0 }); if (!p.e.parentNode) { p.e.className = "gain"; $("#hud").appendChild(p.e); }
    if (k === "lamp") { p.n = p.a < .6 ? p.n + n : n; p.e.textContent = "+" + p.n; } else if (k === "close") p.e.textContent = `Close! +${n}`; else p.e.innerHTML = k === "food" ? `<img src="${IC("provisions")}" alt="">+50` : `<img src="${IC("shield")}" alt="">+1 SHIELD`; p.a = 0;
  }
  for (const k of ["provisions", "shield"]) new Image().src = IC(k);
  function floatPops(dt) { let row = 0; for (const k of ["lamp", "close", "food", "shield"]) { const p = pops[k]; if (!p) continue; p.a += dt; const life = k === "lamp" ? .8 : k === "close" ? 1 : 1.3; if (p.a > life) { p.e.style.opacity = 0; continue; } pv.set(R.S.x, 2.75 + R.S.y * .8, -.6).project(cam); p.e.style.opacity = Math.min(1, (life - p.a) / .3); p.e.style.transform = `translate(${(pv.x * .5 + .5) * cw}px, ${(.5 - pv.y * .5) * ch - (calm || k === "lamp" ? 0 : Math.min(1, p.a / .5) * ch * .02) - row++ * ch * .05}px) translate(-50%, -100%)`; } }
  R.on.jump = () => { A.jump(); X.puff(R.S.x, 0, .5, 5, .9, 4); }; R.on.duck = () => A.duck(); R.on.move = () => { A.move(); if (G.state === "play") T.dodge(G.dist, R.S.prevLane, G.speed); }; R.on.slam = () => A.jump(); R.on.land = (hard) => { A.land(hard); X.puff(R.S.x - .7, 0, .3, hard ? 9 : 4, hard ? 1.5 : 1, 5); X.puff(R.S.x + .7, 0, .3, hard ? 9 : 4, hard ? 1.5 : 1, 5); };

  function step(dt) {
    t += dt; const S = R.S, playing = G.state === "play", moving = playing || G.state === "win" || G.state === "over" || G.state === "menu" || G.state === "rest"; if (!moving && G.state !== "end") return;
    if (playing) {
      G.time += dt; const story = G.mode === "story", L = J.legs[G.leg], q = Math.min(1, J.on(G.dist) % J.LEG / J.LEG), gale = J.storm(G.dist);
      const aim = story ? L.speed[0] + L.speed[1] * Math.pow(q, .7) : 15 + 17 * Math.pow(Math.min(1, Math.max(0, G.dist) / 1700), .6), hard = (story ? L.hard[0] + L.hard[1] * q : Math.min(1, .05 + G.dist / 1300)) * (1 - .35 * gale);
      G.slow = Math.min(1, G.slow + dt * .38); G.speed += (aim * G.slow - G.speed) * Math.min(1, dt * 3.4); T.lay(G.dist, aim, hard, G.shield); A.pace(aim, G.slow); A.wind(gale); G.danger = Math.max(0, G.danger - dt * FALLBACK[J.leg(G.dist)]); G.magnet = Math.max(0, G.magnet - dt); sights();
      if (!store("taught")) teach(); if (story && G.leg < 2 && G.dist >= (G.leg + 1) * J.LEG - 17) { G.state = "rest"; G.stop = (G.leg + 1) * J.LEG; G.danger = 0; overT = 0; A.wind(0); A.songTo(.38, .8); } else if (story && G.dist >= GOAL - 2) { G.state = "win"; overT = 0; G.danger = 0; goal("far", GOAL); A.win(); A.songTo(.45, .5); store("taught", "1"); }
    } else if (G.state === "rest") { const left = G.stop - G.dist; G.speed = Math.min(G.speed, Math.max(0, left * 1.7)); if (left < .15) { G.speed = 0; if (!overT) { overT = 1; restCard(); } }
    } else if (G.state === "over") { G.speed += (0 - G.speed) * Math.min(1, dt * 7); if ((overT += dt) > 1.25) overCard(); }
    else if (G.state === "win") { overT += dt; G.dawn = Math.min(1, overT / 2.6); W.setDawn(G.dawn); G.speed += (7 - G.speed) * Math.min(1, dt * 1.2); if (overT > 3.6) winCard(); }
    else if (G.state === "end") { if (G.dawn > 0) G.speed += (5 - G.speed) * Math.min(1, dt); else G.speed = 0; }
    G.dist += G.speed * dt; G.heat += ((G.state === "over" || (G.state === "end" && !G.dawn) ? 1.9 : G.danger > 0 ? Math.min(1.5, .4 + .5 * G.danger) : playing && J.leg(G.dist) === 1 ? .3 : 0) - G.heat) * Math.min(1, dt * 2.2);
    if (G.state === "menu" || glide < 1) I.go(G.speed * dt);
    W.weather(G.dist, dt, G.state === "menu" ? 0 : J.storm(G.dist)); X.blow(dt, G.state === "menu" ? 0 : J.storm(G.dist), G.speed, calm); R.update(dt, G.speed, t, calm); T.update(dt, G.dist, t, S, G.magnet > 0, playing, hooks); I.update(t, calm); W.update(G.state === "menu" ? I.far : G.dist, t, archAt());
    if (S.air < 0 && G.speed > 4 && (dustT -= dt * G.speed) < 0) { dustT = 1.7; X.puff(S.x - .74, 0, .62, 2, 1, G.speed * .22); X.puff(S.x + .74, 0, .62, 2, 1, G.speed * .22); }
    // the camera: behind the cart, following most of each lane change, never bouncing with a jump
    if (G.state === "menu") { I.view(cam.position, aimAt, t, calm, cam.aspect); cam.lookAt(aimAt); } else { camX += (S.x * .62 - camX) * (1 - Math.exp(-dt * (calm ? 5 : 8))); shakeT += dt; const q = shakeT < .28 ? (1 - shakeT / .28) * .055 : 0; cam.position.set(camX + q * Math.sin(shakeT * 80), 4.6 + q * Math.sin(shakeT * 67 + 1), 6.8); aimAt.set(camX, 1.4, -12);
      // at a resting place the view drifts slowly round to the camp, and back as the cart sets off; Reduce motion leaves it still
      restK += ((G.state === "rest" && overT && !calm ? 1 : 0) - restK) * (1 - Math.exp(-dt * (G.state === "rest" ? 1.1 : 2.6))); if (restK > .001) { cam.position.lerp(rp.set(-3.6, 4.0, 8.6), restK); aimAt.lerp(rp.set(2.9, -3.2, -7), restK); }
      if (glide < 1) { glide = Math.min(1, glide + dt / GLIDE); const k = soft5(glide); I.view(titleCam, titleAim, t, calm, cam.aspect); cam.position.lerpVectors(titleCam, rp.copy(cam.position), k); aimAt.lerpVectors(titleAim, rp.copy(aimAt), k); if (glide === 1 && playing) { $("#hud").hidden = false; brief(); } }
      cam.lookAt(aimAt); }
    X.update(dt, t, G.heat, cam, G.speed); { const o = (Math.min(1, G.heat) * (.62 + .1 * Math.sin(t * 9))).toFixed(2); if (o !== shownDusk) $("#dusk").style.opacity = shownDusk = o; } A.ride(dt, G.speed, S.air < 0); hud(dt);
  }
  // a word before each new sight, and the goals that belong to it
  function sights() {
    const d = J.on(G.dist), o = Math.floor(G.dist / J.LAP), say = (k, at, words) => { const id = k + o; if (!G.told[id] && d >= at && d < at + 30) { G.told[id] = 1; hint(words, 2.2); } };
    say("fork", J.FORK - 70, "The road divides. Pick a side!"); say("canyon", J.LEG + 26, "The patrol is close in the canyon"); say("bridge", J.BRIDGE - 60, "Rope bridge! Jump the gaps"); say("storm", J.STORM[0] - 10, "Sandstorm! Follow the lamps");
    for (const [k, a, b] of [["bridge", J.BRIDGE + 2, J.BRIDGE + 40], ["storm", J.STORM[0], J.STORM[1]]]) { if (d >= a && d < a + 20 && G.told[k + "@" + o] === undefined) G.told[k + "@" + o] = G.crashes; if (d >= b && d < b + 20 && G.told[k + "@" + o] === G.crashes) { G.told[k + "@" + o] = -1; goal(k, 1); } }
    const m = Math.floor(G.dist / 10); if (m !== G.tens) { G.tens = m; goal("clean", G.dist - Math.max(G.clean, G.from)); goal("far", G.dist); }
  }
  // between the legs: the cart stands by a small camp while Hope reads
  const RESTS = [
    { head: "The hills are behind you", v: "When he arose, he took the young child and his mother by night, and departed into Egypt.", c: "Matthew 2:14", go: "On to the canyon", read: "verse-14" },
    { head: "Out of the canyon", who: "Joseph remembers the angel’s words", v: "…be thou there until I bring thee word: for Herod will seek the young child to destroy him.", c: "Matthew 2:13", go: "Across the desert", read: "verse-13" },
  ];
  function restCard() {
    const r = RESTS[G.leg]; $("#hud").hidden = true; $("#r-head").textContent = r.head; $("#r-who").textContent = r.who || ""; $("#r-who").hidden = !r.who; $("#r-verse").innerHTML = `“${r.v}” <cite>${r.c}</cite>`; const b = $("#r-go"); b.textContent = r.go; b.onclick = () => { if (G.state !== "rest") return; A.wake(); A.tap(); A.hushVerse(); onward(); }; show("#rest"); A.read(r.read);
  }
  function onward() { G.leg++; settle(); const keep = {}; for (const k of ["dist", "lamps", "food", "shields", "extra", "crashes", "time", "shield", "leg", "streak", "mult", "lampPts", "clean", "close"]) keep[k] = G[k]; G.snap = keep; G.state = "play"; G.slow = .5; show(null); $("#hud").hidden = false; A.songTo(1, .6); }
  function teach() {
    if (G.seen.up && G.seen.down) { if (G.dist > 400) store("taught", "1"); return; } let near = null; for (const o of T.list) if (o.on && !o.hit && o.s > G.dist && (!near || o.s < near.s)) near = o; if (!near || near.s - G.dist > 24) return;
    if (near.code === "L" && !G.seen.up) { G.seen.up = 1; hint(touch() ? "Swipe up to jump" : "Up arrow to jump", 2.4); } if (near.code === "H" && !G.seen.down) { G.seen.down = 1; hint(touch() ? "Swipe down to duck" : "Down arrow to duck", 2.4); }
  }
  function hud(dt) {
    floatPops(dt); if (starT > 0 && (starT -= dt) <= 0) $("#star").classList.remove("on"); if (planT > 0 && (planT -= dt) <= 0) $("#plan").classList.remove("on");
    if (hintT > 0 && (hintT -= dt) <= 0) $("#hint").classList.remove("on"); if ($("#hud").hidden) return; if (G.lamps !== shownLamps) { if (shownLamps >= 0) { const e = $(".h-lamps"); e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); } shownLamps = G.lamps; $("#n-lamps").textContent = G.lamps; }
    const s = score(), sh = Math.floor(s / 5) * 5; if (sh !== shownScore) { shownScore = sh; $("#n-score").textContent = String(sh).padStart(5, "0").replace(/(\d+)(\d{3})$/, "$1,$2"); }
    const d = Math.floor(Math.max(0, G.mode === "story" ? Math.min(G.dist, GOAL) : G.dist)); if (d !== shownDist) { shownDist = d; $("#n-dist").textContent = G.mode === "story" ? `${num(d)}m / ${num(GOAL)}m` : num(d) + "m"; if (G.mode === "story") { const k = d / GOAL; $("#fill").style.transform = `scaleX(${k})`; $("#i-cart").style.transform = `translateX(${k * $("#bar").clientWidth}px)`; } }
    { const top = G.mult >= 5 ? 1 : (G.streak - LIT[G.mult - 1]) / (LIT[G.mult] - LIT[G.mult - 1]); if (G.mult !== shownMult) { const e = $("#light"); e.hidden = G.mult < 2; $("#n-light").textContent = "x" + G.mult; e.dataset.m = G.mult; if (shownMult > 0 && G.mult > shownMult) { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); } shownMult = G.mult; } if (G.mult > 1) $("#f-light").style.transform = `scaleX(${top})`; }
    if (G.shield !== shownShield) { shownShield = G.shield; $("#n-shield").textContent = G.shield > 1 ? G.shield : ""; $("#i-shield").hidden = !G.shield; } const on = G.magnet > 0; if ($("#power").hidden === on) $("#power").hidden = !on; if (on) $("#ring").style.strokeDashoffset = 100 - G.magnet / (G.magnetFor || 8) * 100;
  }
  const archAt = () => G.mode === "story" && G.state !== "menu" ? GOAL : null;
  // one frame. While the title melts away, its road is drawn first, kept as a picture, and laid over the run's, fainter each frame
  function draw() {
    const k = glide * GLIDE / MELT; if (G.state === "menu" || k >= 1) { renderer.render(scene, cam); return; }
    const { quad, view } = melt, s = renderer.getDrawingBufferSize(new THREE.Vector2()), u = quad.material.uniforms; if (!u.map.value || u.map.value.image.width !== s.x || u.map.value.image.height !== s.y) { if (u.map.value) u.map.value.dispose(); u.map.value = new THREE.FramebufferTexture(s.x, s.y); }
    const side = (on) => { W.gateway(on); I.shown = on; road.visible = !on; W.update(on ? I.far : G.dist, t, on ? null : archAt()); };
    side(true); renderer.render(scene, cam); renderer.copyFramebufferToTexture(corner, u.map.value); side(false); renderer.render(scene, cam); u.k.value = 1 - soft5(k); renderer.autoClear = false; renderer.render(quad, view); renderer.autoClear = true;
  }
  const corner = new THREE.Vector2();
  function meltAway() {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: null }, k: { value: 1 } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "uniform sampler2D map; uniform float k; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(map, u).rgb, k); }" })); quad.frustumCulled = false; melt = { quad, view: new THREE.Camera() };
  }
  function loop(now) {
    requestAnimationFrame(loop); const raw = last ? (now - last) / 1000 : 1 / 60; last = now; if (innerWidth !== sizedW || innerHeight !== sizedH) size(); if (G.state === "pause" || !$("#turn").hidden) return; step(Math.min(.045, raw)); draw();
    if (G.state === "play") pace.feed(raw * 1000);
  }
  // if frames run slow, ease the load: first the shadows, then the sharpness
  const pace = Pace(5, (q) => { quality = q; W.dir.castShadow = !q; W.shorten(q > 2); size(); });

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
  let padWas = {}; function pad() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return; const b = (i) => g.buttons[i] && g.buttons[i].pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, n = { left: b(14) || x < -.55, right: b(15) || x > .55, up: b(12) || y < -.55, down: b(13) || y > .55, a: b(0), b: b(1), start: b(9) }; for (const k in n) { if (n[k] && !padWas[k]) { A.wake(); if (k === "start") { G.state === "play" ? pause() : resume(); } else if (G.state === "play") act(k === "a" ? "up" : k === "b" ? "down" : k); else if (k === "a") { const f = document.activeElement; if (f && f.tagName === "BUTTON" && f.offsetParent) f.click(); else { const c = screens.map($).find((s) => !s.hidden), q = c && c.querySelector("button"); if (q) q.click(); } } else if (k !== "b") menuKey(k); } } padWas = n; }
  setInterval(pad, 16);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); A.sleep(document.hidden); }); addEventListener("resize", size); addEventListener("orientationchange", () => setTimeout(size, 120));
  $("#b-pause").onclick = () => pause(); $("#b-mute").onclick = () => { A.wake(); mute(!A.muted); }; $("#intro").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (!b) return; A.wake(); A.tap(); b.dataset.go === "home" ? home() : b.dataset.go === "cart" ? shop() : start(b.dataset.go); });

  // The canyon, the desert and the sights along the way are sent to the graphics chip the first time they are drawn, up to
  // 12 MB at once, which was a small stop just after setting off and again at each new land. So everything is drawn once
  // into a corner of the picture while the loading screen is still up. A hidden lamp stays hidden: lamps are part of every shader.
  function warmUp() {
    const put = [], lands = new THREE.Group(), lit = (o) => { let l = false; o.traverse((n) => { if (n.isLight) l = true; }); return l; };
    try {
      scene.traverse((o) => { for (const [k, v, on] of [["visible", true, !o.visible && !lit(o)], ["frustumCulled", false, o.frustumCulled]]) if (on) { put.push([o, k]); o[k] = v; } });
      for (const g of W.shapes()) { const m = mm(g); m.frustumCulled = false; lands.add(m); } scene.add(lands);          // every kind of land, not only the first stretch's
      renderer.setScissorTest(true); renderer.setScissor(0, 0, 32, 32); renderer.render(scene, cam);
    } catch (e) { console.warn("warm-up", e); }
    finally { renderer.setScissorTest(false); scene.remove(lands); for (const [o, k] of put) o[k] = k !== "visible"; }
  }
  async function boot() {
    size(); stage.classList.toggle("muted", A.muted); if (window.WWJ_SOLO) $("[data-go=home]").hidden = true;   // a copy played on its own has no chapter list
    try {
      renderer = new THREE.WebGLRenderer({ canvas: $("#gl"), antialias: true, powerPreference: "high-performance" }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor("#2C3A47");
      scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(56, 9 / 16, .3, 260); scene.add(cam); await FlightKit.load((k) => { $("#lfill").style.transform = `scaleX(${Math.max(.03, k * .9)})`; });
      const S1 = P("pickup_guiding_light", null).glow; icons.magnet = picture([mm(S1, GL())], [0, 0, 1], .8); const A1 = P("env_egypt_border_arch", "arch").clay; icons.arch = picture([mm(A1)], [-.25, .12, 1], .82);
      for (const k of ["blue", "red"]) icons[k] = picture([mm(P("cart_extras", "blanket_" + k).clay)], [.25, .3, 1], .8); { const st = P("cart_extras", "lantern_star"); icons.star = picture([mm(st.clay), mm(st.glow, GL())], [.2, .1, 1], .8); }
      W.init(scene); R.init(scene); I.init(scene); road = new THREE.Group(); scene.add(road); T.init(road); for (const l of road.children.filter((c) => c.isLight)) scene.add(l); X.init(scene); { const r = R.root, par = r.parent; R.update(.016, 0, 0, true); const bl = r.children[0]; icons.cart = picture([r], [1, .22, .3], .5); par.add(r); }
      $("#i-power").src = icons.magnet; $("#i-arch").src = icons.arch; $("#i-cart").src = icons.cart; size(); menu(); step(.016); road.visible = true; W.dir.castShadow = false; renderer.compile(scene, cam); W.dir.castShadow = true; renderer.compile(scene, cam); warmUp(); road.visible = false; meltAway(); renderer.compile(melt.quad, melt.view); draw(); $("#lfill").style.transform = "scaleX(1)"; setTimeout(() => $("#loading").classList.add("off"), 250); A.load(); requestAnimationFrame(loop);
    } catch (e) { $("#lmsg").hidden = false; $("#lmsg").innerHTML = 'The road could not be loaded. Check your connection. <button class="clay sand">Try again</button>'; $("#lmsg button").onclick = () => location.reload(); console.error(e); }
  }
  window.FlightGame = { G, shop, onward, step, act, start, pause, resume, menu, draw, get glide() { return glide; }, info: () => renderer.info.render, get cam() { return cam; }, setCalm(v) { calm = v; }, get quality() { return quality; } };
  boot();
})();
