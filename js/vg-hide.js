// Hide and seek with the village children (Bobby's idea and pick, 2026-12-13).
// Talk to one of the children by the well with empty hands: Mary covers her eyes and counts to ten while four
// children run off and crouch in hiding places that change every game (behind ovens and olive trunks around the
// plaza). Giggles carry on the air (left/right and louder as she gets close), and a child who's been hiding a
// long time can't help calling out. Walk up and press Act: "I see you!" Found children run back to the well.
// Scripture shows boys and girls playing in the streets (Zechariah 8:5) and children's games in the market
// (Matthew 11:16-17), but hide and seek itself is not named: the game, the children and their lines are invented.
//   VGHide.install(api, hooks)   after the villagers exist (hooks: loadV, saveV, jarOn, busy)
//   VGHide.update(dt, api)       every frame
//   VGHide.teardown(api)
const VGHide = (() => {
  const WELL = { x: 48, z: 38 };
  // hiding places: just north of an oven or a tree trunk (the camera looks north, so the thing hides the child),
  // [x, z, face]. Each was checked to be open ground that a child can walk to from the well.
  const SPOTS = [
    [36.25, 30.75, Math.PI], [63.25, 30.25, Math.PI], [22.0, 44.5, Math.PI],              // behind clay ovens
    [39.75, 31.25, Math.PI], [51.25, 29.75, Math.PI], [42.0, 44.1, Math.PI], [61.0, 36.1, Math.PI],
    [70.0, 36.1, Math.PI], [52.0, 51.1, Math.PI], [24.0, 43.1, Math.PI], [34.0, 52.1, Math.PI],
    [27.0, 32.1, Math.PI], [44.0, 25.6, Math.PI],                                      // behind olive and fig trunks
  ];
  const BASE = [[46.4, 40.6], [47.4, 41.0], [48.6, 41.0], [49.6, 40.6]];              // where found children wait
  // the children ask; Mary chooses (Bobby, 2026-12-13: "give the player the option to say yes or another time")
  const ASK = ["Mary! Mary! Will you play hide and seek with us? You can be the one who counts!"];
  const ASK_AGAIN = ["Mary, play again? Please? We've thought of even better places!"];
  const YES = { label: "Gladly! I'll count. Go and hide!", say: "Gladly! Go on, hide. I'll count to ten." };
  const NO = { label: "Not just now. Another time.", say: "Not just now, little ones. Another time, I promise." };
  const TAG = { label: "Let's play tag! I'm it!" };
  const AWW = ["Aww. Later then, Mary!", "Promise? We'll be right here!"];
  const FOUND = ["Aww! You found me!", "How did you see me?", "No fair, I sneezed!", "Ha! You got me!"];
  const CALL = ["You'll never find me!", "Mary! Over here! …no, wait!", "Hee hee hee!", "I'm SO hidden!"];
  let H = null, S = null, G = null;

  const rnd = () => Math.random();
  function css() {
    if (document.getElementById("vg-hide-css")) return;
    const s = document.createElement("style"); s.id = "vg-hide-css";
    s.textContent = `
.hs-dim{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 55%,rgba(20,12,4,.55),rgba(10,6,2,.92));opacity:0;transition:opacity .5s;z-index:5}
.hs-count{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;z-index:6;font-family:Georgia,'Times New Roman',serif;color:#fbefd4;text-shadow:0 3px 0 #3b2412,0 6px 18px rgba(0,0,0,.6)}
.hs-count .k{font:700 13px system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#f2c98a}
.hs-count .n{font-size:84px;font-weight:700;line-height:1.05;animation:hsPop .45s ease-out}
.hs-count .s{font:600 17px system-ui,sans-serif}
@keyframes hsPop{from{transform:scale(1.5);opacity:0}to{transform:scale(1);opacity:1}}
.hs-pill{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:4;pointer-events:none;background:rgba(40,26,12,.8);color:#fbefd4;border-radius:22px;padding:6px 14px 6px 12px;font:700 15px system-ui,sans-serif;display:flex;gap:8px;align-items:center;white-space:nowrap}
.hs-pill i{font-style:normal;display:inline-flex;width:26px;height:26px;border-radius:50%;background:#6a5238;border:2px solid #a07a4e;align-items:center;justify-content:center;font-size:14px;opacity:.55}
.hs-pill i.on{background:#fff4d2;border-color:#f2c14e;opacity:1;box-shadow:0 0 0 2px #f2c14e}
.hs-pill .t{font-weight:600;opacity:.8;margin-left:4px}
.hs-choice{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);z-index:7;min-width:380px;background:linear-gradient(#fbf3e0,#f0e1c0);border:3px solid #8a5a2e;border-radius:16px;box-shadow:0 5px 0 #5b3a1c,0 10px 24px rgba(0,0,0,.45);padding:10px 14px 8px;display:flex;flex-direction:column;gap:6px;font-family:Georgia,'Times New Roman',serif;color:#3b2a1a}
.hs-choice .q{font-size:15px;line-height:1.3;max-width:420px;padding:2px 2px 6px;border-bottom:2px dashed #c8a878;margin-bottom:2px}.hs-choice .q b{font:700 11px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7a5530}
.hs-choice .who{font:700 11px system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#a0522d}
.hs-choice button{all:unset;cursor:pointer;font-size:17px;padding:7px 12px 7px 30px;border-radius:10px;position:relative;background:#efe0bd;border:2px solid transparent}
.hs-choice button.on{background:#fff7e0;border-color:#f2c14e;box-shadow:0 0 0 2px #f2c14e55}
.hs-choice button.on:before{content:"▶";position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:12px;color:#a0522d}
.hs-choice .how{font:600 11px system-ui,sans-serif;color:#7a5530;text-align:right}`;
    document.head.appendChild(s);
  }
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const kids = (api) => api.ents.filter((e) => e.hsKid);
  const icon = (e) => e.hsIcon || "🧒";
  function V() { return H.loadV().hide || {}; }

  // ---------------------------------------------------------------- the pill: who's been found, and the time
  function pill(api) {
    if (!G) return;
    if (!G.pill) { G.pill = document.createElement("div"); G.pill.className = "hs-pill"; api.ui.screen.appendChild(G.pill); }
    const ks = G.kids.map((k) => `<i class="${k.found ? "on" : ""}">${icon(k.e)}</i>`).join("");
    G.pill.innerHTML = `🙈 Found ${ks}<span class="t">${fmt(G.t)}</span>`;
  }
  // pick four places, spread out (at least 7 m apart), none right next to Mary
  function pickSpots(api) {
    const p = api.player, pool = SPOTS.filter(([x, z]) => Math.hypot(x - p.x, z - p.z) > 5).sort(() => rnd() - 0.5), out = [];
    for (const s of pool) { if (out.every((o) => Math.hypot(o[0] - s[0], o[1] - s[1]) > 7)) out.push(s); if (out.length === 4) break; }
    for (const s of pool) { if (out.length >= 4) break; if (!out.includes(s)) out.push(s); }
    return out;
  }

  // ---------------------------------------------------------------- a child's own update while the game is on
  function kidUpdate(e, dt) {
    const k = e.hsK, A = S.api; if (!k) return;
    if (e.talking) { e.speed = 0; return; }
    if (k.state === "run") {
      e.curAct = null;
      if (A.steer(e, k.x, k.z, dt, 3.2)) hideNow(e);
    } else if (k.state === "hid") {
      e.speed = 0; e.turn = k.face; e.curAct = "sit";
    } else if (k.state === "back") {
      e.curAct = null;
      if (A.steer(e, k.bx, k.bz, dt, 2.6)) { k.state = "wait"; }
    } else if (k.state === "wait") {
      e.speed = 0; e.curAct = "chat"; A.faceTo(e, A.player.x, A.player.z);
    }
  }
  function hideNow(e) {
    const k = e.hsK; if (k.state === "hid") return;
    S.api.place(e, "out", k.x, k.z, k.face); k.state = "hid"; e.speed = 0; e.curAct = "sit"; e.turn = k.face;
    if (e.talk) { k.talk = e.talk; e.talk = null; }          // no "Talk" prompt on a hidden child: only "I see you!"
  }

  // ---------------------------------------------------------------- start: Mary counts to ten
  async function start(api) {
    if (G || S.busy) return;
    css(); S.busy = true;
    const p = api.player, spots = pickSpots(api), ks = kids(api).slice(0, 4);
    G = { t: 0, kids: [], quiet: 0, hint: 0, phase: "count" };
    ks.forEach((e, i) => {
      if (e.hsSave) restore(e);          // a game stopped a moment ago: put the child right first, or this one would keep the wrong ways
      const [x, z, face] = spots[i], [bx, bz] = BASE[i];
      e.hsK = { state: "run", x, z, face, bx, bz, gig: 2 + rnd() * 4 };
      e.hsSave = { update: e.update, route: e.route, greet: e.greet, ri: e.ri, wait: e.wait, home: e.home, x: e.x, z: e.z, act: e.curAct };
      e.update = kidUpdate; e.route = null; e.greet = null; e.nav = null;
      G.kids.push({ e, found: false });
    });
    const dim = document.createElement("div"); dim.className = "hs-dim";
    const cnt = document.createElement("div"); cnt.className = "hs-count";
    api.ui.screen.appendChild(dim); api.ui.screen.appendChild(cnt);
    api.lock(true); p.pose = 1; G.eyes = true;
    try {
      requestAnimationFrame(() => (dim.style.opacity = "0.75"));
      for (let i = 1; i <= 10; i++) {
        cnt.innerHTML = `<div class="k">Mary counts</div><div class="n">${i}${i === 10 ? "!" : ""}</div><div class="s">${i === 10 ? "" : "No peeking…"}</div>`;
        try { Sound.sfx("move"); } catch (e) { /* */ }
        await api.wait(560);
      }
      for (const k of G.kids) hideNow(k.e);           // anyone still running is tucked away while her eyes are shut
      cnt.innerHTML = `<div class="k">Hide and seek</div><div class="n" style="font-size:46px">Ready or not,<br>here I come!</div>`;
      G.eyes = false; p.pose = 0; dim.style.opacity = "0";
      await api.wait(1300);
    } finally {
      dim.remove(); cnt.remove(); if (G) G.eyes = false; p.pose = 0; api.lock(false); if (S) S.busy = false;
    }
    if (!G) return;
    G.phase = "seek"; pill(api);
    if (!api.quests().some((q) => q.id === "hide" && q.done)) api.quest("hide", { title: "Hide and seek", step: "Find the four children hiding around the well and the plaza. Listen for giggles!", at: null });
  }

  // ---------------------------------------------------------------- "I see you!"
  function find(api, e) {
    const k = e.hsK; if (!G || !k || k.state !== "hid") return;
    const g = G.kids.find((x) => x.e === e); g.found = true; G.quiet = 0; G.hint = 0;
    k.state = "back"; e.curAct = null; api.faceTo(e, api.player.x, api.player.z); if (k.talk) e.talk = k.talk;
    const line = FOUND[(rnd() * FOUND.length) | 0];
    api.pop(e, line, 2.4); setTimeout(() => api.pop(e, line, 2.0), 1700);          // (a giggle bubble still showing blocks the first)
    try { Sound.sfx("chime"); } catch (err) { /* */ }
    const n = G.kids.filter((x) => x.found).length; pill(api);
    if (n < G.kids.length) { if (!api.quests().some((q) => q.id === "hide" && q.done)) api.quest("hide", { step: `Find the children hiding around the plaza (${n} of 4 found).` }); return; }
    finish(api);
  }
  function finish(api) {
    const forBoard = typeof VGGames !== "undefined" && VGGames.hideDone(G.t);          // played from the games board: the result card says it all
    if (typeof VGGames !== "undefined" && !forBoard) VGGames.note("hide", { score: Math.round(G.t) });
    const secs = G.t, v = V(), best = v.best && v.best < secs ? v.best : secs, first = !v.plays;
    H.saveV("hide", (s) => { s.hide = { plays: (v.plays || 0) + 1, best: Math.round(best) }; });
    G.phase = "done";
    setTimeout(() => {
      if (G && G.pill) G.pill.remove();
      for (const k of (G ? G.kids : [])) restore(k.e);
      G = null;
    }, 3500);
    const newBest = !first && secs < (v.best || 1e9);
    if (!forBoard) api.toast("🙈", first ? "Found them all!" : newBest ? "New best time!" : "Found them all!", `Hide and seek in ${fmt(secs)}${first ? "" : ` · best ${fmt(best)}`}`);
    if (first) { api.questDone("hide"); setTimeout(() => api.badge("seek"), 900); }
    const last = G.kids[G.kids.length - 1].e;
    if (!forBoard) setTimeout(() => api.say([{ who: "Child", text: "Again! Again!" }], null, { speakers: { Child: last } }), 2600);
  }
  // put a child back to playing chase round the well
  function restore(e) {
    const s = e.hsSave; if (!s) return;
    if (e.hsK && e.hsK.talk && !e.talk) e.talk = e.hsK.talk;
    e.update = s.update; e.greet = s.greet; e.ri = s.ri || 0; e.wait = 0.5; e.home = s.home; e.nav = null; e.curAct = null;
    // chasers rejoin their loop round the well; the two who stand and watch walk back to their spot and stay there
    e.route = s.route || [[s.x, s.z, 1e9, s.act || "chat", s.home]];
    e.hsK = null; e.hsSave = null;
  }
  function stop(api, why) {
    if (!G) return;
    for (const k of G.kids) { const hk = k.e.hsK; if (hk && hk.state === "hid") { hk.state = "back"; if (hk.talk) k.e.talk = hk.talk; } }
    if (why) { const e = G.kids.find((k) => !k.found); if (e) api.pop(e.e, why, 2.6); }
    if (G.pill) G.pill.remove();
    const ks = G.kids.map((k) => [k.e, k.e.hsK]); G = null;
    setTimeout(() => { for (const [e, k] of ks) if (e.hsK === k) restore(e); }, 3000);          // not if they are already in a new game
  }

  // ---------------------------------------------------------------- talking to the children by the well
  function wrap(e, api) {
    if (e.hsWrapped) return; e.hsWrapped = true;
    const t0 = e.talk, o0 = e.onTalked;
    e.talk = (ee) => {
      ee.hsGo = false;
      if (G) return G.phase === "seek" ? ["Shh! You're still looking, Mary!"] : t0 && (typeof t0 === "function" ? t0(ee) : t0);
      if (H.jarOn() || api.held) return typeof t0 === "function" ? t0(ee) : t0 || ["Put that down and come play with us, Mary!"];
      if (H.busy()) return ["Come and play with us when you are free, Mary!"];
      ee.hsGo = true; return api.askTalk ? [] : V().plays ? ASK_AGAIN : ASK;      // the question comes with the answers (api.askTalk)
    };
    e.onTalked = (ee) => { if (ee.hsGo) { ee.hsGo = false; offer(api, ee); return; } if (o0) o0(ee); };
  }

  // ---------------------------------------------------------------- Mary's answer: two choices under the children's question
  // Left/right (or up/down) picks, A or Act chooses, B means "another time"; a tap or click works too.
  function choose(api, opts, q) {
    css();
    return new Promise((resolve) => {
      const el = document.createElement("div"); el.className = "hs-choice";
      el.innerHTML = (q ? `<div class="q"><b>${q.who}</b> ${q.text}</div>` : "") + `<div class="who">Mary</div>` + opts.map((o, i) => `<button type="button" data-i="${i}">${o.label}</button>`).join("") + `<div class="how"></div>`;
      api.ui.screen.appendChild(el);
      const btns = [...el.querySelectorAll("button")], how = el.querySelector(".how");
      let sel = 0, done = false;
      const show = () => { btns.forEach((b, i) => b.classList.toggle("on", i === sel)); const g = (n) => (Input.glyph ? Input.glyph(n) : ""); const dev = Input.device ? Input.device() : "kbd";
        how.textContent = dev === "touch" ? "Tap to choose" : dev === "kbd" ? `↑ ↓ pick · ${g("act")} choose` : `${g("jump")} choose · ${g("back")} another time`; };
      const finish = (i) => { if (done) return; done = true; el.remove(); api.mgInput = false; api.lock(false); try { Sound.sfx(i === 0 ? "select" : "back"); } catch (e) { /* */ } resolve(i); };
      btns.forEach((b, i) => { b.onclick = () => finish(i); b.onpointerenter = () => { sel = i; show(); }; });
      api.lock(true); api.mgInput = true;
      for (const n of ["left", "right", "up", "down", "act", "jump", "hop", "back"]) Input.pressed(n);         // drop the press that ended the talk
      show();
      (async () => {
        while (!done) {
          await api.frame();
          if (done) break;
          const upP = Input.pressed("up");          // the up arrow also sends "jump": it moves, it doesn't choose
          if (upP) Input.pressed("jump");
          if (Input.pressed("left") || upP) { sel = (sel + btns.length - 1) % btns.length; show(); try { Sound.sfx("move"); } catch (e) { /* */ } }
          if (Input.pressed("right") || Input.pressed("down")) { sel = (sel + 1) % btns.length; show(); try { Sound.sfx("move"); } catch (e) { /* */ } }
          if (Input.pressed("act") | Input.pressed("jump") | Input.pressed("hop")) finish(sel);
          else if (Input.pressed("back")) finish(btns.length - 1);
        }
      })();
    });
  }
  async function offer(api, kid) {
    if (G || S.busy) return;
    // the same brown and gold card over the child's head as every talk; Mary can keep moving (Bobby, 2026-12-19)
    const q = V().plays ? ASK_AGAIN[0] : ASK[0];
    const tag = typeof VGGames !== "undefined" && typeof VGTag !== "undefined" && !!api.askTalk;
    const i = api.askTalk ? await api.askTalk(kid, { who: "Child", text: q }, tag ? [YES.label, TAG.label, NO.label] : [YES.label, NO.label]) : await choose(api, [YES, NO], { who: "Child:", text: q });
    // Mary's answer (and the child's reply) stay up until the player moves them on (Bobby, 2026-12-19)
    const sp = { Mary: api.player, Child: kid };
    if (i === 0) api.say([{ who: "Mary", text: YES.say }], () => { if (!G && !H.busy()) start(api); }, { speakers: sp });
    else if (tag && i === 1) VGGames.launch(api, "tag");
    else api.say([{ who: "Mary", text: NO.say }, { who: "Child", text: AWW[(rnd() * AWW.length) | 0] }], null, { speakers: sp });
  }

  // ---------------------------------------------------------------- install
  function install(api, hooks) {
    H = hooks; S = { api, busy: false }; G = null;
    const ks = api.ents.filter((e) => e.name === "Child" && e.map === "out");
    const icons = ["👦", "👧", "🧒", "👧"];
    ks.forEach((e, i) => { e.hsKid = true; e.hsIcon = icons[i % icons.length]; wrap(e, api); });
    const out = api.maps.out;
    out.spots = out.spots.filter((s) => !s.hs);
    for (const e of ks) out.spots.push({ hs: true, get x() { return e.x; }, get z() { return e.z; }, r: 2.8, prio: 6, label: "I see you!",
      when: () => !!(G && G.phase === "seek" && e.hsK && e.hsK.state === "hid"), act: () => find(api, e) });
  }

  // ---------------------------------------------------------------- every frame: the clock, giggles, hints, Mary's hands over her eyes
  function update(dt, api) {
    if (!G) return;
    const p = api.player;
    if (G.eyes && p.c && p.c.glb) {          // both hands up over her face
      const L = p.c.arms[0].rotation, R = p.c.arms[1].rotation, F = p.c.fore;
      L.x = R.x = -1.25; L.z = -1.05; R.z = 1.05; if (F) { F[0].rotation.x = F[1].rotation.x = -2.35; } p.c.head.rotation.x = 0.18;
    }
    if (G.phase !== "seek") return;
    if (!api.locked()) G.t += dt;
    G.quiet += dt; if ((G.tick = (G.tick || 0) + dt) > 0.5) { G.tick = 0; pill(api); }
    if (H.busy()) { stop(api, "Mama's calling! Bye, Mary!"); return; }
    const hidden = G.kids.filter((k) => !k.found && k.e.hsK && k.e.hsK.state === "hid");
    for (const k of hidden) {
      const e = k.e, hk = e.hsK; hk.gig -= dt;
      const d = p.map === "out" ? Math.hypot(p.x - e.x, p.z - e.z) : 99;
      if (hk.gig <= 0) {
        hk.gig = 5 + rnd() * 6;
        // a giggle you can hear from about 16 m, from the side it comes from; close up, a bubble shows too
        try { if (VGSound.giggle) VGSound.giggle(e, 16); } catch (err) { /* */ }
        if (d < 7) api.pop(e, "hee hee…", 1.6);
      }
    }
    // stuck for a while? the child nearest Mary can't keep quiet
    if (G.quiet > 40 && hidden.length && (G.hint -= dt) <= 0) {
      G.hint = 14;
      const e = hidden.slice().sort((a, b) => Math.hypot(p.x - a.e.x, p.z - a.e.z) - Math.hypot(p.x - b.e.x, p.z - b.e.z))[0].e;
      api.pop(e, CALL[(rnd() * CALL.length) | 0], 2.6);
    }
  }
  function teardown(api) {
    if (G) { if (G.pill) G.pill.remove(); for (const k of G.kids) restore(k.e); }
    G = null;
    const out = api && api.maps.out; if (out) out.spots = out.spots.filter((s) => !s.hs);
    S = null;
  }
  return { install, update, teardown, SPOTS, quit: (api) => { stop(api, null); if (S) S.busy = false; }, get game() { return G; }, start: () => S && start(S.api) };
})();
