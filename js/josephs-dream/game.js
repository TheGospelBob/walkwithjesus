// Joseph's Dream (Matthew 1:18-25), Chapter 2. Joseph works, walks home at night with a heavy heart, hears the angel of
// the Lord in a dream, and takes Mary home. This file holds the screens, the controls, the saves and the clock; each part
// has its own file. Verses are the King James Version, word for word, and wait for a button.
(() => {
  const $ = (s) => document.querySelector(s), K = JosephKit, A = JosephSound, HOME = window.WWJ_HOME || "./", PARTS = ["work", "night", "dream", "last", "home"], MOD = { work: JosephWork, night: JosephNight, dream: JosephDream, last: JosephLast, home: JosephHome }, F = JosephFinds;
  const NAMES = { work: "The workshop", night: "The walk home", dream: "The dream", last: "The last leg", home: "The morning" }, STAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l5.600 13.200L44 18.500 33 28l3.400 14L24 34.500 11.600 42 15 28 4 18.500l14.400-1.300z"/></svg>';
  const PUFF = '<svg viewBox="0 0 48 32" aria-hidden="true"><path d="M12 28a9 9 0 0 1-1-18 12 12 0 0 1 22-3 10.500 10.500 0 0 1 4 21z"/></svg>';
  // gold: two slips or fewer, perfect: none at all, finds: carvings, streak: the longest run of good moves
  const GOLD = [["yoke", "Yoke"], ["saw", "Saw"], ["plane", "Plane"], ["drill", "Drill"], ["fit", "Table"], ["night", "Lamps"], ["dream", "Clouds"], ["home", "Morning"]];
  const save = Object.assign({ part: "work", best: [], gold: null, perfect: [], finds: [], streak: 0, seen: ["work"], done: false, calm: null, little: 0, far: 0, tune: 0, trail: "", trails: [], dreams: 0 }, (() => { try { return JSON.parse(localStorage.getItem("wwj.joseph")) || {}; } catch (_) { return {}; } })()), keep = () => { try { localStorage.setItem("wwj.joseph", JSON.stringify(save)); } catch (_) { /* storage off */ } };
  const media = (q) => window.matchMedia ? matchMedia(q).matches : false; if (!save.gold) save.gold = save.best.filter((k) => k === "night" || k === "dream");   // stars from before the gold ones
  if (save.calm === null) save.calm = media("(prefers-reduced-motion: reduce)");
  let renderer, cam, scene, last = 0, W = 0, H = 0, ratio = 0, slow = 0, clock = 0, run = 0, device = media("(pointer: coarse)") ? "touch" : "keys", waiting = null, popT = 0, awT = 0, capT = 0, streak = 0, fresh = false;
  const S = { screen: "load", part: "dream", paused: false, talk: false, endless: false }, built = {}, ready = {};

  // ---- what each part may use
  const G = {
    get touch() { return device === "touch"; }, get calm() { return save.calm; }, get part() { return S.screen === "play" ? S.part : null; }, get busy() { return S.talk || S.screen !== "play"; }, hintKind: "", stick: null,
    hint(text, kind, label) { kind = text ? kind || "" : ""; const key = text + kind + device; if (key === G.hinted) return; G.hinted = key; G.hintKind = kind; G.label = label; if (text) $("#h-text").textContent = text; const k = device === "touch" ? "" : kind === "act" ? (device === "pad" ? "A" : "Space") : kind === "work" || (kind === "walk" && S.part !== "dream") ? (device === "pad" ? "Stick" : "← →") : kind === "steer" ? (device === "pad" ? "Stick" : "↑ ↓") : ""; $("#h-key").hidden = !k; $("#h-key").textContent = k; $("#hint").classList.toggle("on", !!text); button(); },
    prog: 0, save, keep, task(name, n, of) { $("#task").hidden = !name; if (!name) return; G.prog = of ? n / of : n; $("#t-name").textContent = name; $("#t-num").textContent = of ? n + " of " + of : ""; $("#t-bar").hidden = !!of; if (!of) $("#t-fill").style.transform = `scaleX(${Math.max(0, Math.min(1, n)).toFixed(3)})`; },
    // how many slips are left before the gold star is out of reach: a star and two dots, beside the task
    ALLOW: 2, slips(n) { const e = $("#tries"); e.hidden = n === null; if (n === null || n === G.slipped) return; G.slipped = n; const left = Math.max(0, G.ALLOW - n); e.className = n > G.ALLOW ? "out" : ""; e.innerHTML = STAR + "<i></i>".repeat(G.ALLOW); [...e.querySelectorAll("i")].forEach((d, i) => { d.className = i < left ? "on" : ""; }); e.setAttribute("aria-label", n > G.ALLOW ? "No gold star this time" : left + " slips left for gold"); },
    left: (n) => n > G.ALLOW ? "" : n === G.ALLOW ? "Last slip for gold" : G.ALLOW - n + " slip left for gold",
    // a short piece of a verse at a quiet moment. It steps aside when the next thing starts; the whole passage is on the end card
    caption(text, ref, voice, low) { G.pieces([text], ref, low); capT = 1e9; if (voice) A.read(...voice); }, uncaption(after) { capT = Math.min(capT, after || 0); if (!after) G.pieces([]); },
    pop(text) { if (!text) return; $("#pop").textContent = text; $("#pop").classList.add("on"); popT = 1.1; },
    pieces(list, ref, low) { const b = $("#pieces"); b.classList.toggle("on", list.length > 0); if (!list.length) return; b.classList.toggle("low", !!low); b.classList.toggle("long", list.join(" ").length > 70); const p = $("#p-text"); p.textContent = ""; list.forEach((s, i) => { const e = document.createElement("span"); e.textContent = (i ? " " : "") + s; if (i === list.length - 1 && !low) e.className = "new"; p.appendChild(e); }); $("#p-ref").textContent = ref || ""; },
    buzz(ms) { try { if (Settings.get("rumble") === "off") return; if (device === "pad") { const g = pads(); if (g && g.vibrationActuator) { const q = g.vibrationActuator.playEffect("dual-rumble", { duration: ms * 3, strongMagnitude: .35, weakMagnitude: .5 }); if (q && q.catch) q.catch(() => {}); } } else if (navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* no buzz here */ } },
    // Endless Dream: how far, how many lifts are left, and the best so far
    run(m, lifts, best) { const e = $("#run"); if (m === null) { e.hidden = true; G.ran = ""; return; } const key = m + "/" + lifts; if (key === G.ran) return; G.ran = key; e.hidden = false; $("#r-num").textContent = m; $("#r-best").textContent = best ? (m > best ? "New best!" : "Best " + best + " m") : ""; $("#r-lifts").innerHTML = PUFF.repeat(lifts); $("#r-lifts").setAttribute("aria-label", lifts + (lifts === 1 ? " lift left" : " lifts left")); },
    // a scene with nothing to do can be skipped
    skip(f) { const b = $("#skip"); b.hidden = !f; b.onclick = f ? () => { A.tap(); f(); } : null; skipper = f; },
    ring(r) { const e = $("#ring"); e.hidden = !r; if (!r) return; e.style.transform = `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px)`; const b = e.lastElementChild; b.style.opacity = r.r > 0 ? 1 : 0; b.style.transform = `translate(-50%,-50%) scale(${(1 + r.r * 2.4).toFixed(3)})`; e.classList.toggle("near", r.r > 0 && r.r < (r.near || .17)); },
    toScreen(v) { const p = v.project(cam); return { x: (p.x * .5 + .5) * W, y: (.5 - p.y * .5) * H }; },
    onPlane(pt, y) { const o = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), d = new THREE.Vector3(pt.x / W * 2 - 1, 1 - pt.y / H * 2, .5).unproject(cam).sub(o); if (Math.abs(d.y) < 1e-4) return null; const t = (y - o.y) / d.y; return t > 0 ? o.addScaledVector(d, t) : null; },
    // where a finger points on an upright sheet at depth z
    onWall(pt, z) { const o = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), d = new THREE.Vector3(pt.x / W * 2 - 1, 1 - pt.y / H * 2, .5).unproject(cam).sub(o); return Math.abs(d.z) < 1e-4 ? null : o.addScaledVector(d, (z - o.z) / d.z); },
    // waits on the game's own clock, so a pause holds it too
    wait: (s) => new Promise((ok) => { timers.push({ at: clock + s, ok, run }); }),
    // a short dip to dark while something changes
    async blink(f) { const me = run; await cover(); if (me === run) { f(); uncover(); } },
    // a clean run, stamped in gold
    gold(id, slips, title, note) {
      const on = slips <= G.ALLOW, best = slips <= (id === "dream" || id === "home" ? 1 : 0); if (on && !save.gold.includes(id)) save.gold.push(id); if (best && !save.perfect.includes(id)) save.perfect.push(id); keep();
      G.award(best ? "gold perfect" : on ? "gold" : "plain", best ? "Perfect!" : title, note + (best ? ": gold star with a sparkle" : on ? ": gold star" : "")); if (best) A.joy(); else if (on) A.gold(); return on;
    },
    golds: (list) => list.filter((k) => save.gold.includes(k)).length,
    award(kind, title, note) { const e = $("#award"); e.className = kind; $("#a-title").textContent = title; $("#a-note").textContent = note || ""; void e.offsetWidth; e.classList.add("on"); awT = kind === "find" ? 2.2 : 1.9; },
    // one run of good moves goes on through the whole chapter, and a slip ends it
    good(quiet) { streak++; if (streak > save.streak) { if (save.streak >= 10 && !fresh) { fresh = true; G.pop("Your longest streak yet!"); } save.streak = streak; } if (!quiet) A.climb(streak); if (streak % 25 === 0 || streak === 10) { G.pop(streak + " in a row!"); A.curl(); } chip(true); },
    miss() { if (streak > 4) A.lost(); if (streak) keep(); streak = 0; fresh = false; chip(); },
    get streak() { return streak; },
    say, next, how,
  };
  let timers = [], skipper = null;
  function chip(bump) { const e = $("#streak"); e.classList.toggle("on", streak > 2); if (streak > 2) $("#k-num").textContent = streak; if (bump) { e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); } }

  // ---- a verse or a line, held until the button is pressed. A part that was left never hears back.
  function say(o) {
    S.talk = true; G.hint(""); const me = run; $("#s-who").textContent = o.who || ""; $("#s-who").hidden = !o.who; $("#s-text").textContent = o.text; $("#s-ref").textContent = o.ref || ""; $("#s-ref").hidden = !o.ref; $("#s-note").textContent = o.note || ""; $("#s-note").hidden = !o.note; $("#s-go").textContent = o.go || "Continue"; $("#s-alt").hidden = !o.alt; $("#s-alt").textContent = o.alt || "";
    $("#say").classList.toggle("how", !!o.how); $("#s-how").innerHTML = o.how || ""; $("#s-how").hidden = !o.how;
    $("#say").hidden = true; void $("#say").offsetWidth; $("#say").hidden = false; focus($(o.alt ? "#s-alt" : "#s-go")); if (o.voice) A.read(...o.voice); else A.page(); const born = performance.now();
    return new Promise((ok) => { waiting = (alt) => { if (performance.now() - born < 350) return; waiting = null; $("#say").hidden = true; S.talk = false; A.hush(); A.tap(); if (me === run) ok(alt ? "alt" : "go"); }; });
  }
  $("#s-go").onclick = () => { if (waiting && !S.paused) waiting(); }; $("#s-alt").onclick = () => { if (waiting && !S.paused) waiting(true); };
  // the card before a game. The hint underneath comes back when it closes
  async function how(id) { const c = JosephHow.CARDS[id], h = [$("#h-text").textContent, G.hintKind, G.label]; await say({ who: c.title, text: c.text, how: JosephHow.html(id, G.touch), go: "Start" }); if (h[1]) G.hint(...h); }
  const focus = (b) => { if (b && device !== "touch") b.focus({ preventScroll: true }); };

  // ---- parts, one after another
  const quiet = () => { run++; timers = []; waiting = null; S.talk = false; A.hush(); A.wind(0); G.run(null); $("#say").hidden = true; G.hint(""); G.pieces([]); G.ring(null); G.task(null); G.slips(null); capT = 0; F.clear(); G.skip(null); awT = 0; $("#award").className = ""; $("#name").classList.remove("on"); MOD.dream.stop(); release(); };
  function prepare(p) { if (p === "last") return prepare("work").then(() => { built.last = built.work; }); return ready[p] || (ready[p] = MOD[p].load(G).then(() => { built[p] = MOD[p].build(); }).catch((e) => { delete ready[p]; throw e; })); }
  async function cover(light) { const f = $("#fade"); f.classList.toggle("light", !!light); f.classList.add("on"); await new Promise((ok) => setTimeout(ok, 600)); }
  const uncover = () => $("#fade").classList.remove("on");
  async function go(p, light, again) {
    S.screen = "between"; await cover(light); quiet(); show(null); const me = run;
    if (!built[p]) { $("#lmsg").hidden = true; $("#loading").classList.remove("gone"); try { await prepare(p); } catch (e) { return trouble(e, () => go(p, light, again)); } $("#loading").classList.add("gone"); } if (me !== run) return;
    S.part = p; S.endless = false; S.screen = "play"; S.paused = false; save.part = p; if (!save.seen.includes(p)) save.seen.push(p); keep(); scene = built[p]; renderer.shadowMap.enabled = !!MOD[p].shadows; warm(scene); $("#hud").hidden = false; MOD[p].start(); A.music(MOD[p].song); A.preload(...(VOICES[p] || [])); last = 0; uncover();
    const n = PARTS[PARTS.indexOf(p) + 1]; if (n) prepare(n).catch(() => {});
    if (!again && p !== "dream") await how(p === "work" ? MOD.work.ORDER[MOD.work.at] : p);   // the clouds have theirs after the angel has spoken
  }
  // the graphics chip gets the whole part ready while the screen is still dark, also what only shows up later (wind, petals, a glow)
  const warmed = new Set(); function warm(s) { if (warmed.has(s)) return; warmed.add(s); try { renderer.compile(s, cam); s.traverse((o) => { for (const m of [].concat(o.material || [])) { for (const k of ["map", "emissiveMap"]) if (m[k] && m[k].isTexture) renderer.initTexture(m[k]); if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) renderer.initTexture(v); } } }); } catch (e) { console.warn(e); } }
  const VOICES = { work: ["v18"], night: ["n19", "n30", "n31", "n32", "n33", "n34", "n35", "i2", "i6", "n20"], dream: ["v20b", "v20c", "v20d", "v20e", "v21a", "v21b", "v21c"], last: [], home: ["v24", "v25"] };
  // ---- Endless Dream, a bonus game over the same clouds. It opens once the story's clouds have been crossed
  const opened = () => save.done || save.seen.includes("last") || save.seen.includes("home");
  const trails = () => `<div class="trails" role="group" aria-label="Glow that follows Joseph">${[{ id: "", name: "No glow", tones: [] }, ...JosephSteps.TRAILS].map((t) => { const on = !t.id || save.trails.includes(t.id), c = t.tones.map((n) => "#" + n.toString(16).padStart(6, "0")); return `<button data-trail="${t.id}" ${on ? "" : "disabled"} aria-pressed="${(save.trail || "") === t.id}"><i style="background:${c.length > 1 ? `linear-gradient(90deg,${c.join(",")})` : "rgba(67,38,26,.16)"}"></i><b>${t.name}</b><small>${on ? (save.trail || "") === t.id ? "Wearing" : "Wear" : t.why}</small></button>`; }).join("")}</div>`;
  function wearing(root) { root.querySelectorAll("[data-trail]").forEach((b) => { b.onclick = () => { A.tap(); save.trail = b.dataset.trail; keep(); root.querySelectorAll("[data-trail]").forEach((q) => { const on = q === b; q.setAttribute("aria-pressed", String(on)); if (!q.disabled) q.querySelector("small").textContent = on ? "Wearing" : "Wear"; }); }; }); }
  const NEXT = () => JosephSteps.TRAILS.find((t) => !save.trails.includes(t.id));
  function lobby(back) {
    JosephSteps.earned(); card("Endless Dream", `<p>The clouds never end, and Joseph runs faster and faster. One lift saves you from a fall, and ${CloudWay.MIDDLE} perfect landings in a row earn another.</p><p class="tally">Best <b>${save.far} m</b> Longest tune <b>${save.tune}</b> Small stars <b>${save.little}</b></p>${trails()}<p class="tiny">A bonus game, imagined. It isn't part of the story in Matthew.</p>`, [["Play", "clay gold", () => { full(); endless(); }], ["Back", "clay sand", back]]); wearing($("#c-body"));
  }
  async function endless() {
    S.screen = "between"; await cover(); quiet(); show(null); const me = run; $("#card").hidden = true; S.part = "dream"; S.endless = true; scene = built.dream; renderer.shadowMap.enabled = false; warm(scene); S.paused = false; $("#hud").hidden = false; S.screen = "play"; MOD.dream.endless(over); A.music("dream"); last = 0; if (me === run) uncover();
  }
  function over(r) {
    if (!S.endless) return; const best = r.far > r.best; if (best) save.far = r.far; save.dreams++; const won = JosephSteps.earned(); keep(); S.screen = "end"; $("#hud").hidden = true; G.hint(""); if (best && r.best) A.joy(); else A.gold();
    const n = NEXT();
    card(best ? "New best!" : "What a run!", `<p class="far"><b>${r.far}</b> m</p><p class="tally">Best <b>${save.far} m</b> Longest tune <b>${r.tune}</b> Small stars <b>${r.little}</b></p>${won.length ? `<p class="won">New glow: ${won.map((t) => t.name).join(", ")}!</p>` : n ? `<p class="tiny">Next glow, ${n.name}: ${n.why}</p>` : ""}${trails()}`, [["Go again", "clay gold", again], ["Done", "clay sand", async () => { S.screen = "between"; await cover(); $("#card").hidden = true; menu(); uncover(); }]]); wearing($("#c-body"));
  }
  // straight back into the clouds, with no wait
  function again() { release(); F.clear(); $("#card").hidden = true; $("#award").className = ""; S.screen = "play"; S.paused = false; $("#hud").hidden = false; MOD.dream.endless(over); last = 0; }
  function next(light) { const n = PARTS[PARTS.indexOf(S.part) + 1]; if (n) go(n, light); else finish(); }
  // what has been earned: gold stars, carvings and the longest streak
  const shelf = () => `<div class="shelf"><div class="golds">${GOLD.map(([k, t]) => `<div class="${save.gold.includes(k) ? "on" : ""}${save.perfect.includes(k) ? " perfect" : ""}">${STAR}${t}</div>`).join("")}</div><div class="finds">${F.LIST.map(([k, t], i) => `<i class="${save.finds.includes(k) ? "on" : ""}" style="--i:${i}" role="img" aria-label="${save.finds.includes(k) ? "Found: wooden " + t : "A carving still to find"}"></i>`).join("")}</div><p>${G.golds(GOLD.map((k) => k[0]))} of 8 gold, ${save.finds.length} of 8 carvings, best streak ${save.streak}</p></div>`;
  // Matthew 1:18-25, King James Version, word for word
  const PASSAGE = [[18, "Now the birth of Jesus Christ was on this wise: When as his mother Mary was espoused to Joseph, before they came together, she was found with child of the Holy Ghost."], [19, "Then Joseph her husband, being a just man, and not willing to make her a public example, was minded to put her away privily."], [20, "But while he thought on these things, behold, the angel of the Lord appeared unto him in a dream, saying, Joseph, thou son of David, fear not to take unto thee Mary thy wife: for that which is conceived in her is of the Holy Ghost."], [21, "And she shall bring forth a son, and thou shalt call his name Jesus: for he shall save his people from their sins."], [22, "Now all this was done, that it might be fulfilled which was spoken of the Lord by the prophet, saying,"], [23, "Behold, a virgin shall be with child, and shall bring forth a son, and they shall call his name Emmanuel, which being interpreted is, God with us."], [24, "Then Joseph being raised from sleep did as the angel of the Lord had bidden him, and took unto him his wife:"], [25, "And knew her not till she had brought forth her firstborn son: and he called his name Jesus."]];
  function finish() {
    save.done = true; save.part = "work"; keep(); S.screen = "end"; $("#hud").hidden = true;
    card("Joseph's Dream", shelf() + `<div class="passage"><h3>From Scripture: Matthew 1:18-25 <button id="p-hear" class="clay sand">Hear Hope read it</button></h3>${PASSAGE.map(([n, t]) => `<p><sup>${n}</sup> ${t}</p>`).join("")}</div>` + "<p class=\"imagined\"><b>Imagined for the game:</b> the yoke and the table with its story, the lamps, his house and how he lay down, the neighbors and their walk, the flowers, the carvings, and how the dream looks (the opening wall, the clouds, the wings). Matthew does not name this angel, and he does not say that the verses from Luke and Isaiah were on Joseph's mind.</p>", [["Choose a chapter", "clay gold", () => leave("flight")], ["Endless Dream", "clay sand", () => { A.hush(); full(); endless(); }], ["Play again", "clay sand", () => { MOD.work.at = 0; go("work"); }]]); $("#card").classList.add("tall");
    let on = false; $("#p-hear").onclick = (e) => { on = !on; A.wake(); if (on) A.read("passage"); else A.hush(); e.target.textContent = on ? "Stop" : "Hear Hope read it"; };
  }
  function leave(id) { try { sessionStorage.setItem("wwj.chapter", id || "joseph"); if (id) localStorage.setItem("wwj.lastChapter", id); } catch (_) { /* storage off */ } A.music(""); cover().then(() => { location.href = HOME; }); }

  // ---- screens
  function show(id) { for (const s of ["intro", "card"]) $("#" + s).hidden = s !== id; }
  function card(title, body, btns) { $("#card").classList.remove("tall"); $("#c-title").textContent = title; $("#c-body").innerHTML = body; const b = $("#c-btns"); b.textContent = ""; for (const [t, c, f] of btns) { const e = document.createElement("button"); e.className = c; e.textContent = t; e.onclick = () => { A.wake(); A.tap(); f(e); }; b.appendChild(e); } $("#card").hidden = false; $("#card .slab").scrollTop = $("#c-body").scrollTop = 0; focus(b.firstElementChild); }
  function menu() { quiet(); S.screen = "menu"; S.endless = false; S.paused = false; $("#hud").hidden = true; S.part = "dream"; scene = built.dream; renderer.shadowMap.enabled = false; MOD.dream.start(); quiet(); A.music("dream"); show("intro"); const mid = save.part !== "work"; $("#m-go").textContent = mid ? "Continue" : "Play"; $("#m-parts").hidden = save.seen.length < 2; $("#m-end").hidden = !opened(); $("#intro").classList.toggle("more", opened()); focus($("#m-go")); }
  $("#m-go").onclick = () => { A.wake(); A.tap(); full(); go(save.part); };
  $("#m-end").onclick = () => { A.wake(); A.tap(); show(null); lobby(() => { $("#card").hidden = true; show("intro"); focus($("#m-end")); }); };
  $("#m-parts").onclick = () => { A.wake(); A.tap(); show(null); const SHOW = ["work", "night", "dream", "home"], note = (p) => p === "work" ? `${G.golds(MOD.work.ORDER)} of 5 gold stars` : save.perfect.includes(p) ? "Perfect" : save.gold.includes(p) ? "Gold star" : "Star to earn", open = (p) => save.seen.includes(p) || (p === "home" && save.seen.includes("last"));
    card("Choose a part", `<div class="parts">${SHOW.map((p, i) => `<button data-p="${p}" ${open(p) ? "" : "disabled"}><span>${i + 1}. ${NAMES[p]}</span><small class="${p === "work" ? G.golds(MOD.work.ORDER) === 5 ? "got" : "" : save.gold.includes(p) ? "got" : ""}">${open(p) ? STAR + note(p) : "Not reached yet"}</small></button>`).join("")}</div>` + shelf(), [["Back", "clay sand", () => { $("#card").hidden = true; show("intro"); focus($("#m-go")); }]]); $("#c-body").querySelectorAll("[data-p]").forEach((b) => { b.onclick = () => { const p = b.dataset.p; if (p === "work") { A.tap(); return pick(); } A.tap(); full(); go(p === "home" ? "last" : p); }; }); };
  const pick = () => { card("Choose a job", `<div class="parts five">${MOD.work.ORDER.map((j, i) => `<button data-j="${i}"><span>${MOD.work.JOB[j]}</span><small class="${save.gold.includes(j) ? "got" : ""}">${STAR}${save.perfect.includes(j) ? "Perfect" : save.gold.includes(j) ? "Gold star" : "Star to earn"}</small></button>`).join("")}</div>`, [["Back", "clay sand", () => $("#m-parts").onclick()]]); $("#c-body").querySelectorAll("[data-j]").forEach((b) => { b.onclick = () => { A.tap(); full(); MOD.work.at = +b.dataset.j; go("work"); }; }); };
  $("#m-set").onclick = () => { A.wake(); A.tap(); show(null); settings(() => { $("#card").hidden = true; show("intro"); focus($("#m-go")); }); };
  $("#m-home").onclick = $("#turn-home").onclick = () => leave();
  const get = (k) => { try { return Settings.get(k); } catch (_) { return "on"; } }, set = (k, v) => { try { Settings.set(k, v); } catch (_) { /* storage off */ } A.refresh(); };
  function settings(back) {
    const vol = (k, t) => `<div>${t}<span><button data-k="${k}" data-d="-1" aria-label="${t} down">−</button><output data-k="${k}"></output><button data-k="${k}" data-d="1" aria-label="${t} up">+</button></span></div>`, sw = (k, t) => `<div>${t}<button data-t="${k}"></button></div>`;
    card("Settings", `<div class="rows">${vol("music", "Music")}${vol("sfx", "Sound effects")}${sw("voiceLines", "Hope reads aloud")}${sw("rumble", "Vibration")}${sw("calm", "Reduce motion")}${sw("muted", "Sound")}</div>`, [["Done", "clay", back]]);
    const paint = () => { $("#c-body").querySelectorAll("output").forEach((o) => { o.textContent = get(o.dataset.k); }); $("#c-body").querySelectorAll("[data-t]").forEach((b) => { const k = b.dataset.t, on = k === "calm" ? save.calm : k === "muted" ? get(k) !== "on" : get(k) !== "off"; b.textContent = on ? "On" : "Off"; b.setAttribute("aria-pressed", String(on)); }); };
    $("#c-body").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; A.wake(); if (b.dataset.k) set(b.dataset.k, Math.max(0, Math.min(10, +get(b.dataset.k) + +b.dataset.d))); else if (b.dataset.t === "calm") { save.calm = !save.calm; keep(); } else if (b.dataset.t === "muted") set("muted", get("muted") === "on" ? "off" : "on"); else if (b.dataset.t) { set(b.dataset.t, get(b.dataset.t) === "off" ? "on" : "off"); if (b.dataset.t === "voiceLines") A.hush(); } A.tap(); paint(); }; paint();
  }
  function pause() {
    if (S.screen !== "play" || S.paused) return; S.paused = true; release(); A.sleep(true); $("#c-body").onclick = null;
    card("Paused", `<p>${S.endless ? "Endless Dream" : NAMES[S.part]}</p>`, [["Resume", "clay big", resume], [S.endless ? "Start over" : "Start this part over", "clay sand", () => { A.sleep(false); $("#card").hidden = true; if (S.endless) again(); else go(S.part, false, true); }], ["Settings", "clay sand", () => { A.sleep(false); settings(() => { S.paused = false; pause(); }); }], ["Report a problem", "clay sand", () => { try { Report.open({ onClose: () => {} }); } catch (_) { /* not here */ } }], ["Title", "clay sand", async () => { A.sleep(false); S.screen = "between"; await cover(); $("#card").hidden = true; menu(); uncover(); }]]);
  }
  function resume() { if (!S.paused) return; S.paused = false; $("#card").hidden = true; A.sleep(false); last = 0; if (!$("#say").hidden) focus($("#s-go")); }
  $("#b-pause").onclick = () => { A.wake(); pause(); };
  function full() { if (device !== "touch" || document.fullscreenElement) return; try { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: "hide" }); if (p && p.then) p.then(() => { try { const q = screen.orientation.lock("landscape"); if (q && q.catch) q.catch(() => {}); } catch (_) { /* not on this phone */ } }).catch(() => {}); } catch (_) { /* not on this phone */ } }
  function trouble(e, again) { $("#loading").classList.remove("gone"); $("#lmsg").hidden = false; $("#lmsg").innerHTML = 'This part could not load. <button class="clay sand">Try again</button>'; $("#lmsg button").onclick = again; console.warn(e); }

  // ---- controls: touch, keys, controller. All of them fill the same small list of wishes.
  const keys = {}, touch = { x: 0, y: 0 }, pad = { x: 0, y: 0 }; let hit = false, hold = false, point = null, down = false, stickId = null, dragId = null, padWas = {}, holdKey = false, holdPad = false;
  function release() { for (const k in keys) keys[k] = false; touch.x = touch.y = 0; down = hold = holdKey = holdPad = false; hit = false; stickId = dragId = null; point = null; G.stick = null; $("#stick").hidden = true; $("#act").classList.remove("down"); }
  function using(d) { if (device === d) return; device = d; const t = $("#h-text").textContent; if (G.hintKind) { const k = G.hintKind; G.hinted = ""; G.hint(t.replace(/^Slide your left thumb to walk$/, "Walk right, and light the lamps"), k, G.label); } button(); }
  function button() { const b = $("#act"), on = device === "touch" && S.screen === "play" && !S.talk && ((S.part === "night" && !MOD.night.film) || ((S.part === "work" || S.part === "last") && G.hintKind === "act")); b.hidden = !on; const l = G.hintKind === "act" ? G.label : S.part === "night" ? "Shield" : G.label || ""; if (b.textContent !== l) b.textContent = l; b.classList.toggle("dim", G.hintKind !== "act"); }
  const act = $("#act"); act.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); A.wake(); hit = hold = true; act.classList.add("down"); try { act.setPointerCapture(e.pointerId); } catch (_) { /* gone */ } }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) act.addEventListener(n, () => { hold = false; act.classList.remove("down"); });
  const gl = $("#gl");
  gl.addEventListener("pointerdown", (e) => {
    A.wake(); if (e.pointerType === "touch") using("touch"); else if (device === "touch") using("keys"); if (S.screen !== "play" || S.paused || S.talk) return; const p = { x: e.clientX, y: e.clientY }; if (F.tap(p)) return; if (S.part === "home") hit = true;
    try { gl.setPointerCapture(e.pointerId); } catch (_) { /* gone */ }
    if (S.part === "dream" && MOD.dream.playing) { hit = hold = true; stickId = e.pointerId; }
    else if (S.part === "work" || S.part === "last") { if (G.hintKind === "act") hit = true; dragId = e.pointerId; point = p; down = true; }
    else if ((S.part === "night" || S.part === "home") && stickId === null) { if (S.part === "night" && p.x > W * .62) return; stickId = e.pointerId; G.stick = p; const s = $("#stick"); s.hidden = false; s.style.transform = `translate(${p.x}px,${p.y}px)`; s.firstElementChild.style.transform = ""; }
  });
  gl.addEventListener("pointermove", (e) => {
    if (e.pointerId === dragId) point = { x: e.clientX, y: e.clientY };
    if (e.pointerId === stickId && G.stick) { let x = e.clientX - G.stick.x, y = e.clientY - G.stick.y; const d = Math.hypot(x, y), R = 46; if (d > R) { x *= R / d; y *= R / d; } touch.x = Math.abs(x) < 7 ? 0 : x / R; touch.y = Math.abs(y) < 9 ? 0 : -y / R; $("#stick i").style.transform = `translate(${x}px,${y}px)`; }
  });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) gl.addEventListener(n, (e) => { if (e.pointerId === dragId) { dragId = null; down = false; point = null; } if (e.pointerId === stickId) { stickId = null; if (S.part === "dream") hold = false; G.stick = null; touch.x = touch.y = 0; $("#stick").hidden = true; } });
  gl.addEventListener("contextmenu", (e) => e.preventDefault()); addEventListener("touchmove", (e) => { if (!e.target.closest(".slab, button")) e.preventDefault(); }, { passive: false });
  // a button answers as soon as the finger lifts. A phone drops its own click when the finger slides a little, or while another finger rests on the glass
  const taps = new Map(); let tapped = -1e9; const stage = $("#stage");
  stage.addEventListener("pointerdown", (e) => { const b = e.pointerType === "touch" && e.target.closest("button"); if (b && b !== act) taps.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); });
  stage.addEventListener("pointerup", (e) => { const t = taps.get(e.pointerId); taps.delete(e.pointerId); if (!t || !t.b.isConnected || t.b.disabled || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 36) return; using("touch"); tapped = performance.now(); A.wake(); t.b.click(); });
  stage.addEventListener("pointercancel", (e) => taps.delete(e.pointerId));
  addEventListener("click", (e) => { if (e.isTrusted && performance.now() - tapped < 600) { A.wake(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  const WAY = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d" }, D = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
  const front = () => S.paused || !$("#card").hidden ? $("#card") : !$("#say").hidden ? $("#say") : !$("#intro").hidden ? $("#intro") : null;
  function steer(w) { const box = front(); if (box) { const list = [...box.querySelectorAll("button:not([hidden]):not(:disabled)")], a = document.activeElement; if (!list.length) return; if (!list.includes(a)) { list[0].focus(); return; } const r = a.getBoundingClientRect(), [dx, dy] = D[w]; let best = null, bd = 1e9; for (const o of list) { if (o === a) continue; const q = o.getBoundingClientRect(), x = q.x + q.width / 2 - r.x - r.width / 2, y = q.y + q.height / 2 - r.y - r.height / 2, al = x * dx + y * dy; if (al < 6) continue; const d = al + Math.abs(x * dy - y * dx) * 2; if (d < bd) { bd = d; best = o; } } if (best) best.focus(); return; } if (w === "u" && S.part === "dream" && MOD.dream.playing) hit = true; }
  function press() { const box = front(), a = document.activeElement; if (box) { if (a && a.tagName === "BUTTON" && box.contains(a)) a.click(); else { const b = box.querySelector("#s-go, #m-go, #c-btns button"); if (b) b.click(); } return; } hit = true; }
  const reporting = () => { const r = $("#wwj-report"); return r && !r.hidden; };
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || reporting()) return; A.wake(); const w = WAY[e.code], go2 = e.code === "Space" || e.code === "Enter" || e.code === "KeyE"; if (w || go2 || e.code === "Escape") { e.preventDefault(); using("keys"); } if (S.screen === "between" || S.screen === "load") return;
    if (e.code === "Escape" || e.code === "KeyP") { if (S.paused) resume(); else if (S.screen === "play") pause(); else if (S.screen === "menu" && !$("#card").hidden) $("#c-btns").lastElementChild.click(); return; }
    if (e.code === "KeyF" && !e.repeat && S.screen === "play" && !S.paused && !S.talk) F.tap();
    if (w) { if (!e.repeat || front()) steer(w); keys[w] = true; } if (go2 && !e.repeat) { press(); holdKey = true; }
  });
  addEventListener("keyup", (e) => { const w = WAY[e.code]; if (w) keys[w] = false; if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") holdKey = false; }); addEventListener("blur", release);
  function pads() { try { return [...navigator.getGamepads()].filter((g) => g && g.connected).sort((a, b) => (b.mapping === "standard") - (a.mapping === "standard"))[0]; } catch (_) { return null; } }
  function readPad() {
    const g = pads(); if (!g) { pad.x = pad.y = 0; holdPad = false; return; } const b = (i) => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0, m = Math.hypot(ax, ay), k = m < .24 ? 0 : (m - .24) / .76 / m;
    pad.x = b(15) ? 1 : b(14) ? -1 : Math.max(-1, Math.min(1, ax * k * 1.08)); pad.y = b(12) ? 1 : b(13) ? -1 : Math.max(-1, Math.min(1, -ay * k * 1.08)); const n = { l: b(14) || ax < -.55, r: b(15) || ax > .55, u: b(12) || ay < -.55, d: b(13) || ay > .55, a: b(0), f: b(2), start: b(9), b: b(1) }; if (Object.values(n).some(Boolean) || k) { using("pad"); }
    if (S.screen !== "between" && S.screen !== "load" && !reporting()) for (const q in n) if (n[q] && !padWas[q]) { A.wake(); if (q === "start") { if (S.paused) resume(); else pause(); } else if (q === "a") press(); else if (q === "f") { if (!(S.screen === "play" && !S.paused && !S.talk && F.tap())) press(); } else if (q === "b") { if (S.paused) resume(); } else steer(q); } holdPad = n.a; padWas = n;
  }

  // ---- the picture
  function size() { const w = gl.clientWidth, h = gl.clientHeight, r = Math.min(window.devicePixelRatio || 1, 2) * [1, .8, .62][slow]; if (w === W && h === H && r === ratio) return; W = w; H = h; ratio = r; renderer.setPixelRatio(r); renderer.setSize(w, h, false); }
  function step(dt) {
    if (W && H > W) return; readPad(); if (!S.paused) A.follow(dt); if (skipper && !S.paused && hit && device !== "touch") { hit = false; $("#skip").click(); } if (popT > 0 && (popT -= dt) <= 0) $("#pop").classList.remove("on"); if (awT > 0 && !S.paused && (awT -= dt) <= 0) $("#award").classList.remove("on"); if (capT > 0 && !S.paused && capT < 1e8 && (capT -= dt) <= 0) G.pieces([]);
    if (!S.paused && (S.screen === "play" || S.screen === "menu" || S.screen === "end" || S.screen === "between")) {
      clock += dt; for (const t of timers.filter((q) => q.at <= clock)) { timers.splice(timers.indexOf(t), 1); if (t.run === run) t.ok(); }
      const x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) || pad.x || touch.x, y = (keys.u ? 1 : 0) - (keys.d ? 1 : 0) || pad.y || touch.y; if (scene) MOD[S.part].update(dt, { x, y, hit, hold: hold || holdKey || holdPad, point, down }); if (S.screen === "play") F.update(dt); hit = false; if (S.screen === "play") button();
    }
  }
  function draw() { if (!scene) return; size(); if (!W || !H) return; const M = MOD[S.part]; if (M.camera) M.camera(cam, W, H); else { const k = M.drift && !save.calm ? .035 : 0, t = clock * .11; K.frame(cam, M.still(), W, H, [Math.sin(t) * k, Math.sin(t * .7) * k * .4, 0], M.zoom, M.lift); } renderer.render(scene, cam); }
  function tick(now) {
    requestAnimationFrame(tick); if (window.JosephManual) return; const ms = last ? now - last : 16; last = now; step(Math.min(.05, ms / 1000)); draw();
    if (S.screen === "play" && !S.paused) pace.feed(ms);
  }
  const pace = Pace(3, (l) => { slow = l; });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(); A.sleep(true); } else if (!S.paused) A.sleep(false); }); addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });

  async function boot() {
    try { renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: "high-performance" }); } catch (e) { $("#lmsg").hidden = false; $("#lmsg").textContent = "This device could not start the 3D view."; return; }
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; cam = new THREE.PerspectiveCamera(40, 2, .3, 600); let n = .1; const f = $("#lfill"), bar = setInterval(() => { n += (.9 - n) * .06; f.style.transform = `scaleX(${n})`; }, 120);
    F.init(G); $("#award .st").innerHTML = STAR; $("#award .fd").textContent = ""; try { await prepare("dream"); if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('20px "Lilita One"'), document.fonts.load("800 20px Nunito")]), new Promise((ok) => setTimeout(ok, 1500))]); } catch (e) { clearInterval(bar); return trouble(e, () => location.reload()); }
    clearInterval(bar); f.style.transform = "scaleX(1)"; menu(); requestAnimationFrame(tick); setTimeout(() => $("#loading").classList.add("gone"), 250); prepare(save.part).then(() => prepare("work")).catch(() => {});
  }
  window.JosephGame = { G, S, MOD, go, step, draw, menu, finish, endless, lobby, over, save, get cam() { return cam; }, renderer: () => renderer }; boot();
})();
