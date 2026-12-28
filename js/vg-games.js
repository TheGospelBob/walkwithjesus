// The Nazareth Games board (Bobby, 2026-12-27: "addictive and fun to play when a little challenge that increases replay ability").
//   A clay-framed board by the well opens every mini game in one place: bronze, silver and gold medals, a best score for each,
//   one daily challenge, instant "Play again", and four keepsakes for Mary's house that medals unlock.
//   VGGames.install / update / teardown   called by js/vg-nazareth.js
//   VGGames.open(api)                     the board
//   VGGames.launch(api, id, { daily })    one game, from its how-to card to its result
//   VGGames.note(id, result)              a story playthrough quietly counts toward the medals
//   VGGames.active()                      true while a village game (or the board) is up, so doors, talk and events wait
// Everything readable closes only on a button press. The games, scores, orders, medals and prizes are imagined, not from Scripture.
// Kept out of the 100% ring on purpose: nobody who already finished Nazareth drops back below 100%.
const VGGames = (() => {
  const AT = { x: 43.0, z: 35.6 };          // where the board stands (open ground west of the well, off the paths)
  let H = null, A = null, on = 0, board = null, keep = [], hide = null;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (n) => Math.round(n).toLocaleString("en-US");
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const has = (b) => ((H.loadV().badges) || []).includes(b);

  // ---------------------------------------------------------------- the games
  // medals: [bronze, silver, gold]; low: a smaller score is better (hide and seek is timed)
  const GAMES = [
    { id: "run", icon: "🏺", name: "Full Jar Run", tag: "New", medals: [1500, 2100, 2550], fmt: (n) => num(n),
      how: ["Carry a full jar from the well to Mary's door, through every gold ring.", "Running is quicker, but sharp turns, stops and bumps spill water.", "Your score is water saved plus time. Beat your best and a faint Mary races you."],
      locked: () => (H.waterDone() ? "" : "Carry the water home in Mary's day first"), play: (api, o) => VGRun.play(api, o) },
    { id: "rush", icon: "🫓", name: "Baker's Rush", tag: "New", medals: [3000, 10000, 25000], fmt: (n) => num(n),
      how: ["Neighbors line up with orders. Slap dough on the hot wall, then peel each loaf in time.", "Golden is soft bread. Leave it a little longer for crisp.", "One slip is forgiven: a burnt loaf or a hungry neighbor. The second breaks your streak, the third ends the run."],
      locked: () => (has("baker") ? "" : "Bake the bread in Mary's day first"), play: (api, o) => VGRush.play(api, o) },
    { id: "tag", icon: "🏃", name: "Tag Around the Well", tag: "New", medals: [120, 300, 600], fmt: (n) => num(n),
      how: ["You're it! Run into a child to tag them, then get away before they tag you back.", "10 points for each tag, and 2 a second while you stay free.", "Reach the target in 60 seconds and the next round adds something new."],
      locked: () => "", play: (api, o) => VGTag.play(api, o) },
    { id: "master", icon: "🧶", name: "Spinning Song: Master", tag: "New", medals: [7000, 16000, 30000], fmt: (n) => num(n),
      how: ["Every note of the song, and a closer beat. Six slips and the thread breaks.", "Keep a run going to dye the yarn: red at 10, gold at 25, blue at 45, green at 70, purple at 100.", "Each new color multiplies your score. A slip starts the count again."],
      locked: () => (has("spinner") ? "" : "Spin the wool in Mary's day first"), play: async (api) => { const r = await VGSpin.play(api, { master: true }); return r && { score: r.score, combo: r.best, title: r.broke ? "The thread broke" : "A whole skein, in color!", lines: [`${r.hits} of 121 notes in time`, `Longest run ${r.best}`, `${r.colors} of 5 colors dyed`] }; } },
    { id: "spin", icon: "🐑", name: "Spinning Song", medals: [60, 80, 95], fmt: (n) => `${Math.round(n)}%`,
      how: ["Pick the fleece clean, then spin to the beat.", "The gentle song: fewer notes, and you can always try a verse again.", "Your score is how many notes you catch in time."],
      locked: () => (has("spinner") ? "" : "Spin the wool in Mary's day first"), play: async (api) => VGGames.fromSpin(await VGSpin.play(api)) },
    { id: "bread", icon: "🌾", name: "Grain to Loaf", medals: [8, 10, 12], fmt: (n) => `${n} of 12 stars`,
      how: ["All four jobs in a row: grind, mix, fire the oven and bake.", "No clock and no losing. Three stars for each job done well.", "Push on the glowing beat, stop in the green, and peel when golden."],
      locked: () => (has("baker") ? "" : "Bake the bread in Mary's day first"), play: async (api) => { const g = await VGBread.grind(api); if (!g) return null; return VGGames.fromBread(g, await VGBread.bake(api)); } },
    { id: "hide", icon: "🙈", name: "Hide and Seek", medals: [180, 100, 60], low: true, fmt: (n) => mmss(n),
      how: ["Mary counts to ten while four children hide around the plaza.", "Listen for giggles, look behind ovens and trees, then say “I see you!”", "The quicker you find all four, the better the medal."],
      locked: () => "", play: (api) => playHide(api) },
    { id: "dance", icon: "💃", name: "Circle Dance", medals: [12, 18, 23], fmt: (n) => `${n} of 24`,
      how: ["Join hands with the neighbors around the well.", "Clap each time the ring closes on the beat.", "24 beats: how many can you catch?"],
      locked: () => (H.loadV().cel100 ? "" : "Reach 100% in Nazareth to open the dance"), play: (api) => playDance(api) },
  ];
  const game = (id) => GAMES.find((g) => g.id === id);
  const MEDAL = ["", "Bronze", "Silver", "Gold"], MC = ["", "🥉", "🥈", "🥇"];
  const beats = (g, a, b) => (g.low ? a < b : a > b);
  function medalOf(g, score) { let m = 0; g.medals.forEach((t, i) => { if (g.low ? score <= t : score >= t) m = i + 1; }); return m; }

  // keepsakes for Mary's house, by medal points (bronze 1, silver 2, gold 3)
  const PRIZES = [
    { at: 3, id: "lamb", icon: "🐑", name: "Little clay lamb" },
    { at: 8, id: "jar", icon: "🏺", name: "Painted jar" },
    { at: 13, id: "hanging", icon: "🧵", name: "Woven wall hanging" },
    { at: 18, id: "bowl", icon: "🫒", name: "Olive-wood bowl" },
  ];

  // ---------------------------------------------------------------- the save: v.games = { id: { best, medal, plays }, daily: { d, done, streak, last } }
  const S = () => H.loadV().games || {};
  const rec = (id) => S()[id] || { best: null, medal: 0, plays: 0 };
  const points = () => GAMES.reduce((a, g) => a + (rec(g.id).medal || 0), 0);
  function record(id, score) {
    const g = game(id), r = rec(id), was = points(), first = r.best == null, better = first || beats(g, score, r.best), m = Math.max(r.medal || 0, medalOf(g, score));
    H.saveV("games", (v) => { v.games = v.games || {}; v.games[id] = { ...r, best: better ? score : r.best, medal: m, plays: (r.plays || 0) + 1 }; });
    const now = points(), won = PRIZES.filter((p) => was < p.at && now >= p.at);
    if (won.length) placePrizes();
    return { first, better, prev: r.best, medal: medalOf(g, score), newMedal: m > (r.medal || 0) ? m : 0, won };
  }
  // a finished story chore counts too, quietly
  function note(id, out) { try { if (H && out && out.score != null) record(id, out.score); } catch (e) { /* a score must never stop the story */ } }

  // ---------------------------------------------------------------- the daily challenge: the same for everyone on the same date
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const DAILY = [
    { id: "run", title: "Goats on the lane", text: "Bring home 70% of the water with twice the goats about", mod: { goats: true }, ok: (r) => r.water >= 70 },
    { id: "tag", title: "All four at once", text: "Score 120 with all four children playing from the start", mod: { kids: 4 }, ok: (r) => r.score >= 120 },
    { id: "rush", title: "Crisp, please", text: "Serve 12 loaves when everyone wants them crisp", mod: { crisp: true }, ok: (r) => r.loaves >= 12 },
    { id: "run", title: "Quick feet", text: "Reach Mary's door in 18 seconds with half the water", mod: {}, ok: (r) => r.time <= 18 && r.water >= 50 },
    { id: "master", title: "Weld gold", text: "Catch 25 notes in a row in the Master song", mod: {}, ok: (r) => r.combo >= 25 },
    { id: "tag", title: "Light on her feet", text: "Reach round 3 in tag", mod: {}, ok: (r) => r.round >= 3 },
    { id: "rush", title: "Nothing burnt", text: "Serve 10 loaves without burning one", mod: {}, ok: (r) => r.loaves >= 10 && (r.loavesClean || 0) >= 10 },
    { id: "hide", title: "Sharp eyes", text: "Find all four children in under 1:30", mod: {}, ok: (r) => r.score <= 90 },
  ];
  function daily() {
    const d = day(); let h = 0; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    for (let i = 0; i < DAILY.length; i++) { const q = DAILY[(h + i) % DAILY.length]; if (!game(q.id).locked()) return { ...q, d, done: (S().daily || {}).d === d }; }
    return null;
  }
  const streak = () => { const s = S().daily; if (!s || !s.d) return 0; const y = new Date(); y.setDate(y.getDate() - 1); return s.d === day() || s.d === day(y) ? s.streak || 1 : 0; };
  function dailyDone() { const n = streak() + 1; H.saveV("games", (v) => { v.games = v.games || {}; v.games.daily = { d: day(), streak: n }; }); A.addCoins(2, "Today's challenge"); return n; }

  // ---------------------------------------------------------------- the look
  function css() {
    if (document.getElementById("vg-games-css")) return;
    const st = document.createElement("style"); st.id = "vg-games-css";
    st.textContent = `
body.ng-open #tc{display:none!important}
body.ng-open #village-screen .vh,body.ng-play #village-screen .vh,body.ng-play #village-screen .vg-keys,body.ng-open #village-screen .vg-keys,body.ng-play #village-screen .vg-mini,body.ng-play #village-screen .vg-area{visibility:hidden!important}
.ng-root{position:absolute;left:calc(50% - 480px);top:calc(50% - 270px);width:1280px;height:720px;transform:scale(.75);transform-origin:0 0;z-index:45;pointer-events:none;color:#4a2e1a;font:700 17px Nunito,sans-serif;visibility:visible!important}
.ng-root *{box-sizing:border-box}
.ng-root.modal{pointer-events:auto;touch-action:none}.ng-root.modal::before{content:"";position:absolute;z-index:-1;inset:-180px -320px;background:radial-gradient(ellipse at 50% 45%,rgba(40,24,12,.55),rgba(20,12,6,.86))}
.ng-abs{position:absolute}
.ng-clay{background:linear-gradient(#f9efd9,#ecdab4);border:2px solid #b0814e;box-shadow:0 4px 0 #8a5e36,0 10px 22px rgba(0,0,0,.35);border-radius:22px}
.ng-h{font:400 34px/1 'Lilita One',Nunito,sans-serif;color:#fff4d6;background:linear-gradient(#c8683a,#a84a26);border:3px solid #7a3218;border-radius:26px;box-shadow:0 5px 0 #6a2a14,0 10px 20px rgba(0,0,0,.35);padding:12px 34px 14px;text-shadow:0 2px 0 rgba(80,30,10,.6);white-space:nowrap}
.ng-pts{display:flex;align-items:center;gap:12px;padding:8px 18px;font:800 16px Nunito,sans-serif}.ng-pts b{font:400 24px 'Lilita One',Nunito,sans-serif;color:#8a4a1a}
.ng-bar{width:150px;height:12px;border-radius:8px;background:#cdb489;overflow:hidden}.ng-bar i{display:block;height:100%;background:linear-gradient(#f0c050,#d09020);border-radius:8px}
.ng-daily{all:unset;box-sizing:border-box;position:absolute;left:60px;top:88px;width:1160px;height:78px;display:flex;align-items:center;gap:18px;padding:0 22px;cursor:pointer;background:linear-gradient(#fff3cf,#f4d98e);border:2px solid #c08a2a;border-radius:20px;box-shadow:0 4px 0 #9a6a1a,0 8px 18px rgba(0,0,0,.3)}
.ng-daily .i{font-size:40px}.ng-daily .t{flex:1}.ng-daily .t small{display:block;font:900 13px Nunito,sans-serif;letter-spacing:.8px;color:#a0661e}.ng-daily .t b{font:400 23px/1.15 'Lilita One',Nunito,sans-serif;color:#6a3a14}.ng-daily .t span{display:block;font:700 16px Nunito,sans-serif}
.ng-daily .r{font:900 16px Nunito,sans-serif;text-align:right;white-space:nowrap}
.ng-grid{position:absolute;left:60px;top:180px;display:grid;grid-template-columns:repeat(4,278px);gap:16px}
.ng-card{all:unset;box-sizing:border-box;position:relative;width:278px;height:219px;cursor:pointer;background:linear-gradient(#f9efd9,#ecdab4);border:2px solid #b0814e;border-radius:20px;box-shadow:0 4px 0 #8a5e36,0 8px 18px rgba(0,0,0,.3);overflow:hidden}
.ng-card .pic{position:absolute;left:8px;right:8px;top:8px;height:136px;border-radius:13px;background:#c99a62 center/cover;display:grid;place-items:center;font-size:58px;overflow:hidden}
.ng-card .nm{position:absolute;left:14px;right:10px;top:150px;font:400 21px/1.1 'Lilita One',Nunito,sans-serif;color:#5a3418;white-space:nowrap}
.ng-card .bs{position:absolute;left:14px;top:182px;font:800 15px Nunito,sans-serif;color:#7a5530}
.ng-card .md{position:absolute;right:12px;top:179px;font-size:29px;line-height:1}
.ng-card .new{position:absolute;left:14px;top:14px;background:#c8382e;color:#fff;border-radius:9px;padding:3px 10px;font:900 13px Nunito,sans-serif}
.ng-card.lock .pic{filter:grayscale(.8) brightness(.72)}.ng-card.lock .bs{right:12px;white-space:normal;line-height:1.15;font-size:14px;top:177px}
.ng-sel{outline:6px solid #ffd34e;outline-offset:1px;box-shadow:0 0 0 2px #fff6d8,0 0 26px rgba(255,205,80,.75)!important}
.ng-foot{position:absolute;left:60px;right:60px;top:654px;display:flex;justify-content:space-between;align-items:center}
.ng-btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-width:150px;min-height:56px;padding:8px 24px 10px;border-radius:18px;font:400 23px/1 'Lilita One',Nunito,sans-serif;color:#5a3418;background:linear-gradient(#fbf1dc,#e6cd9c);border:2px solid #b0814e;box-shadow:0 4px 0 #8a5e36,0 8px 14px rgba(0,0,0,.25);white-space:nowrap}
.ng-btn.pri{color:#fff;background:linear-gradient(#6fae4c,#4d8a32);border-color:#386a22;box-shadow:0 4px 0 #2f5a1c,0 8px 14px rgba(0,0,0,.25);text-shadow:0 2px 0 rgba(30,60,10,.5)}
.ng-btn kbd{font:900 14px Nunito,sans-serif;background:rgba(255,255,255,.88);color:#4a2e1a;border-radius:8px;padding:4px 9px;text-shadow:none}
.ng-hint{color:#ffeccb;font:800 15px Nunito,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.ng-mod{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:760px;padding:26px 34px 26px;text-align:center}
.ng-mod h2{margin:0 0 4px;font:400 38px/1.1 'Lilita One',Nunito,sans-serif;color:#7a3a16}
.ng-mod .sub{font:800 17px Nunito,sans-serif;color:#8a5e36}
.ng-how{display:flex;gap:22px;text-align:left;margin:16px 0 14px;align-items:stretch}.ng-how .pic{flex:none;width:270px;min-height:180px;border-radius:14px;background:#c99a62 center/cover;display:grid;place-items:center;font-size:70px}
.ng-how ol{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px;justify-content:center;font:700 18px/1.32 Nunito,sans-serif}
.ng-how li{display:flex;gap:10px}.ng-how li i{flex:none;font-style:normal;width:26px;height:26px;border-radius:50%;background:#b07a1e;color:#fff;display:grid;place-items:center;font:900 15px Nunito,sans-serif}
.ng-keys{display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:center;margin:0 0 14px;font:800 16px Nunito,sans-serif}.ng-keys span{display:inline-flex;gap:7px;align-items:center}.ng-keys kbd{font:900 14px Nunito,sans-serif;background:#fff;border:2px solid #b8a080;border-radius:8px;padding:3px 9px}
.ng-meds{display:flex;justify-content:center;gap:12px;margin:0 0 18px}.ng-meds span{display:flex;gap:7px;align-items:center;padding:6px 15px;border-radius:999px;background:rgba(160,110,50,.16);font:800 17px Nunito,sans-serif}.ng-meds span.got{background:#fff3cf;box-shadow:inset 0 0 0 2px #d8a63a}
.ng-btns{display:flex;justify-content:center;gap:16px}
.ng-res .big{font:400 66px/1 'Lilita One',Nunito,sans-serif;color:#c8781e;margin:8px 0 2px}.ng-res .medal{font-size:78px;line-height:1.05;margin-top:2px}
.ng-res .nb{display:inline-block;background:#c8382e;color:#fff;border-radius:999px;padding:4px 16px;font:900 16px Nunito,sans-serif;margin:4px 0}
.ng-res .ln{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 18px;margin:10px 0 6px;font:800 17px Nunito,sans-serif;color:#6a4a2a}
.ng-res .next{font:900 19px Nunito,sans-serif;color:#5a7a2a;margin:8px 0 16px}
.ng-res .won{margin:0 auto 14px;padding:9px 20px;width:max-content;max-width:100%;border-radius:16px;background:linear-gradient(#fff3cf,#f4d98e);border:2px solid #c08a2a;font:800 17px Nunito,sans-serif}
.ng-pill{position:absolute;left:24px;top:18px;display:flex;gap:18px;align-items:center;padding:9px 24px;border-radius:999px;background:rgba(48,30,16,.86);color:#fdf0d4;font:900 22px Nunito,sans-serif;white-space:nowrap}
.ng-pill b{font:400 28px/1 'Lilita One',Nunito,sans-serif;color:#ffd977}.ng-pill small{font:800 15px Nunito,sans-serif;opacity:.85}.ng-pill .low{color:#ff9a7a}
.ng-tip{position:absolute;left:24px;top:84px;padding:6px 18px;border-radius:999px;background:rgba(48,30,16,.72);color:#fdf0d4;font:800 17px Nunito,sans-serif;white-space:nowrap}
.ng-pop{position:absolute;transform:translate(-50%,-50%);font:400 34px 'Lilita One',Nunito,sans-serif;color:#fff4d0;text-shadow:0 3px 0 #8a5e36,0 0 14px rgba(0,0,0,.45);white-space:nowrap}.ng-pop.bad{color:#ffd0b8;text-shadow:0 3px 0 #8a2e1e,0 0 14px rgba(0,0,0,.45)}
.ng-count{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:400 130px/1 'Lilita One',Nunito,sans-serif;color:#fff4d0;text-shadow:0 6px 0 #8a4a1e,0 0 30px rgba(0,0,0,.5)}
`;
    document.head.appendChild(st);
  }
  const pic = (g) => `style="background-image:url(data/games/${g.id}.webp?v=${encodeURIComponent(window.WWJ_BUILD || "")})"`;
  function el(cls, html = "") { css(); const e = document.createElement("div"); e.className = "ng-root vb-root vs-root " + cls; e.innerHTML = html; A.ui.screen.appendChild(e); return e; }
  const k = (n) => (Input.device() === "touch" ? "" : `<kbd>${n === "ok" ? (Input.device() === "pad" ? Input.glyph("jump") : "Enter") : (Input.device() === "pad" ? Input.glyph("back") : "Esc")}</kbd>`);

  // ---------------------------------------------------------------- any set of buttons: arrows or stick move, A / Enter / Space choose, B / Esc back; a tap or click too
  // items: elements in reading order; at(i, dir) gives the neighbor (default: a row). Resolves the index, or -1 for back.
  function choose(root, items, o = {}) {
    return new Promise((resolve) => {
      let sel = o.sel || 0, done = false; const t0 = performance.now();
      const show = () => items.forEach((b, i) => b.classList.toggle("ng-sel", i === sel));
      const fin = (i) => { if (done || performance.now() - t0 < 250) return; done = true; A.mgInput = false; A.lock(false); document.body.classList.remove("ng-open"); Input.clear(); Sound.sfx(i < 0 ? "back" : "select"); Input.rumble && Input.rumble("select"); resolve(i); };
      const go = (i) => { if (i === sel || i < 0 || i >= items.length) return; sel = i; show(); Sound.sfx("move"); Input.rumble && Input.rumble("tick"); };
      items.forEach((b, i) => { b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); sel = i; show(); fin(i); }); b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") go(i); }); });
      const step = o.at || ((i, d) => (d === "left" || d === "up" ? i - 1 : i + 1));
      A.lock(true); A.mgInput = true; Input.clear(); document.body.classList.add("ng-open"); show();
      (async () => {
        while (!done) {
          await A.frame(); if (done) break;
          for (const d of ["left", "right", "up", "down"]) if (Input.pressed(d)) { if (d === "up") Input.pressed("jump"); go(step(sel, d)); }          // the up arrow also sends "jump"
          if (Input.pressed("act") | Input.pressed("jump") | Input.pressed("hop")) fin(sel);
          else if (Input.pressed("pause") | Input.pressed("back")) fin(-1);
        }
      })();
    });
  }

  // ---------------------------------------------------------------- the board
  async function open(api) {
    if (on) return; on++;
    try {
      let sel = 0;
      for (;;) {
        const D = daily(), pt = points(), nx = PRIZES.find((p) => pt < p.at), sk = streak();
        const root = el("modal", `<div class="ng-abs ng-h" style="left:60px;top:18px">The Nazareth Games</div>
          <div class="ng-abs ng-clay ng-pts" style="right:60px;top:22px">${nx ? `<b>${pt}</b> medal points <div class="ng-bar"><i style="width:${Math.round(100 * pt / nx.at)}%"></i></div> ${nx.icon} ${esc(nx.name)} at ${nx.at}` : `<b>${pt}</b> medal points · every keepsake is in Mary's house`}</div>
          <button type="button" class="ng-daily" data-i="0">${D ? `<span class="i">${D.done ? "✅" : "☀️"}</span><span class="t"><small>TODAY'S CHALLENGE · ${esc(game(D.id).name.toUpperCase())}</small><b>${esc(D.title)}</b><span>${esc(D.text)}</span></span><span class="r">${D.done ? "Done today!" : "2 prutah"}<br>${sk ? `🔥 ${sk} day${sk > 1 ? "s" : ""} in a row` : "New one every day"}</span>` : ""}</button>
          <div class="ng-grid">${GAMES.map((g) => { const L = g.locked(), r = rec(g.id); return `<button type="button" class="ng-card${L ? " lock" : ""}"><span class="pic" ${pic(g)}></span>${g.tag && !r.plays && !L ? `<span class="new">${g.tag}</span>` : ""}<span class="nm">${esc(g.name)}</span><span class="bs">${L ? "🔒 " + esc(L) : r.best == null ? "Not played yet" : "Best " + g.fmt(r.best)}</span>${L ? "" : `<span class="md">${MC[r.medal || 0]}</span>`}</button>`; }).join("")}</div>
          <div class="ng-foot"><span class="ng-hint">${Input.device() === "touch" ? "Tap a game to play" : `${k("ok")} play &nbsp; ${k("back")} close`}</span><button type="button" class="ng-btn">Close</button></div>`);
        const items = [root.querySelector(".ng-daily"), ...root.querySelectorAll(".ng-card"), root.querySelector(".ng-btn")], n = GAMES.length;
        const i = await choose(root, items, { sel: sel || 1, at: (i, d) => {
          if (i === 0) return d === "down" ? 1 : 0;
          if (i > n) return d === "up" ? n : d === "left" ? n : i;
          const c = (i - 1) % 4, row = (i - 1) >> 2;
          if (d === "left") return c ? i - 1 : i; if (d === "right") return c < 3 ? i + 1 : i;
          if (d === "up") return row ? i - 4 : 0; return row ? n + 1 : i + 4;
        } });
        root.remove();
        if (i < 0 || i === n + 1) return;
        sel = i;
        if (i === 0) { if (!D) continue; const r = await launch(api, D.id, { daily: D }); if (r === "done") return; continue; }
        const g = GAMES[i - 1]; if (g.locked()) { Sound.sfx("denied"); continue; }
        if (await launch(api, g.id) === "done") return;
      }
    } finally { on = Math.max(0, on - 1); }
  }

  // ---------------------------------------------------------------- one game: how to play, play, result, again
  const KEYS = {
    run: () => [["Walk", "Move"], [dev("Shift", "run"), "Run"]], tag: () => [["Walk", "Move"], [dev("Shift", "run"), "Run"]],
    rush: () => [["◀ ▶", "Choose a spot"], [dev("Space", "jump"), "Slap on, peel off"]],
  };
  const dev = (kb, n) => (Input.device() === "pad" ? Input.glyph(n) : kb);
  const TOUCH = { run: "Push the stick gently to walk, all the way to run", tag: "Push the stick all the way to run", rush: "Tap a spot on the oven wall to slap dough on, tap a loaf to peel it" };
  function keysRow(g) {
    if (Input.device() === "touch") return TOUCH[g.id] ? `<div class="ng-keys"><span>👆 ${TOUCH[g.id]}</span></div>` : "";
    const l = KEYS[g.id]; if (!l) return "";
    return `<div class="ng-keys">${l().map(([a, b]) => `<span><kbd>${a === "Walk" ? (Input.device() === "pad" ? "Left stick" : "Arrows") : a}</kbd> ${b}</span>`).join("")}</div>`;
  }
  const medRow = (g, best) => `<div class="ng-meds">${g.medals.map((t, i) => `<span class="${best != null && (g.low ? best <= t : best >= t) ? "got" : ""}">${MC[i + 1]} ${g.fmt(t)}</span>`).join("")}</div>`;
  async function howCard(g, D) {
    const r = rec(g.id);
    const root = el("modal", `<div class="ng-mod ng-clay"><h2>${esc(g.name)}</h2><div class="sub">${D ? `Today's challenge: ${esc(D.text)}` : r.best == null ? "First try" : `Your best: ${g.fmt(r.best)}`}</div>
      <div class="ng-how"><div class="pic" ${pic(g)}></div><ol>${g.how.map((t, i) => `<li><i>${i + 1}</i><span>${esc(t)}</span></li>`).join("")}</ol></div>${keysRow(g)}${D ? "" : medRow(g, r.best)}
      <div class="ng-btns"><button type="button" class="ng-btn pri">${k("ok")} Start</button><button type="button" class="ng-btn">${k("back")} Back</button></div></div>`);
    const i = await choose(root, [...root.querySelectorAll(".ng-btn")]); root.remove(); return i === 0;
  }
  async function launch(api, id, o = {}) {
    const g = game(id), D = o.daily || null; A = api; on++;
    try {
      if (!o.noHow && !(await howCard(g, D))) return "board";
      for (;;) {
        let r = null;
        try { r = await g.play(api, { mod: D ? D.mod : {}, daily: !!D }); }
        catch (e) { console.error("game", id, e); if (window.Report) Report.error(e, { where: "game", who: id }); return "done"; }
        if (!r || r.score == null) return "board";
        if (!VG.isRunning()) return "done";
        const c = await results(g, r, D);
        if (c === 1) return "board"; if (c !== 0) return "done";
      }
    } finally { on = Math.max(0, on - 1); }
  }
  // how far to the next medal, in the player's own terms
  function nextLine(g, best) {
    const m = medalOf(g, best); if (m >= 3) return "Gold! Can you beat your own best?";
    const t = g.medals[m], d = Math.abs(t - best);
    return `${g.low ? `${Math.ceil(d)} seconds quicker` : `${g.id === "bread" ? Math.ceil(d) + " more star" + (d > 1 ? "s" : "") : g.id === "spin" ? Math.ceil(d) + "% more" : num(Math.ceil(d)) + " more"}`} for ${MEDAL[m + 1].toLowerCase()} ${MC[m + 1]}`;
  }
  async function results(g, r, D) {
    // today's challenge has its own rules, so it never changes the best score or a medal
    const q = D ? null : record(g.id, r.score), ok = D && D.ok(r), firstDone = ok && !daily().done;
    const n = firstDone ? dailyDone() : 0, best = D ? null : rec(g.id).best;
    Sound.sfx((q && (q.newMedal || q.better)) || ok ? "chime" : "catch"); if ((q && q.newMedal) || ok) Input.rumble && Input.rumble("big");
    const top = D ? `<div class="medal">${ok ? "☀️" : "🏺"}</div>` : q.medal ? `<div class="medal">${MC[q.medal]}</div>` : "";
    const root = el("modal", `<div class="ng-mod ng-clay ng-res"><div class="sub">${esc(g.name)}</div><h2>${esc(D ? (ok ? "Challenge complete!" : "So close! Try again?") : r.title || "Well played!")}</h2>${top}<div class="big">${g.fmt(r.score)}</div>
      ${q && q.newMedal ? `<div class="nb">New ${MEDAL[q.newMedal].toLowerCase()} medal!</div>` : q && q.better && !q.first ? `<div class="nb">New best! It was ${g.fmt(q.prev)}</div>` : ""}
      <div class="ln">${(r.lines || []).map((t) => `<span>${esc(t)}</span>`).join("<span>·</span>")}</div>
      ${D ? `<div class="next">${ok ? (firstDone ? `2 prutah for you. ${n > 1 ? n + " days in a row!" : "Come back tomorrow for a new one."}` : "Already done today. Nicely repeated!") : esc(D.text)}</div>`
        : `${q.better ? "" : `<div class="ln"><span>Best ${g.fmt(best)}</span></div>`}<div class="next">${nextLine(g, best)}</div>${q.won.map((w) => `<div class="won">${w.icon} <b>${esc(w.name)}</b> is waiting on show in Mary's house</div>`).join("")}`}
      <div class="ng-btns"><button type="button" class="ng-btn pri">${k("ok")} Play again</button><button type="button" class="ng-btn">All games</button><button type="button" class="ng-btn">Done</button></div></div>`);
    const i = await choose(root, [...root.querySelectorAll(".ng-btn")]); root.remove(); return i < 0 ? 2 : i;
  }
  // the pause card inside a village game or the Baker's Rush: 0 keep playing, 1 start over, 2 stop
  async function pauseCard(name) {
    const root = el("modal", `<div class="ng-mod ng-clay" style="width:520px"><h2>Paused</h2><div class="sub" style="margin-bottom:18px">${esc(name)}</div><div class="ng-btns" style="flex-direction:column;align-items:center">
      <button type="button" class="ng-btn pri" style="width:300px">Keep playing</button><button type="button" class="ng-btn" style="width:300px">Start over</button><button type="button" class="ng-btn" style="width:300px">Stop</button></div></div>`);
    const i = await choose(root, [...root.querySelectorAll(".ng-btn")]); root.remove(); return i < 0 ? 0 : i;
  }
  // a card between rounds, held until a press: 0 go on, 1 stop here
  async function roundCard(title, sub, lines, go = "Go!") {
    const root = el("modal", `<div class="ng-mod ng-clay" style="width:600px"><h2>${esc(title)}</h2><div class="sub">${esc(sub)}</div><div style="margin:16px 0 20px;font:800 20px/1.4 Nunito,sans-serif">${lines.map(esc).join("<br>")}</div><div class="ng-btns"><button type="button" class="ng-btn pri">${k("ok")} ${esc(go)}</button></div></div>`);
    await choose(root, [...root.querySelectorAll(".ng-btn")]); root.remove();
  }
  // 3, 2, 1 on the screen while the village stands ready
  async function countdown(api, go = "Go!") {
    const c = el("", `<div class="ng-count"></div>`), t = c.firstChild; api.lock(true);
    try { for (const s of ["3", "2", "1"]) { t.textContent = s; Sound.sfx("move"); Input.rumble && Input.rumble("tick"); await api.wait(620); if (!VG.isRunning()) return; } t.textContent = go; Sound.sfx("chime"); Input.rumble && Input.rumble("select"); }
    finally { api.lock(false); setTimeout(() => c.remove(), 550); }
  }

  // ---------------------------------------------------------------- the older games, scored for the board
  const fromSpin = (r) => r && r.total ? { score: Math.round(100 * r.hits / r.total), title: "A skein of even yarn", lines: [`${r.hits} of ${r.total} in time`, `Longest run ${r.best}`] } : null;
  const fromBread = (g, b) => { if (!g || !b) return null; const s = [...g.stars, ...b.stars].reduce((a, x) => a + x, 0); return { score: s, title: "Bread for the table", lines: [`${(b.loaves || []).filter((x) => x === "golden").length} of 3 loaves golden`] }; };
  // hide and seek runs in the village itself: js/vg-hide.js calls hideDone when the last child is found
  async function playHide(api) {
    await toWell(api, 48, 42.4);
    hide = {}; const me = hide; document.body.classList.remove("ng-open");
    api.onPause = async () => { if (me.card) return; me.card = true; const c = await pauseCard("Hide and Seek"); me.card = false; if (c && hide === me) { VGHide.quit(api); me.again = c === 1; me.done = true; } };
    try {
      await VGHide.start(); if (!VGHide.game) return null;
      while (!me.done && VG.isRunning()) { await api.frame(); if (!VGHide.game && me.secs == null) break; }
      if (me.again) { await api.wait(200); return playHide(api); }
      if (me.secs == null) return null;
      await api.wait(1400);
      return { score: Math.round(me.secs), title: "Found them all!", lines: ["Four children found"] };
    } finally { if (hide === me) hide = null; api.onPause = null; }
  }
  function hideDone(secs) { if (!hide) return false; hide.secs = secs; hide.done = true; return true; }
  async function playDance(api) {
    if (typeof VGCheer === "undefined") return null;
    await VGCheer.startDance(api, { quiet: true });
    while (VGCheer.dancing() && VG.isRunning()) await api.frame();
    await api.wait(900);
    const d = VGCheer.lastDance(); return d && { score: d.hits, title: d.hits >= 23 ? "What a dance!" : d.hits >= 12 ? "Lovely dancing!" : "Round and round!", lines: [`${d.beats} beats`] };
  }
  // fade Mary over to a spot by the well
  async function toWell(api, x, z, face = 0) {
    api.lock(true);
    try { await api.fade(true, 260); if (api.cur.id !== "out") api.gotoMap("out", x, z, face); api.place(api.player, "out", x, z, face); const p = api.player; p.vx = p.vz = 0; p.speed = 0; p.turn = p.face = face; api.cine(null); await api.wait(120); await api.fade(false, 300); }
    finally { api.lock(false); }
  }

  // ---------------------------------------------------------------- the board itself, and the keepsakes at home
  function boardTex() {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 384; const g = cv.getContext("2d");
    g.fillStyle = "#e9d6ae"; g.fillRect(0, 0, 512, 384);
    let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) { g.fillStyle = ["rgba(150,110,60,.12)", "rgba(255,250,230,.25)"][i % 2]; g.beginPath(); g.arc(rnd() * 512, rnd() * 384, 1 + rnd() * 3, 0, 7); g.fill(); }
    g.fillStyle = "#a84a26"; g.beginPath(); g.roundRect(26, 20, 460, 82, 24); g.fill();
    g.fillStyle = "#fff0cc"; g.font = "400 48px 'Lilita One',Georgia,serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Village Games", 256, 63);
    const cols = ["#7fa0b8", "#d08a3a", "#8aa050", "#a85a78", "#c8a868", "#6a8a7a"];
    for (let i = 0; i < 6; i++) { const x = 38 + (i % 3) * 150, y = 122 + ((i / 3) | 0) * 124; g.fillStyle = "#8a5e36"; g.beginPath(); g.roundRect(x - 4, y - 4, 144, 114, 16); g.fill(); g.fillStyle = cols[i]; g.beginPath(); g.roundRect(x, y, 136, 106, 13); g.fill(); g.font = "62px serif"; g.fillText(["🏺", "🫓", "🏃", "🧶", "🙈", "🌾"][i], x + 68, y + 58); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function placeBoard(api) {
    const out = api.maps.out, g = new THREE.Group(), wood = VG.mat("wood"), woodD = VG.mat("woodD"), clay = VG.mat("clay");
    const bx = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    for (const x of [-0.86, 0.86]) { bx(0.15, 2.0, 0.15, x, 1.0, 0, woodD); bx(0.23, 0.12, 0.23, x, 2.04, 0, wood); }
    bx(1.9, 1.36, 0.1, 0, 1.22, 0, wood); bx(2.06, 0.12, 0.22, 0, 1.96, 0.02, clay);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 1.22), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.9 })); face.position.set(0, 1.22, 0.056); face.receiveShadow = true; g.add(face);
    const y = out.grid.maxAt(AT.x, AT.z, 0.2); g.position.set(AT.x, y > 50 ? 0 : y, AT.z); out.group.add(g); board = g;
    [-0.86, -0.43, 0, 0.43, 0.86].forEach((dx, i) => api.addSolid({ id: "games-" + i, map: "out", x: AT.x + dx, z: AT.z, r: 0.17, on: () => !!board }));
    out.spots = out.spots.filter((s) => !s.games);
    out.spots.push({ games: true, x: AT.x, z: AT.z + 0.35, r: 2.0, prio: 0.9, label: "Play the village games", act: () => {
      if (H.handsFull()) { api.flash("Set down what you're carrying first. Then come and play!"); return; }
      if (typeof VGNight !== "undefined" && VGNight.asleep()) { api.flash("The village games. Everyone is asleep: come back in the morning."); return; }
      if (H.busy()) { api.flash("The village games. Come back when your errand is done."); return; }
      if (typeof VGHide !== "undefined" && VGHide.game) { api.flash("The children are still hiding! Find them first."); return; }
      open(api);
    } });
  }
  // Placed in Mary's room as they are won (imagined toys and housewares; plain things a village home could have)
  function placePrizes() {
    const api = A, room = api && api.maps.mary; for (const m of keep) m.parent && m.parent.remove(m); keep = []; if (!room) return;
    const pt = points(), got = (id) => pt >= PRIZES.find((p) => p.id === id).at;
    const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const put = (g, x, z, y) => { const gy = room.grid.maxAt(x, z, 0.12); g.position.set(x, y != null ? y : gy > 50 ? 0.5 : gy, z); g.traverse((n) => { if (n.isMesh) n.castShadow = n.receiveShadow = true; }); room.group.add(g); keep.push(g); };
    const ball = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); g.add(q); return q; };
    const lathe = (g, pts, m, y = 0) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 24), m); q.position.y = y; g.add(q); return q; };
    const P = H.prizeSpots;
    if (got("lamb")) { const g = new THREE.Group(), c = M("#d9a273"), d = M("#8a5030"); ball(g, 0.16, c, 0, 0.24, 0, 1.35, 1, 1); ball(g, 0.09, c, 0.24, 0.34, 0, 1.15, 1, 0.9); ball(g, 0.03, d, 0.2, 0.36, 0.09, 1, 1.5, 0.6); ball(g, 0.03, d, 0.2, 0.36, -0.09, 1, 1.5, 0.6); for (const [x, z] of [[-0.12, -0.08], [-0.12, 0.08], [0.12, -0.08], [0.12, 0.08]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.14, 8), c); l.position.set(x, 0.07, z); g.add(l); } g.rotation.y = -0.5; put(g, ...P.lamb); }
    if (got("jar")) { const g = new THREE.Group(), pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([0.05 + Math.sin(u * Math.PI * 0.93) * 0.2 + (u > 0.88 ? 0.035 : 0), u * 0.62]); } lathe(g, pts, M("#c98a5a")); for (const [y, c] of [[0.2, "#7a2f1e"], [0.3, "#efe0c0"], [0.4, "#7a2f1e"]]) { const u = y / 0.62, q = new THREE.Mesh(new THREE.TorusGeometry(0.052 + Math.sin(u * Math.PI * 0.93) * 0.2, 0.014, 6, 28), M(c)); q.rotation.x = Math.PI / 2; q.position.y = y; g.add(q); } put(g, ...P.jar); }
    if (got("hanging")) { const g = new THREE.Group(), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), M("#7a5230")); bar.rotation.z = Math.PI / 2; bar.position.y = 0.52; g.add(bar); ["#b8402c", "#efe0c0", "#dca42c", "#3f6aa8", "#efe0c0", "#6f8f3a", "#b8402c"].forEach((c, i) => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.132, 0.03), M(c)); q.position.y = 0.43 - i * 0.132; g.add(q); }); for (let i = 0; i < 9; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.02), M("#efe0c0")); q.position.set(-0.38 + i * 0.095, -0.49, 0); g.add(q); } put(g, ...P.hanging); }
    if (got("bowl")) { const g = new THREE.Group(); lathe(g, [[0.02, 0], [0.13, 0.01], [0.23, 0.08], [0.27, 0.17], [0.25, 0.17], [0.2, 0.09], [0.02, 0.05]], M("#9a6a38")); for (let i = 0; i < 14; i++) ball(g, 0.036, M(i % 3 ? "#5a6a30" : "#3a3024"), Math.cos(i * 2.4) * 0.028 * Math.sqrt(i) * 1.4, 0.12 + (i < 5 ? 0.03 : 0), Math.sin(i * 2.4) * 0.028 * Math.sqrt(i) * 1.4, 1.2, 1, 1); put(g, ...P.bowl); }
  }

  // ---------------------------------------------------------------- hooks
  function install(api, hooks) { H = hooks; A = api; on = 0; hide = null; css(); if (board && board.parent) board.parent.remove(board); board = null; placeBoard(api); placePrizes(); }
  function teardown(api) {
    if (typeof VGRun !== "undefined") VGRun.teardown(api); if (typeof VGTag !== "undefined") VGTag.teardown(api); if (typeof VGRush !== "undefined") VGRush.teardown(api);
    on = 0; hide = null; if (api) { api.noFocus = false; api.onPause = null; api.mgInput = false; }
    document.body.classList.remove("ng-open", "ng-play"); document.querySelectorAll(".ng-root").forEach((e) => e.remove());
    if (board && board.parent) board.parent.remove(board); board = null; for (const m of keep) m.parent && m.parent.remove(m); keep = [];
    const out = api && api.maps.out; if (out) out.spots = out.spots.filter((s) => !s.games);
  }
  return { AT, GAMES, DAILY, PRIZES, install, teardown, open, launch, note, active: () => on > 0, daily, points, rec, medalOf, el, choose, pauseCard, roundCard, countdown, toWell, fromSpin, fromBread, hideDone, hooks: () => H, get hiding() { return !!hide; } };
})();
